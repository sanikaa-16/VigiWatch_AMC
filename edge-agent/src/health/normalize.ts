import type {
  CameraHealthEvaluation,
  CameraHealthResult,
  CameraIncidentType,
  IncidentSeverity,
} from "../types/index.js";

/** Below this many days of retention, a camera is flagged LOW_RETENTION. */
export const MIN_RETENTION_DAYS = 7;

export const CAMERA_INCIDENT_SEVERITY: Record<CameraIncidentType, IncidentSeverity> = {
  CAMERA_OFFLINE: "HIGH",
  NO_VIDEO_SIGNAL: "HIGH",
  RECORDING_DISABLED: "MEDIUM",
  LOW_RETENTION: "LOW",
};

export const CAMERA_INCIDENT_TITLE: Record<CameraIncidentType, (cameraName: string) => string> = {
  CAMERA_OFFLINE: (name) => `Camera "${name}" is offline`,
  NO_VIDEO_SIGNAL: (name) => `Camera "${name}" has no video signal`,
  RECORDING_DISABLED: (name) => `Recording is disabled on camera "${name}"`,
  LOW_RETENTION: (name) => `Camera "${name}" has low storage retention`,
};

/**
 * Evaluates a single camera's health against VigiWatch's failure rules, in
 * priority order: offline > no signal > recording disabled > low retention.
 * Only one incident type is ever active per camera per cycle.
 */
export function evaluateCameraHealth(
  health: CameraHealthResult,
  retentionDays: number
): CameraHealthEvaluation {
  if (health.connectivityStatus !== "ONLINE") {
    return {
      result: "FAIL",
      failureReason: "Camera is not reachable on the network.",
      incidentType: "CAMERA_OFFLINE",
    };
  }

  if (!health.hasVideoSignal) {
    return {
      result: "FAIL",
      failureReason: "Camera is reachable but reporting no video signal.",
      incidentType: "NO_VIDEO_SIGNAL",
    };
  }

  if (health.recordingStatus !== "ENABLED") {
    return {
      result: "FAIL",
      failureReason: "Recording is disabled on this camera.",
      incidentType: "RECORDING_DISABLED",
    };
  }

  if (retentionDays < MIN_RETENTION_DAYS) {
    return {
      result: "WARNING",
      failureReason: `Retention is ${retentionDays} day(s), below the ${MIN_RETENTION_DAYS}-day minimum.`,
      incidentType: "LOW_RETENTION",
    };
  }

  return { result: "PASS", failureReason: null, incidentType: null };
}
