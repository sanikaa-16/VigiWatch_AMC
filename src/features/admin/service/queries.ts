import { createClient } from "@/lib/supabase/server";
import { SERVICE_REQUEST_STATUS_LABELS } from "@/features/service/labels";
import type { ServiceRequestStatus } from "@/features/service/types";
import { WORK_ORDER_PRIORITY_LABELS } from "@/features/technician/labels";
import type { WorkOrderPriority, WorkOrderStatus } from "@/features/technician/types";
import { INCIDENT_SEVERITY_LABELS, INCIDENT_STATUS_LABELS, INCIDENT_TYPE_LABELS } from "@/features/incidents/labels";
import type { IncidentSeverity, IncidentType } from "@/features/incidents/types";
import type {
  AdminIncidentContext,
  AdminServiceRequestDetail,
  AdminServiceRequestListItem,
  EligibleTechnician,
  ServiceDashboardSummary,
  TechnicianOption,
} from "./types";

function one<T>(value: T | T[] | null): T | null {
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

const OPEN_WORK_ORDER_STATUSES: WorkOrderStatus[] = ["ASSIGNED", "SCHEDULED", "IN_PROGRESS"];

/** Of every work order ever created for one request, the one still "open" — else the most recently updated. */
function pickCurrentWorkOrder<T extends { status: WorkOrderStatus; updated_at: string }>(rows: T[]): T | null {
  if (rows.length === 0) return null;
  const open = rows.find((row) => OPEN_WORK_ORDER_STATUSES.includes(row.status));
  if (open) return open;
  return [...rows].sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())[0];
}

interface OrgRef {
  id: string;
  name: string;
}

interface SiteRef {
  id: string;
  name: string;
  organization_id: string;
  organizations: OrgRef | OrgRef[] | null;
}

interface ServiceRequestRow {
  id: string;
  site_id: string;
  description: string;
  status: ServiceRequestStatus;
  incident_id: string | null;
  created_at: string;
  updated_at: string;
  sites: SiteRef | SiteRef[] | null;
}

interface TechnicianRef {
  id: string;
  name: string;
}

interface WorkOrderRow {
  id: string;
  service_request_id: string;
  status: WorkOrderStatus;
  priority: WorkOrderPriority;
  updated_at: string;
  technicians: TechnicianRef | TechnicianRef[] | null;
}

interface ServiceVisitRow {
  work_order_id: string;
  scheduled_start: string | null;
  scheduled_end: string | null;
}

function derivePriorityLabel(
  workOrder: { priority: WorkOrderPriority } | null,
  incidentSeverity: IncidentSeverity | undefined
): string | null {
  if (workOrder) return WORK_ORDER_PRIORITY_LABELS[workOrder.priority] ?? workOrder.priority;
  if (incidentSeverity) {
    return WORK_ORDER_PRIORITY_LABELS[incidentSeverity as unknown as WorkOrderPriority] ?? incidentSeverity;
  }
  return null;
}

export interface ServiceRequestFilter {
  search?: string;
  organizationId?: string;
  status?: ServiceRequestStatus;
  priority?: WorkOrderPriority;
  technicianId?: string;
  date?: string;
}

/**
 * Every service request across every organisation, admin-scoped via the
 * existing service_requests_admin_all RLS policy — never a service-role
 * bypass. Work orders / visits / incidents are fetched separately and
 * merged in JS (same multi-query pattern as Admin Sites/Organisations),
 * because "the current work order" for a request isn't expressible as a
 * single embedded-resource select once a request can have historical
 * (completed/cancelled) work orders alongside a new one.
 */
