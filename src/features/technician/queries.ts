import { createClient } from "@/lib/supabase/server";
import { CONNECTIVITY_STATUS_LABELS, RECORDING_STATUS_LABELS } from "@/features/monitoring/labels";
import type { ConnectivityStatus, RecordingStatus } from "@/features/monitoring/types";
import { INCIDENT_TYPE_LABELS } from "@/features/incidents/labels";
import type { IncidentType } from "@/features/incidents/types";
import { SERVICE_REQUEST_STATUS_LABELS } from "@/features/service/labels";
import type { ServiceRequestStatus } from "@/features/service/types";
import { ACTIVITY_EVENT_LABELS, WORK_ORDER_PRIORITY_LABELS, WORK_ORDER_STATUS_LABELS } from "./labels";
import type {
  ActivityItemView,
  JobDetailView,
  JobListView,
  WorkOrderPriority,
  WorkOrderStatus,
} from "./types";

function one<T>(value: T | T[] | null): T | null {
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

interface RawCamera {
  name: string;
  connectivity_status: ConnectivityStatus;
  recording_status: RecordingStatus;
}

interface RawIncident {
  type: IncidentType;
  cameras: RawCamera | RawCamera[] | null;
}

interface RawServiceRequest {
  description: string;
  status: ServiceRequestStatus;
}

interface RawServiceVisit {
  scheduled_start: string | null;
  scheduled_end: string | null;
}

interface RawJobRow {
  id: string;
  site_id: string;
  priority: WorkOrderPriority;
  status: WorkOrderStatus;
  instructions: string;
  started_at: string | null;
  completed_at: string | null;
  resolution: string | null;
  created_at: string;
  updated_at: string;
  sites: { name: string } | { name: string }[] | null;
  incidents: RawIncident | RawIncident[] | null;
  technicians: { name: string } | { name: string }[] | null;
  service_requests: RawServiceRequest | RawServiceRequest[] | null;
  service_visits: RawServiceVisit | RawServiceVisit[] | null;
}

const LIST_SELECT =
  "id, site_id, priority, status, instructions, started_at, completed_at, resolution, created_at, updated_at, sites(name), incidents(type, cameras(name, connectivity_status, recording_status)), technicians(name), service_requests(description, status), service_visits(scheduled_start, scheduled_end)";

function mapJob(row: RawJobRow): JobDetailView {
  const site = one(row.sites);
  const incident = one(row.incidents);
  const camera = incident ? one(incident.cameras) : null;
  const technician = one(row.technicians);
  const serviceRequest = one(row.service_requests);
  const visit = one(row.service_visits);

  return {
    id: row.id,
    siteId: row.site_id,
    siteName: site?.name ?? "Unknown site",
    equipmentName: camera?.name ?? null,
    issueLabel: incident ? (INCIDENT_TYPE_LABELS[incident.type] ?? "Needs attention") : "Maintenance",
    priorityLabel: WORK_ORDER_PRIORITY_LABELS[row.priority] ?? row.priority,
    status: row.status,
    statusLabel: WORK_ORDER_STATUS_LABELS[row.status] ?? row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    scheduledStart: visit?.scheduled_start ?? null,
    scheduledEnd: visit?.scheduled_end ?? null,
    instructions: row.instructions,
    startedAt: row.started_at,
    completedAt: row.completed_at,
    resolution: row.resolution,
    technicianName: technician?.name ?? "Unassigned",
    camera: camera
      ? {
          name: camera.name,
          connectivityLabel: CONNECTIVITY_STATUS_LABELS[camera.connectivity_status] ?? camera.connectivity_status,
          recordingLabel: RECORDING_STATUS_LABELS[camera.recording_status] ?? camera.recording_status,
        }
      : null,
    serviceRequest: serviceRequest
      ? {
          description: serviceRequest.description,
          statusLabel: SERVICE_REQUEST_STATUS_LABELS[serviceRequest.status] ?? serviceRequest.status,
        }
      : null,
  };
}

/** Work orders assigned to the current technician — RLS (work_orders_technician_read) scopes this automatically. */
export async function getMyJobs(): Promise<JobListView[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("work_orders")
    .select(LIST_SELECT)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return ((data ?? []) as unknown as RawJobRow[]).map(mapJob);
}

/**
 * A single work order by id, RLS-scoped to the technician's own assignment.
 * Returns null both when it doesn't exist and when it's assigned to another
 * technician — RLS makes these indistinguishable on purpose (see the
 * security note in src/app/technician/jobs/[workOrderId]/page.tsx).
 */
export async function getJobById(workOrderId: string): Promise<JobDetailView | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("work_orders")
    .select(LIST_SELECT)
    .eq("id", workOrderId)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;
  return mapJob(data as unknown as RawJobRow);
}

interface RawActivityRow {
  id: string;
  event_type: string;
  timestamp: string;
  metadata: Record<string, unknown> | null;
  incidents: { type: IncidentType; sites: { name: string } | { name: string }[] | null; cameras: { name: string } | { name: string }[] | null } | { type: IncidentType; sites: { name: string } | { name: string }[] | null; cameras: { name: string } | { name: string }[] | null }[] | null;
}

/**
 * Recent incident activity at the technician's assigned sites
 * (incident_events_technician_read scopes this) — reused as the activity
 * feed rather than building a separate system, per the task's own guidance.
 */
export async function getRecentActivity(): Promise<ActivityItemView[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("incident_events")
    .select("id, event_type, timestamp, metadata, incidents(type, sites(name), cameras(name))")
    .order("timestamp", { ascending: false })
    .limit(20);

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
