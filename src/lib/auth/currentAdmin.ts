import "server-only";
import { createClient } from "@/lib/supabase/server";

export type CurrentAdmin =
  | { status: "unauthenticated" }
  | { status: "not_admin" }
  | { status: "active"; authUserId: string; email: string | null };

/**
 * The admin-side equivalent of getCurrentUser()/getCurrentTechnician().
 * Verifies ADMIN status two independent ways against the same underlying
 * app_metadata.role claim: the JWT claim directly (fast, no round-trip) and
 * the existing is_admin() RPC — the exact function every {table}_admin_all
 * RLS policy already relies on. Both must agree. Uses the RLS-scoped
 * session client only — no service-role, no bypass.
 */
export async function getCurrentAdmin(): Promise<CurrentAdmin> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { status: "unauthenticated" };
  }

  const claimIsAdmin = user.app_metadata?.role === "ADMIN";

  const { data: rpcIsAdmin, error } = await supabase.rpc("is_admin");
  if (error) throw error;

  if (!claimIsAdmin || !rpcIsAdmin) {
    return { status: "not_admin" };
  }

  return { status: "active", authUserId: user.id, email: user.email ?? null };
}
