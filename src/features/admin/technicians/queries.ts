import { createClient } from "@/lib/supabase/server";
import { ACTIVITY_EVENT_LABELS, isActiveJobStatus } from "@/features/technician/labels";
import type { WorkOrderStatus } from "@/features/technician/types";
import { INCIDENT_TYPE_LABELS } from "@/features/incidents/labels";
import type { IncidentType } from "@/features/incidents/types";
import type { AdminActivityItemView } from "@/features/admin/types";
import type {
  AssignableSite,
  TechnicianDetail,
  TechnicianListItem,
  TechnicianOrganizationGroup,
  TechnicianStatus,
  TechnicianWorkload,
} from "./types";

function one<T>(value: T | T[] | null): T | null {
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

interface TechnicianRow {
  id: string;
  name: string;
  employee_code: string;
  specialization: string | null;
  status: TechnicianStatus;
  created_at: string;
}

export interface TechnicianListFilter {
  search?: string;
  status?: TechnicianStatus;
  specialization?: string;
}

/**
 * All technicians, admin-scoped via the existing technicians_admin_all RLS
 * policy — never a service-role bypass. Search is matched in JS for the
 * same reason as the Organisations/Sites lists: no hand-built PostgREST
 * .or() filter string that a search term could inject extra clauses into.
 * auth_user_id is never selected here — see the note on TechnicianDetail.
 */
export async function getTechnicians(filter: TechnicianListFilter = {}): Promise<TechnicianListItem[]> {
  const supabase = await createClient();

  let query = supabase
    .from("technicians")
    .select("id, name, employee_code, specialization, status, created_at")
    .order("name", { ascending: true });

  if (filter.status) {
    query = query.eq("status", filter.status);
  }
  if (filter.specialization) {
    query = query.eq("specialization", filter.specialization);
  }

  const { data, error } = await query;
  if (error) throw error;

  let rows = (data ?? []) as TechnicianRow[];

  const term = filter.search?.trim().toLowerCase();
  if (term) {
    rows = rows.filter(
      (row) => row.name.toLowerCase().includes(term) || row.employee_code.toLowerCase().includes(term)
    );
  }

  const technicianIdSet = new Set(rows.map((row) => row.id));

  const [assignmentResult, workOrderResult] = await Promise.all([
    supabase.from("technician_sites").select("technician_id").eq("status", "ACTIVE"),
    supabase.from("work_orders").select("assigned_technician_id, status"),
  ]);
  if (assignmentResult.error) throw assignmentResult.error;
  if (workOrderResult.error) throw workOrderResult.error;

  const siteCounts = new Map<string, number>();
  for (const row of assignmentResult.data ?? []) {
    const technicianId = row.technician_id as string;
    if (!technicianIdSet.has(technicianId)) continue;
    siteCounts.set(technicianId, (siteCounts.get(technicianId) ?? 0) + 1);
  }

  const activeCounts = new Map<string, number>();
  const completedCounts = new Map<string, number>();
  for (const row of workOrderResult.data ?? []) {
    const technicianId = row.assigned_technician_id as string | null;
    if (!technicianId || !technicianIdSet.has(technicianId)) continue;
    const status = row.status as WorkOrderStatus;
    if (isActiveJobStatus(status)) {
      activeCounts.set(technicianId, (activeCounts.get(technicianId) ?? 0) + 1);
    }
    if (status === "COMPLETED") {
      completedCounts.set(technicianId, (completedCounts.get(technicianId) ?? 0) + 1);
    }
  }

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    employeeCode: row.employee_code,
    specialization: row.specialization,
    status: row.status,
    assignedSiteCount: siteCounts.get(row.id) ?? 0,
    activeWorkOrderCount: activeCounts.get(row.id) ?? 0,
    completedWorkOrderCount: completedCounts.get(row.id) ?? 0,
    createdAt: row.created_at,
  }));
}

/** Distinct specialization values currently in use — the filter dropdown's options. */
export async function getSpecializationOptions(): Promise<string[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("technicians").select("specialization");
  if (error) throw error;

  const values = new Set<string>();
  for (const row of data ?? []) {
    if (row.specialization) values.add(row.specialization as string);
  }
  return Array.from(values).sort((a, b) => a.localeCompare(b));
}

/** A single technician by id, admin-scoped. Returns null when it doesn't exist. auth_user_id is never selected. */
export async function getTechnicianDetail(technicianId: string): Promise<TechnicianDetail | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("technicians")
    .select("id, name, employee_code, specialization, status, created_at")
    .eq("id", technicianId)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  const row = data as TechnicianRow;
  return {
    id: row.id,
    name: row.name,
    employeeCode: row.employee_code,
    specialization: row.specialization,
    status: row.status,
    createdAt: row.created_at,
  };
}

interface SiteRef {
  id: string;
  name: string;
  code: string;
  status: string;
  organization_id: string;
  organizations: { id: string; name: string } | { id: string; name: string }[] | null;
}

interface AssignmentRow {
  status: string;
  assigned_at: string;
  sites: SiteRef | SiteRef[] | null;
}

/**
 * Every site this technician has ever been assigned to (both ACTIVE and
 * historical INACTIVE rows — the "Assignment status" column is the point of
 * this view), grouped by organisation so the org name appears once per
 * group rather than being duplicated on every row.
 */