export async function getServiceRequestsAdmin(filter: ServiceRequestFilter = {}): Promise<AdminServiceRequestListItem[]> {
  const supabase = await createClient();

  let query = supabase
    .from("service_requests")
    .select("id, site_id, description, status, incident_id, created_at, updated_at, sites(id, name, organization_id, organizations(id, name))")
    .order("created_at", { ascending: false });
  if (filter.status) {
    query = query.eq("status", filter.status);
  }

  const { data, error } = await query;
  if (error) throw error;
  let rows = (data ?? []) as unknown as ServiceRequestRow[];

  if (filter.organizationId) {
    rows = rows.filter((row) => {
      const site = one(row.sites);
      return site?.organization_id === filter.organizationId;
    });
  }

  const term = filter.search?.trim().toLowerCase();
  if (term) {
    rows = rows.filter((row) => {
      const site = one(row.sites);
      const org = site ? one(site.organizations) : null;
      return (
        row.description.toLowerCase().includes(term) ||
        (site?.name.toLowerCase().includes(term) ?? false) ||
        (org?.name.toLowerCase().includes(term) ?? false)
      );
    });
  }

  if (rows.length === 0) return [];

  const requestIds = rows.map((row) => row.id);
  const incidentIds = rows.map((row) => row.incident_id).filter((id): id is string => Boolean(id));

  const [workOrdersResult, incidentsResult] = await Promise.all([
    supabase
      .from("work_orders")
      .select("id, service_request_id, status, priority, updated_at, technicians(id, name)")
      .in("service_request_id", requestIds),
    incidentIds.length
      ? supabase.from("incidents").select("id, severity").in("id", incidentIds)
      : Promise.resolve({ data: [] as { id: string; severity: IncidentSeverity }[], error: null }),
  ]);
  if (workOrdersResult.error) throw workOrdersResult.error;
  if (incidentsResult.error) throw incidentsResult.error;

  const workOrdersByRequest = new Map<string, WorkOrderRow[]>();
  for (const wo of (workOrdersResult.data ?? []) as unknown as WorkOrderRow[]) {
    const list = workOrdersByRequest.get(wo.service_request_id) ?? [];
    list.push(wo);
    workOrdersByRequest.set(wo.service_request_id, list);
  }

  const severityByIncident = new Map<string, IncidentSeverity>();
  for (const incident of incidentsResult.data ?? []) {
    severityByIncident.set(incident.id, incident.severity as IncidentSeverity);
  }

  const currentWorkOrderByRequest = new Map<string, WorkOrderRow | null>();
  for (const requestId of requestIds) {
    currentWorkOrderByRequest.set(requestId, pickCurrentWorkOrder(workOrdersByRequest.get(requestId) ?? []));
  }

  const currentWorkOrderIds = Array.from(currentWorkOrderByRequest.values())
    .filter((wo): wo is WorkOrderRow => wo !== null)
    .map((wo) => wo.id);

  const visitsResult = currentWorkOrderIds.length
    ? await supabase.from("service_visits").select("work_order_id, scheduled_start, scheduled_end").in("work_order_id", currentWorkOrderIds)
    : { data: [] as ServiceVisitRow[], error: null };
  if (visitsResult.error) throw visitsResult.error;

  const visitByWorkOrder = new Map<string, ServiceVisitRow>();
  for (const visit of (visitsResult.data ?? []) as unknown as ServiceVisitRow[]) {
    visitByWorkOrder.set(visit.work_order_id, visit);
  }

  let items: AdminServiceRequestListItem[] = rows.map((row) => {
    const site = one(row.sites);
    const org = site ? one(site.organizations) : null;
    const workOrder = currentWorkOrderByRequest.get(row.id) ?? null;
    const visit = workOrder ? visitByWorkOrder.get(workOrder.id) : undefined;
    const technician = workOrder ? one(workOrder.technicians) : null;

    return {
      id: row.id,
      organizationId: org?.id ?? "unknown",
      organizationName: org?.name ?? "Unknown organisation",
      siteId: row.site_id,
      siteName: site?.name ?? "Unknown site",
      description: row.description,
      status: row.status,
      statusLabel: SERVICE_REQUEST_STATUS_LABELS[row.status] ?? row.status,
      priorityLabel: derivePriorityLabel(workOrder, row.incident_id ? severityByIncident.get(row.incident_id) : undefined),
      requestedAt: row.created_at,
      updatedAt: row.updated_at,
      technicianId: technician?.id ?? null,
      technicianName: technician?.name ?? null,
      scheduledStart: visit?.scheduled_start ?? null,
      scheduledEnd: visit?.scheduled_end ?? null,
      workOrderId: workOrder?.id ?? null,
      workOrderStatus: workOrder?.status ?? null,
    };
  });

  if (filter.technicianId) {
    items = items.filter((item) => item.technicianId === filter.technicianId);
  }
  if (filter.priority) {
    const label = WORK_ORDER_PRIORITY_LABELS[filter.priority];
    items = items.filter((item) => item.priorityLabel === label);
  }
  if (filter.date) {
    items = items.filter((item) => item.scheduledStart?.slice(0, 10) === filter.date);
  }

  return items;
}

interface IncidentDetailRow {
  type: IncidentType;
  severity: IncidentSeverity;
  status: string;
  cameras: { name: string } | { name: string }[] | null;
  recorders: { name: string } | { name: string }[] | null;
}

