/**
 * Vendor-neutral domain types shared across the edge agent.
 * These describe concepts the health engine and adapters agree on —
 * never anything Hikvision/Dahua/Uniview/ONVIF-specific.
 */

export type ConnectivityStatus = "ONLINE" | "OFFLINE" | "UNKNOWN";
export type RecordingStatus = "ENABLED" | "DISABLED" | "UNKNOWN";
export type CameraType = "IP" | "ANALOG";
export type HealthResult = "PASS" | "FAIL" | "WARNING";

/** Incident types this development slice knows how to raise. */
export type CameraIncidentType =
  | "CAMERA_OFFLINE"
  | "NO_VIDEO_SIGNAL"
  | "RECORDING_DISABLED"
  | "LOW_RETENTION";

export type IncidentType = CameraIncidentType | "RECORDER_OFFLINE";
export type IncidentSeverity = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";

/** A camera as reported by the recorder/adapter (not the DB row). */
export interface CameraDescriptor {
  channel: number;
  name: string;
  cameraType: CameraType;
}

export interface CameraHealthResult {
  channel: number;
  connectivityStatus: ConnectivityStatus;
  recordingStatus: RecordingStatus;
  hasVideoSignal: boolean;
  responseTimeMs: number;
  checkedAt: string;
  raw?: Record<string, unknown>;
}

export interface RecorderHealth {
  connected: boolean;
  responseTimeMs: number;
  firmwareVersion?: string;
  raw?: Record<string, unknown>;
}

export interface StorageHealth {
  totalGb: number;
  usedGb: number;
  usedPercent: number;
  healthy: boolean;
  raw?: Record<string, unknown>;
}

export interface RetentionInfo {
  channel: number;
  retentionDays: number;
}

/** Result of evaluating a camera's health against VigiWatch's failure rules. */
export interface CameraHealthEvaluation {
  result: HealthResult;
  failureReason: string | null;
  incidentType: CameraIncidentType | null;
}
