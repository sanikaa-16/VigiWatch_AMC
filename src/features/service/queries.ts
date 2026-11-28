import { createClient } from "@/lib/supabase/server";
import { SERVICE_REQUEST_STATUS_LABELS } from "./labels";
import type { ServiceRequestStatus, ServiceRequestView, TechnicianRef } from "./types";

/**
 * Only id + name are selected for technicians — see the security note on
 * TechnicianRef. Do not widen this to `technicians(*)` or add other columns.
 */
const SELECT =
  "id, description, status, created_at, updated_at, sites(name), work_orders(technicians(id, name), service_visits(scheduled_start, scheduled_end))";

interface RawServiceVisit {
  scheduled_start: string | null;
  scheduled_end: string | null;
}

interface RawServiceRequestRow {
  id: string;
  description: string;
  status: ServiceRequestStatus;
  created_at: string;
  updated_at: string;
  sites: { name: string } | { name: string }[] | null;
  work_orders:
    | { technicians: TechnicianRef | TechnicianRef[] | null; service_visits: RawServiceVisit | RawServiceVisit[] | null }[]
    | null;
}

function one<T>(value: T | T[] | null): T | null {
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

function mapRow(row: RawServiceRequestRow): ServiceRequestView {
  const site = one(row.sites);
  const workOrder = one(row.work_orders);
  const technician = workOrder ? one(workOrder.technicians) : null;
  const visit = workOrder ? one(workOrder.service_visits) : null;

  return {
    id: row.id,
    siteName: site?.name ?? "Unknown site",
    description: row.description,
    status: row.status,
    statusLabel: SERVICE_REQUEST_STATUS_LABELS[row.status] ?? row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    technician: technician ? { id: technician.id, name: technician.name } : null,
    scheduledStart: visit?.scheduled_start ?? null,
    scheduledEnd: visit?.scheduled_end ?? null,
  };
}

/** All service requests visible to the current session, RLS-scoped to their organisation. */
export async function getServiceRequests(): Promise<ServiceRequestView[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("service_requests")
    .select(SELECT)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return ((data ?? []) as unknown as RawServiceRequestRow[]).map(mapRow);
}

/**
 * A single service request by id, RLS-scoped. Returns null both when the
 * request doesn't exist and when it belongs to another organisation — RLS
 * makes these indistinguishable on purpose (see the security note in
 * src/app/(client)/service/[requestId]/page.tsx).
 */
export async function getServiceRequestById(requestId: string): Promise<ServiceRequestView | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("service_requests")
    .select(SELECT)
    .eq("id", requestId)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;
  return mapRow(data as unknown as RawServiceRequestRow);
}

/**
 * The service request linked to a given incident, if one has been raised —
 * RLS-scoped like getServiceRequestById above (same SELECT/mapRow, just a
 * different lookup column). Used by the client issue detail page
 * (/issues/[incidentId]) to show "already requested" / resolved state
 * without duplicating the request-shape mapping logic.
 */
export async function getServiceRequestByIncidentId(incidentId: string): Promise<ServiceRequestView | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("service_requests")
    .select(SELECT)
    .eq("incident_id", incidentId)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;
  return mapRow(data as unknown as RawServiceRequestRow);
}
