"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getCurrentAdmin } from "@/lib/auth/currentAdmin";
import type { SiteStatus } from "./types";

export type SiteMutationError =
  | "UNAUTHENTICATED"
  | "ORGANIZATION_REQUIRED"
  | "NAME_REQUIRED"
  | "CODE_REQUIRED"
  | "DUPLICATE_CODE"
  | "NOT_FOUND";

export interface CreateSiteInput {
  organizationId: string;
  name: string;
  code: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  timezone: string;
  status: SiteStatus;
}

export type UpdateSiteInput = Omit<CreateSiteInput, "organizationId">;

export type CreateSiteResult = { ok: true; siteId: string } | { ok: false; error: SiteMutationError };
export type UpdateSiteResult = { ok: true } | { ok: false; error: SiteMutationError };

function normalizeInput(input: CreateSiteInput | UpdateSiteInput) {
  return {
    name: input.name.trim(),
    code: input.code.trim(),
    addressLine1: input.addressLine1.trim() || null,
    addressLine2: input.addressLine2.trim() || null,
    city: input.city.trim() || null,
    state: input.state.trim() || null,
    postalCode: input.postalCode.trim() || null,
    country: input.country.trim() || "India",
    timezone: input.timezone.trim() || "Asia/Kolkata",
    status: input.status,
  };
}

/**
 * Creates a new site under an existing organisation. Server-side ADMIN
 * check via getCurrentAdmin() — never relies on the caller having reached
 * this only through the /admin UI. sites.code is unique per organisation
 * (sites_organization_id_code_key), not globally, so both the proactive
 * check and the DB's own 23505 fallback are scoped to (organization_id,
 * code) — the same code is expected to legitimately repeat across
 * different organisations.
 */
export async function createSite(input: CreateSiteInput): Promise<CreateSiteResult> {
  const admin = await getCurrentAdmin();
  if (admin.status !== "active") {
    return { ok: false, error: "UNAUTHENTICATED" };
  }

  const organizationId = input.organizationId.trim();
  if (!organizationId) return { ok: false, error: "ORGANIZATION_REQUIRED" };

  const normalized = normalizeInput(input);
  if (!normalized.name) return { ok: false, error: "NAME_REQUIRED" };
  if (!normalized.code) return { ok: false, error: "CODE_REQUIRED" };

  const supabase = await createClient();

  const { data: existing, error: lookupError } = await supabase
    .from("sites")
    .select("id")
    .eq("organization_id", organizationId)
    .eq("code", normalized.code)
    .maybeSingle();
  if (lookupError) throw lookupError;
  if (existing) return { ok: false, error: "DUPLICATE_CODE" };

  const { data, error } = await supabase
    .from("sites")
    .insert({
      organization_id: organizationId,
      name: normalized.name,
      code: normalized.code,
      address_line_1: normalized.addressLine1,
      address_line_2: normalized.addressLine2,
      city: normalized.city,
      state: normalized.state,
      postal_code: normalized.postalCode,
      country: normalized.country,
      timezone: normalized.timezone,
      status: normalized.status,
    })
    .select("id")
    .single();

  if (error) {
    if (error.code === "23505") return { ok: false, error: "DUPLICATE_CODE" };
    throw error;
  }

  revalidatePath("/admin/sites");
  revalidatePath(`/admin/organisations/${organizationId}`);
  return { ok: true, siteId: data.id as string };
}

/**
 * Updates a site's own fields. Deliberately does NOT accept an
 * organizationId — moving a site to a different organisation would silently
 * change which client_users can see its entire incident/service/camera
 * history (RLS scopes purely on the current organization_id), and could
 * leave amc_contracts (org-scoped) linked via contract_sites to a site that
 * no longer belongs to that contract's organisation. Neither is something
 * this schema/RLS model can express safely today — reassignment is a
 * follow-up operation, not implemented here.
 */
export async function updateSite(siteId: string, input: UpdateSiteInput): Promise<UpdateSiteResult> {
  const admin = await getCurrentAdmin();
  if (admin.status !== "active") {
    return { ok: false, error: "UNAUTHENTICATED" };
  }

  const normalized = normalizeInput(input);
  if (!normalized.name) return { ok: false, error: "NAME_REQUIRED" };
  if (!normalized.code) return { ok: false, error: "CODE_REQUIRED" };

  const supabase = await createClient();

  const { data: currentSite, error: fetchError } = await supabase
    .from("sites")
    .select("id, organization_id")
    .eq("id", siteId)
    .maybeSingle();
  if (fetchError) throw fetchError;
  if (!currentSite) return { ok: false, error: "NOT_FOUND" };

  const { data: existing, error: lookupError } = await supabase
    .from("sites")
    .select("id")
    .eq("organization_id", currentSite.organization_id)
    .eq("code", normalized.code)
    .neq("id", siteId)
    .maybeSingle();
  if (lookupError) throw lookupError;
  if (existing) return { ok: false, error: "DUPLICATE_CODE" };

  const { data, error } = await supabase
    .from("sites")
    .update({
      name: normalized.name,
      code: normalized.code,
      address_line_1: normalized.addressLine1,
      address_line_2: normalized.addressLine2,
      city: normalized.city,
      state: normalized.state,
      postal_code: normalized.postalCode,
      country: normalized.country,
      timezone: normalized.timezone,
      status: normalized.status,
    })
    .eq("id", siteId)
    .select("id")
    .maybeSingle();

  if (error) {
    if (error.code === "23505") return { ok: false, error: "DUPLICATE_CODE" };
    throw error;
  }
  if (!data) return { ok: false, error: "NOT_FOUND" };

  revalidatePath("/admin/sites");
  revalidatePath(`/admin/sites/${siteId}`);
  revalidatePath(`/admin/sites/${siteId}/edit`);
  revalidatePath(`/admin/organisations/${currentSite.organization_id}`);
  return { ok: true };
}

