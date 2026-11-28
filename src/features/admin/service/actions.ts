"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getCurrentAdmin } from "@/lib/auth/currentAdmin";
import type { WorkOrderPriority, WorkOrderStatus } from "@/features/technician/types";

const OPEN_WORK_ORDER_STATUSES: WorkOrderStatus[] = ["ASSIGNED", "SCHEDULED", "IN_PROGRESS"];

export type ScheduleServiceError =
  | "UNAUTHENTICATED"
  | "REQUEST_NOT_FOUND"
  | "REQUEST_COMPLETED"
  | "REQUEST_CANCELLED"
  | "TECHNICIAN_REQUIRED"
  | "TECHNICIAN_NOT_FOUND"
  | "TECHNICIAN_NOT_ACTIVE"
  | "TECHNICIAN_NOT_ASSIGNED_TO_SITE"
  | "INVALID_TIME_RANGE"
  | "WORK_IN_PROGRESS"
  | "SCHEDULE_CONFLICT"
  | "DUPLICATE_WORK_ORDER";

export interface ScheduleServiceInput {
  technicianId: string;
  date: string;
  startTime: string;
  endTime: string;
}

export type ScheduleServiceResult =
  | { ok: true }
  | { ok: false; error: ScheduleServiceError; conflictTechnicianName?: string };

/**
 * Schedules (or reschedules) a service request end to end:
 *   Service Request -> Work Order -> Service Visit -> Technician
 *
 * Reuses an existing open work order/visit rather than creating new ones
 * (find-or-create), so retrying this action with the same inputs converges
 * on the same state instead of duplicating rows — the DB's own
 * work_orders_one_open_per_service_request partial unique index is the
 * final backstop against a race, not the primary mechanism.
 */
