import type { SupabaseClient } from "@supabase/supabase-js";
import type { CameraIncidentType, CameraRow, RecorderRow } from "../types/index.js";
import {
  createIncident,
  findOpenCameraIncident,
  findOpenRecorderIncident,
  insertIncidentEvent,
  resolveIncident,
  touchIncident,
} from "./db.js";
import { CAMERA_INCIDENT_SEVERITY, CAMERA_INCIDENT_TITLE } from "./normalize.js";
import { logger } from "../utils/logger.js";

interface SyncCameraIncidentParams {
  camera: CameraRow;
  recorderId: string;
  edgeDeviceId: string;
  cameraName: string;
  incidentType: CameraIncidentType | null;
  failureReason: string | null;
}

/**
 * Reconciles a camera's current health against its open incidents:
 * - same failure persists  -> touch the existing incident + log an event (no duplicate row)
 * - failure type changed   -> resolve the old incident, open a new one
 * - camera recovered       -> resolve the open incident
 * - no incident, no failure -> no-op
 */
export async function syncCameraIncident(
  supabase: SupabaseClient,
  params: SyncCameraIncidentParams
): Promise<void> {
  const { camera, recorderId, edgeDeviceId, cameraName, incidentType, failureReason } = params;
  const existing = await findOpenCameraIncident(supabase, camera.id);

  if (incidentType) {
    if (existing && existing.type === incidentType) {
      await touchIncident(supabase, existing.id);
      await insertIncidentEvent(supabase, {
        incident_id: existing.id,
        event_type: "OBSERVED_AGAIN",
        metadata: { failure_reason: failureReason },
      });
      logger.info("incident.updated", { incidentId: existing.id, type: incidentType, cameraId: camera.id });
      return;
    }

    if (existing && existing.type !== incidentType) {
      await resolveIncident(supabase, existing.id, `Superseded by ${incidentType}`);
      await insertIncidentEvent(supabase, {
        incident_id: existing.id,
        event_type: "RESOLVED",
        metadata: { reason: "superseded", supersededBy: incidentType },
      });
      logger.info("incident.resolved", {
        incidentId: existing.id,
        type: existing.type,
        cameraId: camera.id,
        reason: "superseded",
      });
    }

    const created = await createIncident(supabase, {
      site_id: camera.site_id,
      camera_id: camera.id,
      recorder_id: recorderId,
      edge_device_id: edgeDeviceId,
      type: incidentType,
      severity: CAMERA_INCIDENT_SEVERITY[incidentType],
      title: CAMERA_INCIDENT_TITLE[incidentType](cameraName),
      description: failureReason ?? undefined,
      started_at: new Date().toISOString(),
    });
    await insertIncidentEvent(supabase, {
      incident_id: created.id,
      event_type: "CREATED",
      metadata: { failure_reason: failureReason },
    });
    logger.info("incident.created", { incidentId: created.id, type: incidentType, cameraId: camera.id });
    return;
  }

  if (existing) {
    await resolveIncident(supabase, existing.id, "Camera health check passed.");
    await insertIncidentEvent(supabase, {
      incident_id: existing.id,
      event_type: "RESOLVED",
      metadata: { reason: "recovered" },
    });
    logger.info("incident.resolved", {
      incidentId: existing.id,
      type: existing.type,
      cameraId: camera.id,
      reason: "recovered",
    });
  }
}

/** Same reconciliation pattern as syncCameraIncident, but for recorder-level connectivity. */
export async function syncRecorderIncident(
  supabase: SupabaseClient,
  recorder: RecorderRow,
  edgeDeviceId: string,
  online: boolean
): Promise<void> {
  const existing = await findOpenRecorderIncident(supabase, recorder.id);

  if (!online) {
    if (existing) {
      await touchIncident(supabase, existing.id);
      await insertIncidentEvent(supabase, { incident_id: existing.id, event_type: "OBSERVED_AGAIN" });
      logger.info("incident.updated", {
        incidentId: existing.id,
        type: "RECORDER_OFFLINE",
        recorderId: recorder.id,
      });
      return;
    }

    const created = await createIncident(supabase, {
      site_id: recorder.site_id,
      recorder_id: recorder.id,
      edge_device_id: edgeDeviceId,
      type: "RECORDER_OFFLINE",
      severity: "CRITICAL",
      title: `Recorder "${recorder.name}" is unreachable`,
      description: "Edge agent could not establish a connection to the recorder.",
      started_at: new Date().toISOString(),
    });
    await insertIncidentEvent(supabase, { incident_id: created.id, event_type: "CREATED" });
    logger.error("incident.created", {
      incidentId: created.id,
      type: "RECORDER_OFFLINE",
      recorderId: recorder.id,
    });
    return;
  }

  if (existing) {
    await resolveIncident(supabase, existing.id, "Recorder connection restored.");
    await insertIncidentEvent(supabase, {
      incident_id: existing.id,
      event_type: "RESOLVED",
      metadata: { reason: "recovered" },
    });
    logger.info("incident.resolved", {
      incidentId: existing.id,
      type: "RECORDER_OFFLINE",
      recorderId: recorder.id,
      reason: "recovered",
    });
  }
}