/** A single service request by id, admin-scoped, with full incident context if it originated from one. */
export async function getServiceRequestDetail(requestId: string): Promise<AdminServiceRequestDetail | null> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("service_requests")
    .select("id, site_id, description, status, incident_id, created_at, updated_at, sites(id, name, organization_id, organizations(id, name))")
    .eq("id", requestId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;

  const row = data as unknown as ServiceRequestRow;
  const site = one(row.sites);
  const org = site ? one(site.organizations) : null;

  const [workOrdersResult, incidentResult] = await Promise.all([
    supabase
      .from("work_orders")
      .select("id, service_request_id, status, priority, updated_at, technicians(id, name)")
      .eq("service_request_id", requestId),
    row.incident_id
      ? supabase.from("incidents").select("type, severity, status, cameras(name), recorders(name)").eq("id", row.incident_id).maybeSingle()
      : Promise.resolve({ data: null as IncidentDetailRow | null, error: null }),
  ]);
  if (workOrdersResult.error) throw workOrdersResult.error;
  if (incidentResult.error) throw incidentResult.error;

  const workOrder = pickCurrentWorkOrder((workOrdersResult.data ?? []) as unknown as WorkOrderRow[]);
  const technician = workOrder ? one(workOrder.technicians) : null;

  const visitResult = workOrder
    ? await supabase
        .from("service_visits")
        .select("scheduled_start, scheduled_end")
        .eq("work_order_id", workOrder.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle()
    : { data: null as { scheduled_start: string; scheduled_end: string | null } | null, error: null };
  if (visitResult.error) throw visitResult.error;

  const incidentRow = incidentResult.data as unknown as IncidentDetailRow | null;

  let incidentContext: AdminIncidentContext | null = null;
  if (incidentRow) {
    const camera = one(incidentRow.cameras);
    const recorder = one(incidentRow.recorders);
    incidentContext = {
      typeLabel: INCIDENT_TYPE_LABELS[incidentRow.type] ?? incidentRow.type,
      severityLabel: INCIDENT_SEVERITY_LABELS[incidentRow.severity] ?? incidentRow.severity,
      statusLabel: INCIDENT_STATUS_LABELS[incidentRow.status] ?? incidentRow.status,
      equipmentName: camera?.name ?? recorder?.name ?? null,
    };
  }

  return {
    id: row.id,
    organizationId: org?.id ?? "unknown",
    organizationName: org?.name ?? "Unknown organisation",
    siteId: row.site_id,
    siteName: site?.name ?? "Unknown site",
    description: row.description,
    status: row.status,
    statusLabel: SERVICE_REQUEST_STATUS_LABELS[row.status] ?? row.status,
    priorityLabel: derivePriorityLabel(workOrder, incidentRow?.severity),
    requestedAt: row.created_at,
    updatedAt: row.updated_at,
    technicianId: technician?.id ?? null,
    technicianName: technician?.name ?? null,
    scheduledStart: visitResult.data?.scheduled_start ?? null,
    scheduledEnd: visitResult.data?.scheduled_end ?? null,
    workOrderId: workOrder?.id ?? null,
    workOrderStatus: workOrder?.status ?? null,
    incident: incidentContext,
  };
}

interface TechnicianDetailRef {
  id: string;
  name: string;
  employee_code: string;
  status: string;
}

/**
 * ACTIVE technicians with an ACTIVE technician_sites row for this site —
 * exactly the "Select Technician" pool the scheduling flow requires. Never
 * an inactive technician, never one assigned to a different site.
 */
export async function getEligibleTechnicians(siteId: string): Promise<EligibleTechnician[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("technician_sites")
    .select("technicians(id, name, employee_code, status)")
    .eq("site_id", siteId)
    .eq("status", "ACTIVE");
  if (error) throw error;

  return ((data ?? []) as unknown as { technicians: TechnicianDetailRef | TechnicianDetailRef[] | null }[])
    .map((row) => one(row.technicians))
    .filter((technician): technician is TechnicianDetailRef => technician !== null && technician.status === "ACTIVE")
    .map((technician) => ({ id: technician.id, name: technician.name, employeeCode: technician.employee_code }));
}

/** All technicians, for the admin list page's Technician filter — not site-scoped like getEligibleTechnicians. */
export async function getTechnicianOptions(): Promise<TechnicianOption[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("technicians").select("id, name").order("name", { ascending: true });
  if (error) throw error;
  return (data ?? []) as TechnicianOption[];
}

/** Real, database-derived operational counts for the top of /admin/service — never fabricated. */
export async function getServiceDashboardSummary(): Promise<ServiceDashboardSummary> {
  const supabase = await createClient();

  const [requestsResult, visitsResult, workOrdersResult] = await Promise.all([
    supabase.from("service_requests").select("status"),
    supabase.from("service_visits").select("scheduled_start, status"),
    supabase.from("work_orders").select("status, completed_at"),
  ]);
  if (requestsResult.error) throw requestsResult.error;
  if (visitsResult.error) throw visitsResult.error;
  if (workOrdersResult.error) throw workOrdersResult.error;

  const requests = requestsResult.data ?? [];
  const needsScheduling = requests.filter((row) => row.status === "REQUESTED").length;
  const openRequests = requests.filter((row) =>
    row.status === "REQUESTED" || row.status === "SCHEDULED" || row.status === "IN_PROGRESS"
  ).length;

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayEnd = new Date(todayStart.getTime() + 24 * 60 * 60 * 1000);

  const visits = visitsResult.data ?? [];
  const scheduledToday = visits.filter((visit) => {
    if (visit.status !== "SCHEDULED" || !visit.scheduled_start) return false;
    const start = new Date(visit.scheduled_start);
    return start >= todayStart && start < todayEnd;
  }).length;
  const upcoming = visits.filter((visit) => {
    if (visit.status !== "SCHEDULED" || !visit.scheduled_start) return false;
    return new Date(visit.scheduled_start) > now;
  }).length;

  const workOrders = workOrdersResult.data ?? [];
  const inProgress = workOrders.filter((wo) => wo.status === "IN_PROGRESS").length;
  const completedToday = workOrders.filter((wo) => {
    if (wo.status !== "COMPLETED" || !wo.completed_at) return false;
    const completed = new Date(wo.completed_at);
    return completed >= todayStart && completed < todayEnd;
  }).length;

  return { needsScheduling, scheduledToday, upcoming, inProgress, completedToday, openRequests };
}
