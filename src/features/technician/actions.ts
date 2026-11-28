"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getCurrentTechnician } from "@/lib/auth/currentTechnician";

export type StartJobResult =
  | { ok: true }
  | { ok: false; error: "UNAUTHENTICATED" | "NOT_FOUND" | "INVALID_TRANSITION" };

export type CompleteJobResult =
  | { ok: true }
  | { ok: false; error: "UNAUTHENTICATED" | "NOT_FOUND" | "INVALID_TRANSITION" | "NOTES_REQUIRED" };

export interface ChecklistItemInput {
  label: string;
  checked: boolean;
}

interface WorkOrderForTransition {
  id: string;
  site_id: string;
  status: string;
  incident_id: string | null;
  service_request_id: string | null;
}

/**
 * ASSIGNED -> IN_PROGRESS. Idempotent: if the job is already IN_PROGRESS (or
 * further along), this is a no-op success rather than an error or a
 * duplicate write — that's what makes retried clicks safe. Any other
 * starting status (COMPLETED, CANCELLED) is rejected as an invalid
 * transition rather than silently allowed.
 */
export async function startJob(workOrderId: string): Promise<StartJobResult> {
  const technician = await getCurrentTechnician();
  if (technician.status !== "active") {
    return { ok: false, error: "UNAUTHENTICATED" };
  }

  const supabase = await createClient();

  const { data: workOrderData, error: fetchError } = await supabase
    .from("work_orders")
    .select("id, site_id, status, incident_id, service_request_id")
    .eq("id", workOrderId)
    .maybeSingle();

  if (fetchError) throw fetchError;
  if (!workOrderData) {
    return { ok: false, error: "NOT_FOUND" };
  }
  const workOrder = workOrderData as WorkOrderForTransition;

  if (workOrder.status === "IN_PROGRESS" || workOrder.status === "COMPLETED") {
    // Already started (or finished) — nothing to do. Safe on retry/double-click.
    return { ok: true };
  }
  if (workOrder.status !== "ASSIGNED" && workOrder.status !== "SCHEDULED") {
    return { ok: false, error: "INVALID_TRANSITION" };
  }

  const startedAt = new Date().toISOString();

  const { error: updateError } = await supabase
    .from("work_orders")
    .update({ status: "IN_PROGRESS", started_at: startedAt })
    .eq("id", workOrder.id);
  if (updateError) throw updateError;

  // Admin scheduling (features/admin/service) may already have created a
  // SCHEDULED service_visit for this work order before the technician ever
  // opens it — reuse and advance that same row rather than inserting a
  // second one. Only a work order that was never scheduled (e.g. created
  // directly, with no admin scheduling step) has no visit yet, in which
  // case this is the first one.
  const { data: existingVisit, error: existingVisitError } = await supabase
    .from("service_visits")
    .select("id")
    .eq("work_order_id", workOrder.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (existingVisitError) throw existingVisitError;

  if (existingVisit) {
    const { error: visitUpdateError } = await supabase
      .from("service_visits")
      .update({ status: "IN_PROGRESS", actual_start: startedAt })
      .eq("id", existingVisit.id);
    if (visitUpdateError) throw visitUpdateError;
  } else {
    const { error: visitError } = await supabase.from("service_visits").insert({
      work_order_id: workOrder.id,
      technician_id: technician.technicianId,
      site_id: workOrder.site_id,
      status: "IN_PROGRESS",
      actual_start: startedAt,
    });
    if (visitError) throw visitError;
  }

  if (workOrder.service_request_id) {
    const { error: serviceRequestError } = await supabase
      .from("service_requests")
      .update({ status: "IN_PROGRESS" })
      .eq("id", workOrder.service_request_id);
    if (serviceRequestError) throw serviceRequestError;
  }

  if (workOrder.incident_id) {
    const { error: eventError } = await supabase.from("incident_events").insert({
      incident_id: workOrder.incident_id,
      event_type: "WORK_STARTED",
      actor_auth_user_id: technician.authUserId,
      metadata: { work_order_id: workOrder.id },
    });
    if (eventError) throw eventError;
  }

  revalidatePath("/technician/jobs");
  revalidatePath(`/technician/jobs/${workOrder.id}`);
  revalidatePath("/technician/activity");
  if (workOrder.service_request_id) {
    revalidatePath("/service");
    revalidatePath(`/service/${workOrder.service_request_id}`);
    revalidatePath("/admin/service");
    revalidatePath(`/admin/service/${workOrder.service_request_id}`);
  }
  return { ok: true };
}

/**
 * IN_PROGRESS -> COMPLETED. Idempotent the same way as startJob. Rejects
 * completing a job that was never started. On success, propagates the
 * outcome down the existing relationship (service_visit -> work_order ->
 * service_request -> incident) rather than inventing a parallel one.
 */
export async function completeJob(
  workOrderId: string,
  notes: string,
  checklist: ChecklistItemInput[] = []
): Promise<CompleteJobResult> {
  const technician = await getCurrentTechnician();
  if (technician.status !== "active") {
    return { ok: false, error: "UNAUTHENTICATED" };
  }

  const trimmedNotes = notes.trim();
  if (trimmedNotes.length === 0) {
    return { ok: false, error: "NOTES_REQUIRED" };
  }

  const supabase = await createClient();

  const { data: workOrderData, error: fetchError } = await supabase
    .from("work_orders")
    .select("id, site_id, status, incident_id, service_request_id")
    .eq("id", workOrderId)
    .maybeSingle();

  if (fetchError) throw fetchError;
  if (!workOrderData) {
    return { ok: false, error: "NOT_FOUND" };
  }
  const workOrder = workOrderData as WorkOrderForTransition;

  if (workOrder.status === "COMPLETED") {
    // Already completed — nothing to do. Safe on retry/double-click.
    return { ok: true };
  }
  if (workOrder.status !== "IN_PROGRESS") {
    return { ok: false, error: "INVALID_TRANSITION" };
  }

  const completedAt = new Date().toISOString();

  const { error: updateError } = await supabase
    .from("work_orders")
    .update({ status: "COMPLETED", completed_at: completedAt, resolution: trimmedNotes })
    .eq("id", workOrder.id);
  if (updateError) throw updateError;

  const { data: existingVisit, error: visitLookupError } = await supabase
    .from("service_visits")
    .select("id")
    .eq("work_order_id", workOrder.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (visitLookupError) throw visitLookupError;

  const checklistData = checklist.length > 0 ? { items: checklist } : null;

  if (existingVisit) {
    const { error: visitUpdateError } = await supabase
      .from("service_visits")
      .update({
        status: "COMPLETED",
        actual_end: completedAt,
        notes: trimmedNotes,
        checklist_data: checklistData,
      })
      .eq("id", existingVisit.id);
    if (visitUpdateError) throw visitUpdateError;
  } else {
    // Defensive fallback — normally startJob already created the visit.
    const { error: visitInsertError } = await supabase.from("service_visits").insert({
      work_order_id: workOrder.id,
      technician_id: technician.technicianId,
      site_id: workOrder.site_id,
      status: "COMPLETED",
      actual_start: completedAt,
      actual_end: completedAt,
      notes: trimmedNotes,
      checklist_data: checklistData,
    });
    if (visitInsertError) throw visitInsertError;
  }

  if (workOrder.service_request_id) {
    const { error: serviceRequestError } = await supabase
      .from("service_requests")
      .update({ status: "COMPLETED" })
      .eq("id", workOrder.service_request_id);
    if (serviceRequestError) throw serviceRequestError;
  }

  if (workOrder.incident_id) {
    const { error: incidentError } = await supabase
      .from("incidents")
      .update({ status: "RESOLVED", resolved_at: completedAt, resolution: trimmedNotes })
      .eq("id", workOrder.incident_id);
    if (incidentError) throw incidentError;

    const { error: eventError } = await supabase.from("incident_events").insert({
      incident_id: workOrder.incident_id,
      event_type: "RESOLVED",
      actor_auth_user_id: technician.authUserId,
      metadata: { work_order_id: workOrder.id, resolution: trimmedNotes },
    });
    if (eventError) throw eventError;
  }

  revalidatePath("/technician/jobs");
  revalidatePath(`/technician/jobs/${workOrder.id}`);
  revalidatePath("/technician/activity");
  revalidatePath("/technician/sites");
  // The client-side Service page and Overview reflect this same completed request/incident.
  revalidatePath("/service");
  revalidatePath("/overview");
  revalidatePath("/sites");
  if (workOrder.service_request_id) {
    revalidatePath(`/service/${workOrder.service_request_id}`);
    revalidatePath("/admin/service");
    revalidatePath(`/admin/service/${workOrder.service_request_id}`);
  }
  return { ok: true };
}
