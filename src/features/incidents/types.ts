export type IncidentType =
  | "CAMERA_OFFLINE"
  | "NO_VIDEO_SIGNAL"
  | "RECORDING_DISABLED"
  | "LOW_RETENTION"
  | "RECORDER_OFFLINE"
  | "RECORDER_STORAGE_FAILURE"
  | "EDGE_DEVICE_OFFLINE";

export type IncidentSeverity = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";

/** Raw shape of the columns this feature reads off `incidents`. */
export interface IncidentRow {
  id: string;
  site_id: string;
  camera_id: string | null;
  recorder_id: string | null;
  edge_device_id: string | null;
  type: IncidentType;
  severity: IncidentSeverity;
  status: string;
  started_at: string;
}

/** Customer-facing view of one open incident, ready to render. */
export interface OpenIncidentView {
  id: string;
  siteId: string;
  /** Not displayed directly — used only to dedupe affected cameras for health counts. */
  cameraId: string | null;
  siteName: string;
  equipmentName: string;
  issueLabel: string;
  severity: IncidentSeverity;
  severityLabel: string;
  /** Always one of OPEN/ACKNOWLEDGED/INVESTIGATING — getOpenIncidents() never returns anything else. */
  status: string;
  statusLabel: string;
  detectedAt: string;
  hasServiceRequest: boolean;
}

/** The camera-specific facts shown in the issue detail page's "System status" section — omitted when the incident has no associated camera. */
export interface IncidentCameraStatus {
  connectivityLabel: string;
  recordingLabel: string;
  lastCheckedAt: string | null;
}

/** Full client-facing detail for a single incident — /issues/[incidentId]. */
export interface IncidentDetailView {
  id: string;
  siteId: string;
  siteName: string;
  cameraId: string | null;
  equipmentName: string;
  equipmentLocation: string | null;
  issueLabel: string;
  issueDescription: string;
  severity: IncidentSeverity;
  severityLabel: string;
  status: string;
  statusLabel: string;
  isOpen: boolean;
  detectedAt: string;
  resolvedAt: string | null;
  resolution: string | null;
  hasServiceRequest: boolean;
  camera: IncidentCameraStatus | null;
}