export type AssignTechnicianError =
  | "UNAUTHENTICATED"
  | "TECHNICIAN_NOT_FOUND"
  | "TECHNICIAN_NOT_ACTIVE"
  | "ALREADY_ASSIGNED";

export type AssignTechnicianResult = { ok: true } | { ok: false; error: AssignTechnicianError };

/**
 * Assigns an ACTIVE technician to a site via technician_sites. That table's
 * primary key is (technician_id, site_id) — there is only ever one row per
 * pair — so a previously-removed (INACTIVE) assignment is reactivated in
 * place rather than inserted again, and an already-ACTIVE assignment is
 * rejected rather than silently duplicated.
 *
 * Shared by both the Admin Sites and Admin Technicians modules (assigning
 * works the same regardless of which detail page it's triggered from) —
 * see src/components/admin/AssignTechnicianForm.tsx and
 * src/components/admin/AssignSiteForm.tsx.
 */
export async function assignTechnicianToSite(siteId: string, technicianId: string): Promise<AssignTechnicianResult> {
  const admin = await getCurrentAdmin();
  if (admin.status !== "active") {
    return { ok: false, error: "UNAUTHENTICATED" };
  }

  const supabase = await createClient();

  const { data: technician, error: technicianError } = await supabase
    .from("technicians")
    .select("id, status")
    .eq("id", technicianId)
    .maybeSingle();
  if (technicianError) throw technicianError;
  if (!technician) return { ok: false, error: "TECHNICIAN_NOT_FOUND" };
  if (technician.status !== "ACTIVE") return { ok: false, error: "TECHNICIAN_NOT_ACTIVE" };

  const { data: existingAssignment, error: assignmentError } = await supabase
    .from("technician_sites")
    .select("status")
    .eq("technician_id", technicianId)
    .eq("site_id", siteId)
    .maybeSingle();
  if (assignmentError) throw assignmentError;

  if (existingAssignment) {
    if (existingAssignment.status === "ACTIVE") {
      return { ok: false, error: "ALREADY_ASSIGNED" };
    }
    const { error: reactivateError } = await supabase
      .from("technician_sites")
      .update({ status: "ACTIVE", assigned_at: new Date().toISOString() })
      .eq("technician_id", technicianId)
      .eq("site_id", siteId);
    if (reactivateError) throw reactivateError;
  } else {
    const { error: insertError } = await supabase.from("technician_sites").insert({
      technician_id: technicianId,
      site_id: siteId,
      status: "ACTIVE",
    });
    if (insertError) throw insertError;
  }

  revalidatePath(`/admin/sites/${siteId}`);
  revalidatePath(`/admin/technicians/${technicianId}`);
  return { ok: true };
}

export type RemoveTechnicianResult = { ok: true } | { ok: false; error: "UNAUTHENTICATED" | "NOT_FOUND" };

/**
 * Removes a technician's site assignment by setting technician_sites.status
 * to INACTIVE — never a DELETE. This only ever touches that one join row:
 * work_orders and service_visits reference technician_id/site_id directly
 * and are completely untouched, so historical jobs remain intact and
 * queryable exactly as before.
 */
export async function removeTechnicianFromSite(siteId: string, technicianId: string): Promise<RemoveTechnicianResult> {
  const admin = await getCurrentAdmin();
  if (admin.status !== "active") {
    return { ok: false, error: "UNAUTHENTICATED" };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("technician_sites")
    .update({ status: "INACTIVE" })
    .eq("technician_id", technicianId)
    .eq("site_id", siteId)
    .eq("status", "ACTIVE")
    .select("technician_id")
    .maybeSingle();

  if (error) throw error;
  if (!data) return { ok: false, error: "NOT_FOUND" };

  revalidatePath(`/admin/sites/${siteId}`);
  revalidatePath(`/admin/technicians/${technicianId}`);
  return { ok: true };
}
