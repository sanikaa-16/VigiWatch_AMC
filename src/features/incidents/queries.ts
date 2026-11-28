import { createClient } from "@/lib/supabase/server";
import { CONNECTIVITY_STATUS_LABELS, RECORDING_STATUS_LABELS } from "@/features/monitoring/labels";
import type { ConnectivityStatus, RecordingStatus } from "@/features/monitoring/types";
import {
  INCIDENT_SEVERITY_LABELS,
  INCIDENT_STATUS_LABELS,
  INCIDENT_TYPE_DESCRIPTIONS,
  INCIDENT_TYPE_LABELS,
  isOpenStatus,
} from "./labels";
import type { IncidentDetailView, IncidentSeverity, IncidentType, OpenIncidentView } from "./types";

interface RawIncidentRow {
  id: string;
  site_id: string;
  camera_id: string | null;
  type: IncidentType;
  severity: IncidentSeverity;
  status: string;
  started_at: string;
  sites: { name: string } | { name: string }[] | null;
  cameras: { name: string } | { name: string }[] | null;
  recorders: { name: string } | { name: string }[] | null;
  service_requests: { id: string }[] | null;
}

function one<T>(value: T | T[] | null): T | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value;
}

/**
 * Currently open incidents (OPEN/ACKNOWLEDGED/INVESTIGATING) for the caller's
 * organisation, already translated into customer-facing labels. RLS-scoped —
 * never queries or exposes another organisation's incidents.
 */
export async function getOpenIncidents(): Promise<OpenIncidentView[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("incidents")
    .select(
      "id, site_id, camera_id, type, severity, status, started_at, sites(name), cameras(name), recorders(name), service_requests(id)"
    )
    .in("status", ["OPEN", "ACKNOWLEDGED", "INVESTIGATING"])
    .order("started_at", { ascending: false });

  if (error) throw error;

  return ((data ?? []) as RawIncidentRow[]).map((row) => {
    const site = one(row.sites);
    const camera = one(row.cameras);
    const recorder = one(row.recorders);

    return {
      id: row.id,
      siteId: row.site_id,
      cameraId: row.camera_id,
      siteName: site?.name ?? "Unknown site",
      equipmentName: camera?.name ?? recorder?.name ?? "Monitoring device",
      issueLabel: INCIDENT_TYPE_LABELS[row.type] ?? "Needs attention",
      severity: row.severity,
      severityLabel: INCIDENT_SEVERITY_LABELS[row.severity] ?? "",
      status: row.status,
      statusLabel: INCIDENT_STATUS_LABELS[row.status] ?? row.status,
      detectedAt: row.started_at,
      hasServiceRequest: (row.service_requests ?? []).length > 0,
    };
  });
}

interface RawIncidentCamera {
  name: string;
  location: string | null;
  connectivity_status: ConnectivityStatus;
  recording_status: RecordingStatus;
  last_seen_at: string | null;
}

interface RawIncidentDetailRow {
  id: string;
  site_id: string;
  camera_id: string | null;
  type: IncidentType;
  severity: IncidentSeverity;
  status: string;
  started_at: string;
  resolved_at: string | null;
  resolution: string | null;
  sites: { name: string } | { name: string }[] | null;
  cameras: RawIncidentCamera | RawIncidentCamera[] | null;
  recorders: { name: string } | { name: string }[] | null;
  service_requests: { id: string }[] | null;
}

/**
 * A single incident by id, RLS-scoped via the existing incidents_client_read
 * policy — a null result means either the incident doesn't exist at all, or
 * it belongs to another organisation. Both cases must look identical to the
 * client — never confirm that a given ID belongs to someone else's
 * organisation (same pattern as getSiteById/getServiceRequestById).
 */
export async function getIncidentById(incidentId: string): Promise<IncidentDetailView | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("incidents")
    .select(
      "id, site_id, camera_id, type, severity, status, started_at, resolved_at, resolution, sites(name), cameras(name, location, connectivity_status, recording_status, last_seen_at), recorders(name), service_requests(id)"
    )
    .eq("id", incidentId)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  const row = data as unknown as RawIncidentDetailRow;
  const site = one(row.sites);
  const camera = one(row.cameras);
  const recorder = one(row.recorders);
  const equipmentName = camera?.name ?? recorder?.name ?? "Monitoring device";

  return {
    id: row.id,
    siteId: row.site_id,
    siteName: site?.name ?? "Unknown site",
    cameraId: row.camera_id,
    equipmentName,
    equipmentLocation: camera?.location ?? null,
    issueLabel: INCIDENT_TYPE_LABELS[row.type] ?? "Needs attention",
    issueDescription: (INCIDENT_TYPE_DESCRIPTIONS[row.type] ?? (() => "This needs attention."))(equipmentName),
    severity: row.severity,
    severityLabel: INCIDENT_SEVERITY_LABELS[row.severity] ?? "",
    status: row.status,
    statusLabel: INCIDENT_STATUS_LABELS[row.status] ?? row.status,
    isOpen: isOpenStatus(row.status),
    detectedAt: row.started_at,
    resolvedAt: row.resolved_at,
    resolution: row.resolution,
    hasServiceRequest: (row.service_requests ?? []).length > 0,
    camera: camera
      ? {
          connectivityLabel: CONNECTIVITY_STATUS_LABELS[camera.connectivity_status] ?? camera.connectivity_status,
          recordingLabel: RECORDING_STATUS_LABELS[camera.recording_status] ?? camera.recording_status,
          lastCheckedAt: camera.last_seen_at,
        }
      : null,
  };
}
