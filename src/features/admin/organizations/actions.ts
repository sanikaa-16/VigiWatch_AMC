"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getCurrentAdmin } from "@/lib/auth/currentAdmin";
import type { ClientUserStatus, OrganizationStatus } from "./types";

export type OrganizationMutationError =
  | "UNAUTHENTICATED"
  | "NAME_REQUIRED"
  | "CODE_REQUIRED"
  | "DUPLICATE_CODE"
  | "NOT_FOUND";

export interface OrganizationInput {
  name: string;
  code: string;
  industry: string;
  status: OrganizationStatus;
}

export type CreateOrganizationResult =
  | { ok: true; organizationId: string }
  | { ok: false; error: OrganizationMutationError };

export type UpdateOrganizationResult = { ok: true } | { ok: false; error: OrganizationMutationError };

function normalizeInput(input: OrganizationInput) {
  return {
    name: input.name.trim(),
    code: input.code.trim(),
    industry: input.industry.trim() || null,
    status: input.status,
  };
}

/**
 * Creates a new organisation. Server-side ADMIN check via getCurrentAdmin()
 * (JWT claim + is_admin() RPC) — never relies on the caller having reached
 * this action only through the /admin UI. Uniqueness is checked proactively
 * for a clean error, and the DB's own organizations_code_key unique
 * constraint (23505) is the authoritative guard against a race between two
 * concurrent creates — this never silently overwrites an existing row.
 */
export async function createOrganization(input: OrganizationInput): Promise<CreateOrganizationResult> {
  const admin = await getCurrentAdmin();
  if (admin.status !== "active") {
    return { ok: false, error: "UNAUTHENTICATED" };
  }

  const normalized = normalizeInput(input);
  if (!normalized.name) return { ok: false, error: "NAME_REQUIRED" };
  if (!normalized.code) return { ok: false, error: "CODE_REQUIRED" };

  const supabase = await createClient();

  const { data: existing, error: lookupError } = await supabase
    .from("organizations")
    .select("id")
    .eq("code", normalized.code)
    .maybeSingle();
  if (lookupError) throw lookupError;
  if (existing) return { ok: false, error: "DUPLICATE_CODE" };

  const { data, error } = await supabase
    .from("organizations")
    .insert({
      name: normalized.name,
      code: normalized.code,
      industry: normalized.industry,
      status: normalized.status,
    })
    .select("id")
    .single();

  if (error) {
    if (error.code === "23505") return { ok: false, error: "DUPLICATE_CODE" };
    throw error;
  }

  revalidatePath("/admin/organisations");
  return { ok: true, organizationId: data.id as string };
}

/**
 * Updates name/code/industry/status. The organisation id itself is never
 * writable — it's the .eq() target, not a field in the update payload.
 * Same proactive-check + 23505-fallback pattern as create for code
 * uniqueness (excluding the row being edited).
 */
export async function updateOrganization(
  organizationId: string,
  input: OrganizationInput
): Promise<UpdateOrganizationResult> {
  const admin = await getCurrentAdmin();
  if (admin.status !== "active") {
    return { ok: false, error: "UNAUTHENTICATED" };
  }

  const normalized = normalizeInput(input);
  if (!normalized.name) return { ok: false, error: "NAME_REQUIRED" };
  if (!normalized.code) return { ok: false, error: "CODE_REQUIRED" };

  const supabase = await createClient();

  const { data: existing, error: lookupError } = await supabase
    .from("organizations")
    .select("id")
    .eq("code", normalized.code)
    .neq("id", organizationId)
    .maybeSingle();
  if (lookupError) throw lookupError;
  if (existing) return { ok: false, error: "DUPLICATE_CODE" };

  const { data, error } = await supabase
    .from("organizations")
    .update({
      name: normalized.name,
      code: normalized.code,
      industry: normalized.industry,
      status: normalized.status,
    })
    .eq("id", organizationId)
    .select("id")
    .maybeSingle();

  if (error) {
    if (error.code === "23505") return { ok: false, error: "DUPLICATE_CODE" };
    throw error;
  }
  if (!data) return { ok: false, error: "NOT_FOUND" };

  revalidatePath("/admin/organisations");
  revalidatePath(`/admin/organisations/${organizationId}`);
  revalidatePath(`/admin/organisations/${organizationId}/edit`);
  return { ok: true };
}

export type SetClientUserStatusResult = { ok: true } | { ok: false; error: "UNAUTHENTICATED" | "NOT_FOUND" };

/**
 * Activates/deactivates an existing client_users row. This only ever
 * updates the public.client_users.status column — it never touches Auth
 * (no password reset, no session revocation, no user creation/deletion),
 * which would require a separate, not-yet-built Auth Admin API workflow.
 */
export async function setClientUserStatus(
  clientUserId: string,
  organizationId: string,
  status: ClientUserStatus
): Promise<SetClientUserStatusResult> {
  const admin = await getCurrentAdmin();
  if (admin.status !== "active") {
    return { ok: false, error: "UNAUTHENTICATED" };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("client_users")
    .update({ status })
    .eq("id", clientUserId)
    .select("id")
    .maybeSingle();

  if (error) throw error;
  if (!data) return { ok: false, error: "NOT_FOUND" };

  revalidatePath(`/admin/organisations/${organizationId}`);
  return { ok: true };
}
