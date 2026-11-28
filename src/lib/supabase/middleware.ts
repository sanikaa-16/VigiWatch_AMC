import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getClientMembership } from "@/lib/auth/membership";

const LOGIN_PATH = "/login";
const ONBOARDING_PATH = "/onboarding";
const OVERVIEW_PATH = "/overview";

/** Routes that require an authenticated user with an assigned organisation. */
const ORGANIZATION_PROTECTED_PATHS = ["/overview", "/sites", "/service", "/certificates", "/issues"];

// /login and /signup are intentionally not in any protected list above — they
// stay open to everyone regardless of auth state (see the early return below).

const TECHNICIAN_PREFIX = "/technician";
const TECHNICIAN_LOGIN_PATH = "/technician/login";
const TECHNICIAN_JOBS_PATH = "/technician/jobs";

const ADMIN_PREFIX = "/admin";
const ADMIN_LOGIN_PATH = "/admin/login";
const ADMIN_DASHBOARD_PATH = "/admin";

function matchesPath(pathname: string, base: string): boolean {
  return pathname === base || pathname.startsWith(`${base}/`);
}

/**
 * Refreshes the Supabase auth session on every matched request, and enforces
 * route protection for two separate areas:
 *
 * 1. Client routes (/overview, /sites, /service, /certificates, /issues, /onboarding):
 *      - unauthenticated                          -> /login
 *      - authenticated, no organisation           -> /onboarding
 *      - authenticated, membership exists but the
 *        client user or its organisation is not
 *        ACTIVE                                    -> /login (never onboarding —
 *        they're already assigned, just blocked; see getClientMembership().isActive)
 *      - authenticated, active membership          -> /overview (kept out of /onboarding)
 *
 * 2. Technician routes (/technician/*): a separate, unrelated identity —
 *    a client_users row grants none of this, and a technicians row grants
 *    none of the client access above.
 *      - unauthenticated                     -> /technician/login
 *      - authenticated, not an ACTIVE technician -> /technician/login
 *      - authenticated ACTIVE technician visiting /technician/login -> /technician/jobs
 *
 * 3. Admin routes (/admin/*): a third, independent identity. Unlike the
 *    technician check, this needs no extra table lookup — app_metadata is
 *    part of the validated JWT itself (and, unlike user_metadata, can only
 *    ever be set server-side/by an admin call, never by the user), so
 *    checking it directly here is exactly as trustworthy as the is_admin()
 *    RPC that every {table}_admin_all RLS policy relies on. The page-level
 *    getCurrentAdmin() helper additionally calls that RPC for a second,
 *    independent confirmation — see src/lib/auth/currentAdmin.ts.
 *      - unauthenticated                -> /admin/login
 *      - authenticated, not ADMIN       -> /admin/login
 *      - authenticated ADMIN visiting /admin/login -> /admin
 *
 * Called from the project's root src/proxy.ts (Next.js 16 renamed the
 * middleware.ts file convention to proxy.ts — see AGENTS.md).
 */
export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;

  // --- Technician routes: entirely separate identity from the client area below ---
  if (matchesPath(pathname, TECHNICIAN_PREFIX)) {
    const isTechnicianLogin = pathname === TECHNICIAN_LOGIN_PATH;

    if (!user) {
      if (isTechnicianLogin) return supabaseResponse;
      const url = request.nextUrl.clone();
      url.pathname = TECHNICIAN_LOGIN_PATH;
      url.searchParams.set("redirectTo", pathname);
      return NextResponse.redirect(url);
    }

    // technicians_self_read permits this — RLS-scoped, no service-role needed.
    const { data: technician } = await supabase
      .from("technicians")
      .select("status")
      .eq("auth_user_id", user.id)
      .maybeSingle();
    const isActiveTechnician = technician?.status === "ACTIVE";

    if (!isActiveTechnician) {
      if (isTechnicianLogin) return supabaseResponse;
      const url = request.nextUrl.clone();
      url.pathname = TECHNICIAN_LOGIN_PATH;
      return NextResponse.redirect(url);
    }

    if (isTechnicianLogin) {
      const url = request.nextUrl.clone();
      url.pathname = TECHNICIAN_JOBS_PATH;
      return NextResponse.redirect(url);
    }

    return supabaseResponse;
  }

  // --- Admin routes: a third, independent identity from both areas above ---
  if (matchesPath(pathname, ADMIN_PREFIX)) {
    const isAdminLogin = pathname === ADMIN_LOGIN_PATH;

    if (!user) {
      if (isAdminLogin) return supabaseResponse;
      const url = request.nextUrl.clone();
      url.pathname = ADMIN_LOGIN_PATH;
      url.searchParams.set("redirectTo", pathname);
      return NextResponse.redirect(url);
    }

    const isAdmin = user.app_metadata?.role === "ADMIN";

    if (!isAdmin) {
      if (isAdminLogin) return supabaseResponse;
      const url = request.nextUrl.clone();
      url.pathname = ADMIN_LOGIN_PATH;
      return NextResponse.redirect(url);
    }

    if (isAdminLogin) {
      const url = request.nextUrl.clone();
      url.pathname = ADMIN_DASHBOARD_PATH;
      return NextResponse.redirect(url);
    }

    return supabaseResponse;
  }

  // --- Client routes ---
  const isOrganizationProtected = ORGANIZATION_PROTECTED_PATHS.some((path) =>
    matchesPath(pathname, path)
  );
  const isOnboarding = matchesPath(pathname, ONBOARDING_PATH);

  if (!isOrganizationProtected && !isOnboarding) {
    return supabaseResponse;
  }

  if (!user) {
    const url = request.nextUrl.clone();
    url.pathname = LOGIN_PATH;
    url.searchParams.set("redirectTo", pathname);
    return NextResponse.redirect(url);
  }

  const membership = await getClientMembership(user.id);

  if (!membership) {
    if (isOrganizationProtected) {
      const url = request.nextUrl.clone();
      url.pathname = ONBOARDING_PATH;
      return NextResponse.redirect(url);
    }
    return supabaseResponse;
  }

  if (!membership.isActive) {
    // Already assigned (client_users row exists) but the client user is
    // disabled or their organisation is inactive: never send them to
    // /onboarding (reads as "join again") or let a protected page render —
    // /login is the only path out, same as being unauthenticated.
    const url = request.nextUrl.clone();
    url.pathname = LOGIN_PATH;
    return NextResponse.redirect(url);
  }

  if (isOnboarding) {
    const url = request.nextUrl.clone();
    url.pathname = OVERVIEW_PATH;
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}
