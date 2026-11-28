"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getServiceRoleClient } from "@/lib/supabase/serviceRole";
import { getCurrentAdmin } from "@/lib/auth/currentAdmin";
import type { TechnicianStatus } from "./types";

export type TechnicianMutationError =
  | "UNAUTHENTICATED"
  | "NAME_REQUIRED"
  | "EMPLOYEE_CODE_REQUIRED"
  | "DUPLICATE_EMPLOYEE_CODE"
  | "NOT_FOUND";

export type CreateTechnicianError =
  | "UNAUTHENTICATED"
  | "NAME_REQUIRED"
  | "EMPLOYEE_CODE_REQUIRED"
  | "EMAIL_REQUIRED"
  | "EMAIL_INVALID"
  | "DUPLICATE_EMPLOYEE_CODE"
  | "DUPLICATE_EMAIL"
  | "EMAIL_RATE_LIMITED"
  | "AUTH_PROVISIONING_FAILED"
  | "TECHNICIAN_INSERT_FAILED";

export interface CreateTechnicianInput {
  name: string;
  employeeCode: string;
  specialization: string;
  email: string;
}

export type CreateTechnicianResult =
  | { ok: true; technicianId: string; invitedEmail: string }
  | { ok: false; error: CreateTechnicianError };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Auth Admin API error codes that mean "this email already has an Auth
 * identity". Deliberately keyed on `.code` only — falling back to "any 400
 * or 422 is a duplicate" would also swallow unrelated errors like
 * email_address_invalid (e.g. a non-routable TLD), which must surface as
 * their own distinct, honest error instead of a misleading "duplicate".
 */
function isDuplicateEmailError(error: { code?: string } | null): boolean {
  if (!error) return false;
  return error.code === "email_exists" || error.code === "user_already_exists" || error.code === "identity_already_exists";
}

function isInvalidEmailError(error: { code?: string } | null): boolean {
  return error?.code === "email_address_invalid";
}

/**
 * This project uses Supabase's default built-in mailer (no custom SMTP
 * configured), which is deliberately rate-limited for non-production use —
 * see the report at the end of the Technician Provisioning step. This is
 * an environment/configuration limit, not a code bug, so it gets its own
 * distinct, actionable error rather than a generic failure message.
 */
function isRateLimitedError(error: { code?: string } | null): boolean {
  return error?.code === "over_email_send_rate_limit" || error?.code === "over_request_rate_limit";
}

/**
 * Provisions a brand-new technician end to end:
 *   Admin Server Action (this function, ADMIN-verified)
 *     -> server-only service-role client (src/lib/supabase/serviceRole.ts)
 *     -> Supabase Auth Admin API: inviteUserByEmail
 *     -> Auth identity created + invitation email queued (no password ever
 *        generated, stored, logged, or returned by this app)
 *     -> public.technicians row created via the RLS-scoped session client
 *        (technicians_admin_all policy — not the service-role client; the
 *        service-role client is used ONLY for the Auth Admin API call above)
 *
 * technicians.auth_user_id is NOT NULL, so the Auth identity must exist
 * first — this is why the sequence can't be reversed. If the technicians
 * insert fails after the Auth identity was created, the Auth user is
 * deleted again (compensating cleanup) so no orphaned identity is left
 * behind and no partial technician is ever visible.
 */
