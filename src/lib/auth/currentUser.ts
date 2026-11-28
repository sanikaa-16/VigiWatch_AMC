import "server-only";
import { createClient } from "@/lib/supabase/server";
import { getClientMembership } from "./membership";

export type CurrentUser =
  | { status: "unauthenticated" }
  | { status: "unassigned"; authUserId: string; email: string | null }
  /**
   * Has a client_users row, but either that row or its organisation is not
   * ACTIVE. Deliberately carries no organisation/client data — callers must
   * redirect away without rendering anything, not just hide parts of a page.
   */
  | { status: "inactive" }
  | {
      status: "active";
      authUserId: string;
      email: string | null;
      role: "client";
      clientUserId: string;
      organizationId: string;
      organizationName: string;
    };

/**
 * The single source of truth for "who is the current user, and what can they
 * access" — used by protected Server Components/pages and Server Actions so
 * this logic is never re-implemented per route. (The proxy/middleware layer
 * cannot use this directly — it has no access to next/headers cookies — so
 * it calls getClientMembership() itself; see src/lib/supabase/middleware.ts.)
 *
 * Only the "client" role (client_users) is resolved here. Technicians
 * authenticate through a separate, not-yet-built flow — see technicians
 * table / (technician) route group.
 */
export async function getCurrentUser(): Promise<CurrentUser> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { status: "unauthenticated" };
  }

  const membership = await getClientMembership(user.id);
  if (!membership) {
    return { status: "unassigned", authUserId: user.id, email: user.email ?? null };
  }

  if (!membership.isActive) {
    return { status: "inactive" };
  }

  return {
    status: "active",
    authUserId: user.id,
    email: user.email ?? null,
    role: "client",
    clientUserId: membership.clientUserId,
    organizationId: membership.organizationId,
    organizationName: membership.organizationName,
  };
}
