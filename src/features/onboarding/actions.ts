"use server";

import { createClient } from "@/lib/supabase/server";
import { getServiceRoleClient } from "@/lib/supabase/serviceRole";
import { getClientMembership } from "@/lib/auth/membership";

export type OnboardingError =
  | "UNAUTHENTICATED"
  | "ALREADY_ASSIGNED"
  | "INVALID_CODE"
  | "ORGANIZATION_INACTIVE";

export interface OrganizationPreview {
  name: string;
}

export type LookupResult =
  | { ok: true; organization: OrganizationPreview }
  | { ok: false; error: OnboardingError };

export type JoinResult = { ok: true } | { ok: false; error: OnboardingError };

interface OrganizationRow {
  id: string;
  name: string;
  status: string;
}

/**
 * Looks up an organisation by its code — exact match only (never partial/
 * ILIKE search, so this can never be used to enumerate organisations).
 * Read-only: does not assign anything. The code itself is never logged.
 */
async function findActiveOrganizationByCode(
  code: string
): Promise<{ ok: true; organization: OrganizationRow } | { ok: false; error: OnboardingError }> {
  const normalizedCode = code.trim();
  if (!normalizedCode) {
    return { ok: false, error: "INVALID_CODE" };
  }

  const admin = getServiceRoleClient();
  const { data, error } = await admin
    .from("organizations")
    .select("id, name, status")
    .eq("code", normalizedCode)
    .maybeSingle();

  if (error) throw error;
  if (!data) return { ok: false, error: "INVALID_CODE" };

  const organization = data as OrganizationRow;
  if (organization.status !== "ACTIVE") {
    return { ok: false, error: "ORGANIZATION_INACTIVE" };
  }

  return { ok: true, organization };
}

/** Step 1 of onboarding: preview the organisation a code resolves to, without assigning anything. */
export async function lookupOrganizationByCode(code: string): Promise<LookupResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { ok: false, error: "UNAUTHENTICATED" };

  const existing = await getClientMembership(user.id);
  if (existing) return { ok: false, error: "ALREADY_ASSIGNED" };

  const result = await findActiveOrganizationByCode(code);
  if (!result.ok) return result;

  return { ok: true, organization: { name: result.organization.name } };
}

/**
 * Step 2 of onboarding: re-validates the code server-side (never trusts a
 * client-supplied organization_id or the earlier preview response) and, only
 * then, creates the client_users row. client_users.organization_id is
 * NOT NULL, so this row cannot exist prior to a successful join — that's why
 * this INSERTs rather than UPDATEs an existing row.
 */
export async function joinOrganization(code: string): Promise<JoinResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { ok: false, error: "UNAUTHENTICATED" };

  const existing = await getClientMembership(user.id);
  if (existing) return { ok: false, error: "ALREADY_ASSIGNED" };

  const result = await findActiveOrganizationByCode(code);
  if (!result.ok) return result;

  const admin = getServiceRoleClient();
  const { error: insertError } = await admin.from("client_users").insert({
    auth_user_id: user.id,
    organization_id: result.organization.id,
    name: user.user_metadata?.full_name ?? user.email ?? "Unnamed user",
  });

  if (insertError) {
    // Unique-violation-style race (e.g. two tabs joining at once).
    if (insertError.code === "23505") {
      return { ok: false, error: "ALREADY_ASSIGNED" };
    }
    throw insertError;
  }

  return { ok: true };
}