export async function getTechnicianAssignedSites(technicianId: string): Promise<TechnicianOrganizationGroup[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("technician_sites")
    .select("status, assigned_at, sites(id, name, code, status, organization_id, organizations(id, name))")
    .eq("technician_id", technicianId)
    .order("assigned_at", { ascending: false });

  if (error) throw error;

  const groups = new Map<string, TechnicianOrganizationGroup>();

  for (const row of (data ?? []) as unknown as AssignmentRow[]) {
    const site = one(row.sites);
    if (!site) continue;
    const org = one(site.organizations);
    const organizationId = org?.id ?? "unknown";
    const organizationName = org?.name ?? "Unknown organisation";

    if (!groups.has(organizationId)) {
      groups.set(organizationId, { organizationId, organizationName, sites: [] });
    }
    groups.get(organizationId)!.sites.push({
      siteId: site.id,
      siteName: site.name,
      siteCode: site.code,
      siteStatus: site.status,
      assignmentStatus: row.status as "ACTIVE" | "INACTIVE",
    });
  }

  return Array.from(groups.values())
    .sort((a, b) => a.organizationName.localeCompare(b.organizationName))
    .map((group) => ({
      ...group,
      sites: group.sites.sort((a, b) => {
        if (a.assignmentStatus !== b.assignmentStatus) return a.assignmentStatus === "ACTIVE" ? -1 : 1;
        return a.siteName.localeCompare(b.siteName);
      }),
    }));
}

/**
 * Current workload counts, all derived directly from work_orders — the
 * exact same table/statuses the technician portal itself uses (via
 * isActiveJobStatus), so there is only one definition of "active".
 * "Upcoming scheduled visits" uses work_orders.scheduled_at, the same
 * column the technician portal already has (no new scheduling data).
 */
export async function getTechnicianWorkload(technicianId: string): Promise<TechnicianWorkload> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("work_orders")
    .select("status, scheduled_at")
    .eq("assigned_technician_id", technicianId);

  if (error) throw error;

  const now = Date.now();
  let activeWorkOrders = 0;
  let assignedJobs = 0;
  let inProgressJobs = 0;
  let upcomingScheduledVisits = 0;
  let completedWorkOrders = 0;

  for (const row of data ?? []) {
    const status = row.status as WorkOrderStatus;
    if (isActiveJobStatus(status)) activeWorkOrders += 1;
    if (status === "ASSIGNED") assignedJobs += 1;
    if (status === "IN_PROGRESS") inProgressJobs += 1;
    if (status === "COMPLETED") completedWorkOrders += 1;
    if (status === "SCHEDULED" && row.scheduled_at && new Date(row.scheduled_at as string).getTime() > now) {
      upcomingScheduledVisits += 1;
    }
  }

  return { activeWorkOrders, assignedJobs, inProgressJobs, upcomingScheduledVisits, completedWorkOrders };
}

interface RawActivityIncident {
  type: IncidentType;
  sites: { name: string } | { name: string }[] | null;
  cameras: { name: string } | { name: string }[] | null;
}

interface RawActivityRow {
  id: string;
  event_type: string;
  timestamp: string;
  incidents: RawActivityIncident | RawActivityIncident[] | null;
}

/**
 * This technician's own recent actions — incident_events they personally
 * caused (actor_auth_user_id = their auth_user_id), e.g. WORK_STARTED /
 * RESOLVED. Reuses the existing incident_events table/labels rather than
 * building a second activity system; auth_user_id is looked up and used
 * purely as a server-side filter, never returned to the caller.
 */
export async function getTechnicianActivity(technicianId: string): Promise<AdminActivityItemView[]> {
  const supabase = await createClient();

  const { data: technicianRow, error: technicianError } = await supabase
    .from("technicians")
    .select("auth_user_id")
    .eq("id", technicianId)
    .maybeSingle();
  if (technicianError) throw technicianError;
  if (!technicianRow) return [];

  const { data, error } = await supabase
    .from("incident_events")
    .select("id, event_type, timestamp, incidents(type, sites(name), cameras(name))")
    .eq("actor_auth_user_id", technicianRow.auth_user_id)
    .order("timestamp", { ascending: false })
    .limit(15);
  if (error) throw error;

  return ((data ?? []) as unknown as RawActivityRow[]).map((row) => {
    const incident = one(row.incidents);
    const site = incident ? one(incident.sites) : null;
    const camera = incident ? one(incident.cameras) : null;

    return {
      id: row.id,
      label: ACTIVITY_EVENT_LABELS[row.event_type] ?? "Activity",
      siteName: site?.name ?? "Unknown site",
      equipmentName: camera?.name ?? null,
      detail: incident ? (INCIDENT_TYPE_LABELS[incident.type] ?? null) : null,
      occurredAt: row.timestamp,
    };
  });
}

/** ACTIVE sites not already actively assigned to this technician — the assignable pool. */
export async function getAssignableSites(technicianId: string): Promise<AssignableSite[]> {
  const supabase = await createClient();
  const [sitesResult, assignedResult] = await Promise.all([
    supabase.from("sites").select("id, name, code, organizations(name)").order("name", { ascending: true }),
    supabase.from("technician_sites").select("site_id").eq("technician_id", technicianId).eq("status", "ACTIVE"),
  ]);
  if (sitesResult.error) throw sitesResult.error;
  if (assignedResult.error) throw assignedResult.error;

  const assignedIds = new Set((assignedResult.data ?? []).map((row) => row.site_id as string));

  return ((sitesResult.data ?? []) as unknown as SiteRef[])
    .filter((site) => !assignedIds.has(site.id))
    .map((site) => ({
      id: site.id,
      name: site.name,
      code: site.code,
      organizationName: one(site.organizations)?.name ?? "Unknown organisation",
    }));
}