export async function createTechnician(input: CreateTechnicianInput): Promise<CreateTechnicianResult> {
  const admin = await getCurrentAdmin();
  if (admin.status !== "active") {
    return { ok: false, error: "UNAUTHENTICATED" };
  }

  const name = input.name.trim();
  const employeeCode = input.employeeCode.trim();
  const specialization = input.specialization.trim() || null;
  const email = input.email.trim().toLowerCase();

  if (!name) return { ok: false, error: "NAME_REQUIRED" };
  if (!employeeCode) return { ok: false, error: "EMPLOYEE_CODE_REQUIRED" };
  if (!email) return { ok: false, error: "EMAIL_REQUIRED" };
  if (!EMAIL_PATTERN.test(email)) return { ok: false, error: "EMAIL_INVALID" };

  const supabase = await createClient();

  // Step 3: duplicate employee code, checked via the ordinary RLS-scoped client.
  const { data: existingCode, error: codeError } = await supabase
    .from("technicians")
    .select("id")
    .eq("employee_code", employeeCode)
    .maybeSingle();
  if (codeError) throw codeError;
  if (existingCode) return { ok: false, error: "DUPLICATE_EMPLOYEE_CODE" };

  // Step 4/5: technicians has no email column — auth.users is the only place
  // email uniqueness can live, so inviteUserByEmail's own duplicate response
  // *is* the "does this email already have an identity" check (see
  // isDuplicateEmailError). This never uses the service-role client for
  // anything but this one Auth Admin API call.
  const serviceRoleClient = getServiceRoleClient();
  const { data: inviteData, error: inviteError } = await serviceRoleClient.auth.admin.inviteUserByEmail(email, {
    data: { role: "technician", full_name: name },
  });

  if (inviteError || !inviteData?.user) {
    if (isDuplicateEmailError(inviteError)) {
      return { ok: false, error: "DUPLICATE_EMAIL" };
    }
    if (isInvalidEmailError(inviteError)) {
      return { ok: false, error: "EMAIL_INVALID" };
    }
    if (isRateLimitedError(inviteError)) {
      return { ok: false, error: "EMAIL_RATE_LIMITED" };
    }
    // Never log the service-role key or the full error object (which can
    // embed request/response details) — only the Auth error's own code and
    // message, which are safe, non-secret diagnostic strings.
    console.error("Technician Auth provisioning failed", {
      code: inviteError?.code,
      message: inviteError?.message,
    });
    return { ok: false, error: "AUTH_PROVISIONING_FAILED" };
  }

  const authUserId = inviteData.user.id;

  // Step 8: the technicians row itself is written with the RLS-scoped
  // session client (technicians_admin_all), not the service-role client —
  // ordinary Admin CRUD stays on the same RLS path as every other module.
  const { data: technicianRow, error: insertError } = await supabase
    .from("technicians")
    .insert({
      auth_user_id: authUserId,
      name,
      employee_code: employeeCode,
      specialization,
      status: "ACTIVE",
    })
    .select("id")
    .single();

  if (insertError) {
    // Step 9: compensating cleanup — never leave an orphaned Auth identity.
    const { error: cleanupError } = await serviceRoleClient.auth.admin.deleteUser(authUserId);
    if (cleanupError) {
      console.error("Failed to clean up orphaned Auth user after technician insert failure", {
        authUserId,
        cleanupError: cleanupError.message,
      });
    }
    if (insertError.code === "23505") {
      return { ok: false, error: "DUPLICATE_EMPLOYEE_CODE" };
    }
    return { ok: false, error: "TECHNICIAN_INSERT_FAILED" };
  }

  revalidatePath("/admin/technicians");
  // Step 10: only the id and the email the admin themselves just typed are
  // returned — never a token, password, or anything from the Auth response.
  return { ok: true, technicianId: technicianRow.id as string, invitedEmail: email };
}

export interface UpdateTechnicianInput {
  name: string;
  employeeCode: string;
  specialization: string;
  status: TechnicianStatus;
}

export type UpdateTechnicianResult = { ok: true } | { ok: false; error: TechnicianMutationError };

/**
 * Updates a technician's own fields. Deliberately does not accept an id or
 * auth_user_id in its input — the id is the .eq() target, not a writable
 * field, and auth_user_id (the link to the Supabase Auth identity) is never
 * touched by this action at all.
 */
export async function updateTechnician(
  technicianId: string,
  input: UpdateTechnicianInput
): Promise<UpdateTechnicianResult> {
  const admin = await getCurrentAdmin();
  if (admin.status !== "active") {
    return { ok: false, error: "UNAUTHENTICATED" };
  }

  const name = input.name.trim();
  const employeeCode = input.employeeCode.trim();
  const specialization = input.specialization.trim() || null;
  if (!name) return { ok: false, error: "NAME_REQUIRED" };
  if (!employeeCode) return { ok: false, error: "EMPLOYEE_CODE_REQUIRED" };

  const supabase = await createClient();

  const { data: existing, error: lookupError } = await supabase
    .from("technicians")
    .select("id")
    .eq("employee_code", employeeCode)
    .neq("id", technicianId)
    .maybeSingle();
  if (lookupError) throw lookupError;
  if (existing) return { ok: false, error: "DUPLICATE_EMPLOYEE_CODE" };

  const { data, error } = await supabase
    .from("technicians")
    .update({ name, employee_code: employeeCode, specialization, status: input.status })
    .eq("id", technicianId)
    .select("id")
    .maybeSingle();

  if (error) {
    if (error.code === "23505") return { ok: false, error: "DUPLICATE_EMPLOYEE_CODE" };
    throw error;
  }
  if (!data) return { ok: false, error: "NOT_FOUND" };

  revalidatePath("/admin/technicians");
  revalidatePath(`/admin/technicians/${technicianId}`);
  revalidatePath(`/admin/technicians/${technicianId}/edit`);
  return { ok: true };
}