export async function scheduleService(serviceRequestId: string, input: ScheduleServiceInput): Promise<ScheduleServiceResult> {
  const admin = await getCurrentAdmin();
  if (admin.status !== "active") {
    return { ok: false, error: "UNAUTHENTICATED" };
  }

  const technicianId = input.technicianId.trim();
  if (!technicianId) return { ok: false, error: "TECHNICIAN_REQUIRED" };

  const scheduledStart = new Date(`${input.date}T${input.startTime}:00`);
  const scheduledEnd = new Date(`${input.date}T${input.endTime}:00`);
  if (Number.isNaN(scheduledStart.getTime()) || Number.isNaN(scheduledEnd.getTime()) || scheduledEnd <= scheduledStart) {
    return { ok: false, error: "INVALID_TIME_RANGE" };
  }

  const supabase = await createClient();

  const { data: request, error: requestError } = await supabase
    .from("service_requests")
    .select("id, site_id, incident_id, description, status")
    .eq("id", serviceRequestId)
    .maybeSingle();
  if (requestError) throw requestError;
  if (!request) return { ok: false, error: "REQUEST_NOT_FOUND" };
  if (request.status === "COMPLETED") return { ok: false, error: "REQUEST_COMPLETED" };
  if (request.status === "CANCELLED") return { ok: false, error: "REQUEST_CANCELLED" };

  const { data: technician, error: technicianError } = await supabase
    .from("technicians")
    .select("id, name, status")
    .eq("id", technicianId)
    .maybeSingle();
  if (technicianError) throw technicianError;
  if (!technician) return { ok: false, error: "TECHNICIAN_NOT_FOUND" };
  if (technician.status !== "ACTIVE") return { ok: false, error: "TECHNICIAN_NOT_ACTIVE" };

  const { data: assignment, error: assignmentError } = await supabase
    .from("technician_sites")
    .select("status")
    .eq("technician_id", technicianId)
    .eq("site_id", request.site_id)
    .maybeSingle();
  if (assignmentError) throw assignmentError;
  if (!assignment || assignment.status !== "ACTIVE") {
    return { ok: false, error: "TECHNICIAN_NOT_ASSIGNED_TO_SITE" };
  }

  const { data: existingWorkOrders, error: workOrderLookupError } = await supabase
    .from("work_orders")
    .select("id, status")
    .eq("service_request_id", serviceRequestId);
  if (workOrderLookupError) throw workOrderLookupError;
  const existingWorkOrder = (existingWorkOrders ?? []).find((wo) => OPEN_WORK_ORDER_STATUSES.includes(wo.status as WorkOrderStatus)) ?? null;

  // Item 8: never silently change a job already IN_PROGRESS.
  if (existingWorkOrder?.status === "IN_PROGRESS") {
    return { ok: false, error: "WORK_IN_PROGRESS" };
  }

  let existingVisitId: string | null = null;
  if (existingWorkOrder) {
    const { data: currentVisit, error: currentVisitError } = await supabase
      .from("service_visits")
      .select("id")
      .eq("work_order_id", existingWorkOrder.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (currentVisitError) throw currentVisitError;
    existingVisitId = currentVisit?.id ?? null;
  }

  // Item 5: overlap check against this technician's other SCHEDULED/IN_PROGRESS visits.
  const { data: technicianVisits, error: conflictError } = await supabase
    .from("service_visits")
    .select("id, scheduled_start, scheduled_end")
    .eq("technician_id", technicianId)
    .in("status", ["SCHEDULED", "IN_PROGRESS"]);
  if (conflictError) throw conflictError;

  const newStartMs = scheduledStart.getTime();
  const newEndMs = scheduledEnd.getTime();
  const hasConflict = (technicianVisits ?? []).some((visit) => {
    if (existingVisitId && visit.id === existingVisitId) return false;
    if (!visit.scheduled_start || !visit.scheduled_end) return false;
    const existingStartMs = new Date(visit.scheduled_start).getTime();
    const existingEndMs = new Date(visit.scheduled_end).getTime();
    return existingStartMs < newEndMs && existingEndMs > newStartMs;
  });
  if (hasConflict) {
    return { ok: false, error: "SCHEDULE_CONFLICT", conflictTechnicianName: technician.name };
  }

  let priority: WorkOrderPriority = "MEDIUM";
  if (!existingWorkOrder && request.incident_id) {
    const { data: incident } = await supabase.from("incidents").select("severity").eq("id", request.incident_id).maybeSingle();
    if (incident?.severity) priority = incident.severity as unknown as WorkOrderPriority;
  }

  let workOrderId: string;
  const isReschedule = Boolean(existingWorkOrder);
  const scheduledStartIso = scheduledStart.toISOString();
  const scheduledEndIso = scheduledEnd.toISOString();

  if (existingWorkOrder) {
    workOrderId = existingWorkOrder.id;
    const { error: updateError } = await supabase
      .from("work_orders")
      .update({ assigned_technician_id: technicianId, status: "SCHEDULED", scheduled_at: scheduledStartIso })
      .eq("id", workOrderId);
    if (updateError) throw updateError;
  } else {
    const { data: newWorkOrder, error: insertError } = await supabase
      .from("work_orders")
      .insert({
        service_request_id: serviceRequestId,
        incident_id: request.incident_id,
        site_id: request.site_id,
        assigned_technician_id: technicianId,
        priority,
        status: "SCHEDULED",
        scheduled_at: scheduledStartIso,
        instructions: request.description,
      })
      .select("id")
      .single();
    if (insertError) {
      if (insertError.code === "23505") return { ok: false, error: "DUPLICATE_WORK_ORDER" };
      throw insertError;
    }
    workOrderId = newWorkOrder.id as string;
  }

  let visitChanged = true;
  if (existingVisitId) {
    const { data: currentVisitRow } = await supabase
      .from("service_visits")
      .select("scheduled_start, scheduled_end, technician_id")
      .eq("id", existingVisitId)
      .maybeSingle();
    visitChanged =
      !currentVisitRow ||
      currentVisitRow.technician_id !== technicianId ||
      currentVisitRow.scheduled_start !== scheduledStartIso ||
      currentVisitRow.scheduled_end !== scheduledEndIso;

    const { error: visitUpdateError } = await supabase
      .from("service_visits")
      .update({
        technician_id: technicianId,
        site_id: request.site_id,
        scheduled_start: scheduledStartIso,
        scheduled_end: scheduledEndIso,
        status: "SCHEDULED",
      })
      .eq("id", existingVisitId);
    if (visitUpdateError) throw visitUpdateError;
  } else {
    const { error: visitInsertError } = await supabase.from("service_visits").insert({
      work_order_id: workOrderId,
      technician_id: technicianId,
      site_id: request.site_id,
      scheduled_start: scheduledStartIso,
      scheduled_end: scheduledEndIso,
      status: "SCHEDULED",
    });
    if (visitInsertError) throw visitInsertError;
  }

  const { error: requestUpdateError } = await supabase
    .from("service_requests")
    .update({ status: "SCHEDULED" })
    .eq("id", serviceRequestId);
  if (requestUpdateError) throw requestUpdateError;

  // Only log an event when something actually changed, so a retried/duplicate
  // submission with identical inputs never writes a second event — and only
  // when there's an incident to attach it to (incident_events.incident_id is
  // NOT NULL; a non-incident service request has no audit table to write to).
  if (request.incident_id && visitChanged) {
    const { error: eventError } = await supabase.from("incident_events").insert({
      incident_id: request.incident_id,
      event_type: isReschedule ? "SERVICE_RESCHEDULED" : "WORK_SCHEDULED",
      actor_auth_user_id: admin.authUserId,
      metadata: {
        work_order_id: workOrderId,
        technician_id: technicianId,
        scheduled_start: scheduledStartIso,
        scheduled_end: scheduledEndIso,
      },
    });
    if (eventError) throw eventError;
  }

  revalidatePath("/admin/service");
  revalidatePath(`/admin/service/${serviceRequestId}`);
  revalidatePath("/technician/jobs");
  revalidatePath(`/technician/jobs/${workOrderId}`);
  revalidatePath("/service");
  revalidatePath(`/service/${serviceRequestId}`);
  revalidatePath("/overview");

  return { ok: true };
}

export type CancelServiceError = "UNAUTHENTICATED" | "REQUEST_NOT_FOUND" | "REQUEST_COMPLETED";
export type CancelServiceResult = { ok: true } | { ok: false; error: CancelServiceError };

/**
 * Cancels a service request that isn't COMPLETED. Cancelling an
 * already-CANCELLED request is a safe no-op (idempotent), never a
 * "reactivation" — the status check below is what item 9 in the task means
 * by "cancelled requests cannot be accidentally reactivated": this action
 * only ever moves a request toward CANCELLED, never away from it.
 */
export async function cancelService(serviceRequestId: string): Promise<CancelServiceResult> {
  const admin = await getCurrentAdmin();
  if (admin.status !== "active") {
    return { ok: false, error: "UNAUTHENTICATED" };
  }

  const supabase = await createClient();

  const { data: request, error: requestError } = await supabase
    .from("service_requests")
    .select("id, status, incident_id")
    .eq("id", serviceRequestId)
    .maybeSingle();
  if (requestError) throw requestError;
  if (!request) return { ok: false, error: "REQUEST_NOT_FOUND" };
  if (request.status === "COMPLETED") return { ok: false, error: "REQUEST_COMPLETED" };
  if (request.status === "CANCELLED") return { ok: true };

  const { data: workOrders, error: workOrdersError } = await supabase
    .from("work_orders")
    .select("id, status")
    .eq("service_request_id", serviceRequestId);
  if (workOrdersError) throw workOrdersError;
  const openWorkOrder = (workOrders ?? []).find((wo) => OPEN_WORK_ORDER_STATUSES.includes(wo.status as WorkOrderStatus)) ?? null;

  if (openWorkOrder) {
    const { error: workOrderUpdateError } = await supabase
      .from("work_orders")
      .update({ status: "CANCELLED" })
      .eq("id", openWorkOrder.id);
    if (workOrderUpdateError) throw workOrderUpdateError;

    const { data: visit, error: visitLookupError } = await supabase
      .from("service_visits")
      .select("id, status")
      .eq("work_order_id", openWorkOrder.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (visitLookupError) throw visitLookupError;
    if (visit && visit.status !== "COMPLETED" && visit.status !== "CANCELLED") {
      const { error: visitUpdateError } = await supabase
        .from("service_visits")
        .update({ status: "CANCELLED" })
        .eq("id", visit.id);
      if (visitUpdateError) throw visitUpdateError;
    }
  }

  const { error: requestUpdateError } = await supabase
    .from("service_requests")
    .update({ status: "CANCELLED" })
    .eq("id", serviceRequestId);
  if (requestUpdateError) throw requestUpdateError;

  if (request.incident_id) {
    const { error: eventError } = await supabase.from("incident_events").insert({
      incident_id: request.incident_id,
      event_type: "SERVICE_CANCELLED",
      actor_auth_user_id: admin.authUserId,
      metadata: { service_request_id: serviceRequestId },
    });
    if (eventError) throw eventError;
  }

  revalidatePath("/admin/service");
  revalidatePath(`/admin/service/${serviceRequestId}`);
  revalidatePath("/technician/jobs");
  revalidatePath("/service");
  revalidatePath(`/service/${serviceRequestId}`);

  return { ok: true };
}
