export type ConnectivityStatus = "ONLINE" | "OFFLINE" | "UNKNOWN";
export type RecordingStatus = "ENABLED" | "DISABLED" | "UNKNOWN";

export interface CameraRow {
  id: string;
  site_id: string;
  name: string;
  location: string | null;
  connectivity_status: ConnectivityStatus;
  recording_status: RecordingStatus;
  retention_days: number;
  last_seen_at: string | null;
}

export type OverallStatus = "HEALTHY" | "NEEDS_ATTENTION" | "CRITICAL";

export interface HealthSummary {
  totalCameras: number;
  operationalCameras: number;
  camerasNeedingAttention: number;
  overallStatus: OverallStatus;
}
