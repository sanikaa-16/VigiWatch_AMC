import "server-only";
import { getServiceRoleClient } from "@/lib/supabase/serviceRole";

export interface ClientMembership {
  clientUserId: string;
  organizationId: string;
  organizationName: string;
  /**
   * False when either client_users.status or the organisation's status is
   * not ACTIVE. A row still existing (isActive: false) is deliberately kept
   * distinct from no row at all (null) — callers must not treat "disabled"
   * the same as "never joined": a disabled client is still "assigned" (see
   * the ALREADY_ASSIGNED check in features/onboarding/actions.ts) but must
   * be denied access rather than sent through onboarding again.
   */
  isActive: boolean;
}

interface ClientUserWithOrgRow {
  id: string;
  organization_id: string;
  status: string;
  organizations: { name: string; status: string } | { name: string; status: string }[] | null;
}

/**
 * Looks up the client_users row (+ organisation name/status) for an
 * authenticated Supabase user, if one exists. `client_users.organization_id`
 * is NOT NULL, so the presence of a row is itself proof of organisation
 * membership — there is no "member with no org" row to represent, by
 * design. Whether that membership currently grants access is a separate
 * question, answered by `isActive` — see its doc comment.
 *
 * Shared by both src/lib/auth/currentUser.ts (Server Components / Route
 * Handlers / Server Actions, via next/headers cookies) and
 * src/lib/supabase/middleware.ts (proxy, via NextRequest cookies) so the
 * membership query itself is never duplicated.
 */
export async function getClientMembership(authUserId: string): Promise<ClientMembership | null> {
  const supabase = getServiceRoleClient();
  const { data, error } = await supabase
    .from("client_users")
    .select("id, organization_id, status, organizations(name, status)")
    .eq("auth_user_id", authUserId)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  const row = data as ClientUserWithOrgRow;
  const organization = Array.isArray(row.organizations) ? row.organizations[0] : row.organizations;

  return {
    clientUserId: row.id,
    organizationId: row.organization_id,
    organizationName: organization?.name ?? "Unknown organisation",
    isActive: row.status === "ACTIVE" && organization?.status === "ACTIVE",
  };
}
