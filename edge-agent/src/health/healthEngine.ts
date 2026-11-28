import { loadConfig } from "../config/env.js";
import { getSupabaseClient } from "../config/supabaseClient.js";
import { getAdapter } from "../adapters/registry.js";
import {
  getCamerasForRecorder,
  getConfiguredRecorder,
  getEdgeDeviceByIdentifier,
  insertHealthCheck,
  updateCameraState,
  updateRecorderState,
} from "./db.js";
import { evaluateCameraHealth } from "./normalize.js";
import { syncCameraIncident, syncRecorderIncident } from "./incidents.js";
import { logger, serializeError } from "../utils/logger.js";

export interface HealthCheckSummary {
  edgeDeviceId: string;
  recorderId: string | null;
  camerasChecked: number;
  camerasPassed: number;
  camerasWarning: number;
  camerasFailed: number;
  camerasSkipped: number;
}

function emptySummary(edgeDeviceId: string, recorderId: string | null): HealthCheckSummary {
  return {
    edgeDeviceId,
    recorderId,
    camerasChecked: 0,
    camerasPassed: 0,
    camerasWarning: 0,
    camerasFailed: 0,
    camerasSkipped: 0,
  };
}

/**
 * One full health-check cycle: Customer LAN -> Edge Agent -> Health Engine ->
 * normalized health result -> Supabase. Reads the configured recorder and its
 * cameras from Supabase, checks them through the recorder's adapter, then
 * writes health_checks rows, updates camera/recorder state, and reconciles
 * incidents — all against the existing schema, never creating new rows for
 * recorders/cameras/sites (those are provisioned elsewhere).
 */
export async function runHealthCheck(): Promise<HealthCheckSummary> {
  const config = loadConfig();
  const supabase = getSupabaseClient();

  logger.info("health_check.started", { edgeDeviceId: config.edgeDeviceId });

  const edgeDevice = await getEdgeDeviceByIdentifier(supabase, config.edgeDeviceId);
  if (!edgeDevice) {
    throw new Error(
      `No edge_devices row found for device_identifier="${config.edgeDeviceId}". ` +
        `Provision this edge device in VigiWatch before running the agent.`
    );
  }

  const recorder = await getConfiguredRecorder(supabase, edgeDevice.id);
  if (!recorder) {
    logger.warn("health_check.no_recorder_configured", { edgeDeviceId: edgeDevice.id });
    return emptySummary(edgeDevice.id, null);
  }

  logger.info("recorder_check.started", { recorderId: recorder.id, driverType: recorder.driver_type });
  const adapter = getAdapter(recorder.driver_type);

  const connected = await adapter.testConnection();
  if (!connected) {
    logger.error("recorder_check.unreachable", { recorderId: recorder.id });
    await updateRecorderState(supabase, recorder.id, { status: "OFFLINE" });
    await syncRecorderIncident(supabase, recorder, edgeDevice.id, false);
    return emptySummary(edgeDevice.id, recorder.id);
  }

  const recorderHealth = await adapter.getRecorderHealth();
  const storageHealth = await adapter.getStorageHealth();
  await updateRecorderState(supabase, recorder.id, {
    status: "ONLINE",
    last_seen_at: new Date().toISOString(),
  });
  await syncRecorderIncident(supabase, recorder, edgeDevice.id, true);
  logger.info("recorder_check.completed", {
    recorderId: recorder.id,
    responseTimeMs: recorderHealth.responseTimeMs,
    storageUsedPercent: storageHealth.usedPercent,
    storageHealthy: storageHealth.healthy,
  });

  const [discoveredCameras, retention, dbCameras] = await Promise.all([
    adapter.getCameras(),
    adapter.getRetention(),
    getCamerasForRecorder(supabase, recorder.id),
  ]);

  const retentionByChannel = new Map(retention.map((r) => [r.channel, r.retentionDays]));
  const dbCameraByChannel = new Map(dbCameras.map((c) => [c.channel_number, c]));

  const summary = emptySummary(edgeDevice.id, recorder.id);

  for (const descriptor of discoveredCameras) {
    const dbCamera = dbCameraByChannel.get(descriptor.channel);
    if (!dbCamera) {
      logger.warn("camera_check.skipped_unregistered", {
        channel: descriptor.channel,
        name: descriptor.name,
      });
      summary.camerasSkipped += 1;
      continue;
    }

    try {
      const camHealth = await adapter.getCameraHealth(descriptor.channel);
      const retentionDays = retentionByChannel.get(descriptor.channel) ?? dbCamera.retention_days;
      const evaluation = evaluateCameraHealth(camHealth, retentionDays);

      await insertHealthCheck(supabase, {
        camera_id: dbCamera.id,
        edge_device_id: edgeDevice.id,
        checked_at: camHealth.checkedAt,
        connectivity_status: camHealth.connectivityStatus,
        recording_status: camHealth.recordingStatus,
        retention_days: retentionDays,
        response_time_ms: camHealth.responseTimeMs,
        result: evaluation.result,
        failure_reason: evaluation.failureReason,
        raw_data: camHealth.raw,
      });

      await updateCameraState(supabase, dbCamera.id, {
        connectivity_status: camHealth.connectivityStatus,
        recording_status: camHealth.recordingStatus,
        retention_days: retentionDays,
        last_seen_at: camHealth.connectivityStatus === "ONLINE" ? camHealth.checkedAt : dbCamera.last_seen_at,
      });

      await syncCameraIncident(supabase, {
        camera: dbCamera,
        recorderId: recorder.id,
        edgeDeviceId: edgeDevice.id,
        cameraName: descriptor.name,
        incidentType: evaluation.incidentType,
        failureReason: evaluation.failureReason,
      });

      summary.camerasChecked += 1;
      if (evaluation.result === "PASS") summary.camerasPassed += 1;
      else if (evaluation.result === "WARNING") summary.camerasWarning += 1;
      else summary.camerasFailed += 1;

      logger.info("camera_check.completed", {
        channel: descriptor.channel,
        cameraId: dbCamera.id,
        result: evaluation.result,
        incidentType: evaluation.incidentType,
      });
    } catch (error) {
      logger.error("camera_check.failed", {
        channel: descriptor.channel,
        cameraId: dbCamera.id,
        error: serializeError(error),
      });
      summary.camerasSkipped += 1;
    }
  }

  logger.info("health_check.completed", { ...summary });
  return summary;
}
