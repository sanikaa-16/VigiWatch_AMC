import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  CameraRow,
  EdgeDeviceRow,
  HealthCheckInsert,
  IncidentEventInsert,
  IncidentInsert,
  IncidentRow,
  RecorderRow,
} from "../types/index.js";
import { logger } from "../utils/logger.js";

const OPEN_INCIDENT_STATUSES = ["OPEN", "ACKNOWLEDGED", "INVESTIGATING"];
const CAMERA_INCIDENT_TYPES = [
  "CAMERA_OFFLINE",
  "NO_VIDEO_SIGNAL",
  "RECORDING_DISABLED",
  "LOW_RETENTION",
];

export async function getEdgeDeviceByIdentifier(
  supabase: SupabaseClient,
  deviceIdentifier: string
): Promise<EdgeDeviceRow | null> {
  const { data, error } = await supabase
    .from("edge_devices")
    .select("id, site_id, device_identifier, status, check_interval_minutes")
    .eq("device_identifier", deviceIdentifier)
    .maybeSingle();

  if (error) {
    logger.error("supabase.edge_device_lookup_failed", { message: error.message });
    throw error;
  }
  return data as EdgeDeviceRow | null;
}

/** Picks the first recorder configured for this edge device (see README assumptions). */
export async function getConfiguredRecorder(
  supabase: SupabaseClient,
  edgeDeviceId: string
): Promise<RecorderRow | null> {
  const { data, error } = await supabase
    .from("recorders")
    .select("id, site_id, edge_device_id, name, driver_type, status, created_at")
    .eq("edge_device_id", edgeDeviceId)
    .order("created_at", { ascending: true });

  if (error) {
    logger.error("supabase.recorder_lookup_failed", { message: error.message });
    throw error;
  }

  const recorders = (data ?? []) as RecorderRow[];
  if (recorders.length > 1) {
    logger.warn("recorder_lookup.multiple_recorders_found", {
      edgeDeviceId,
      count: recorders.length,
      usingRecorderId: recorders[0].id,
    });
  }

  return recorders[0] ?? null;
}

export async function getCamerasForRecorder(
  supabase: SupabaseClient,
  recorderId: string
): Promise<CameraRow[]> {
  const { data, error } = await supabase
    .from("cameras")
    .select(
      "id, site_id, recorder_id, channel_number, connectivity_status, recording_status, retention_days, last_seen_at"
    )
    .eq("recorder_id", recorderId);

  if (error) {
    logger.error("supabase.camera_lookup_failed", { message: error.message });
    throw error;
  }
  return (data ?? []) as CameraRow[];
}

export async function insertHealthCheck(
  supabase: SupabaseClient,
  row: HealthCheckInsert
): Promise<void> {
  const { error } = await supabase.from("health_checks").insert(row);
  if (error) {
    logger.error("supabase.health_check_insert_failed", { message: error.message });
    throw error;
  }
}

export async function updateCameraState(
  supabase: SupabaseClient,
  cameraId: string,
  patch: Partial<
    Pick<CameraRow, "connectivity_status" | "recording_status" | "retention_days" | "last_seen_at">
  >
): Promise<void> {
  const { error } = await supabase.from("cameras").update(patch).eq("id", cameraId);
  if (error) {
    logger.error("supabase.camera_update_failed", { message: error.message, cameraId });
    throw error;
  }
}

export async function updateRecorderState(
  supabase: SupabaseClient,
  recorderId: string,
  patch: Partial<Pick<RecorderRow, "status">> & { last_seen_at?: string }
): Promise<void> {
  const { error } = await supabase.from("recorders").update(patch).eq("id", recorderId);
  if (error) {
    logger.error("supabase.recorder_update_failed", { message: error.message, recorderId });
    throw error;
  }
}

export async function findOpenCameraIncident(
  supabase: SupabaseClient,
  cameraId: string
): Promise<IncidentRow | null> {
  const { data, error } = await supabase
    .from("incidents")
    .select("*")
    .eq("camera_id", cameraId)
    .in("status", OPEN_INCIDENT_STATUSES)
    .in("type", CAMERA_INCIDENT_TYPES)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    logger.error("supabase.incident_lookup_failed", { message: error.message, cameraId });
    throw error;
  }
  return data as IncidentRow | null;
}

export async function findOpenRecorderIncident(
  supabase: SupabaseClient,
  recorderId: string
): Promise<IncidentRow | null> {
  const { data, error } = await supabase
    .from("incidents")
    .select("*")
    .eq("recorder_id", recorderId)
    .eq("type", "RECORDER_OFFLINE")
    .in("status", OPEN_INCIDENT_STATUSES)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    logger.error("supabase.incident_lookup_failed", { message: error.message, recorderId });
    throw error;
  }
  return data as IncidentRow | null;
}

export async function createIncident(
  supabase: SupabaseClient,
  insert: IncidentInsert
): Promise<IncidentRow> {
  const { data, error } = await supabase
    .from("incidents")
    .insert(insert)
    .select()
    .single();

  if (error) {
    logger.error("supabase.incident_create_failed", { message: error.message });
    throw error;
  }
  return data as IncidentRow;
}

export async function touchIncident(supabase: SupabaseClient, incidentId: string): Promise<void> {
  const { error } = await supabase
    .from("incidents")
    .update({ updated_at: new Date().toISOString() })
    .eq("id", incidentId);

  if (error) {
    logger.error("supabase.incident_touch_failed", { message: error.message, incidentId });
    throw error;
  }
}

export async function resolveIncident(
  supabase: SupabaseClient,
  incidentId: string,
  resolution: string
): Promise<void> {
  const { error } = await supabase
    .from("incidents")
    .update({
      status: "RESOLVED",
      resolved_at: new Date().toISOString(),
      resolution,
    })
    .eq("id", incidentId);

  if (error) {
    logger.error("supabase.incident_resolve_failed", { message: error.message, incidentId });
    throw error;
  }
}

export async function insertIncidentEvent(
  supabase: SupabaseClient,
  event: IncidentEventInsert
): Promise<void> {
  const { error } = await supabase.from("incident_events").insert(event);
  if (error) {
    logger.error("supabase.incident_event_insert_failed", { message: error.message });
    throw error;
  }
}
