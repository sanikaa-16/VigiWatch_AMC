import type { ConnectivityStatus, RecordingStatus } from "./types";

/** Raw camera states must never reach the UI — every value needs a translation here. */
export const CONNECTIVITY_STATUS_LABELS: Record<ConnectivityStatus, string> = {
  ONLINE: "Operational",
  OFFLINE: "Camera offline",
  UNKNOWN: "Status unknown",
};

export const RECORDING_STATUS_LABELS: Record<RecordingStatus, string> = {
  ENABLED: "Recording enabled",
  DISABLED: "Recording is disabled",
  UNKNOWN: "Recording status unknown",
};

/**
 * Below this many days of retention, a camera's retention is flagged as
 * below requirement. Matches edge-agent/src/health/normalize.ts's own
 * MIN_RETENTION_DAYS constant — kept in sync manually since the web app and
 * edge-agent are separate deployable packages.
 */
export const MIN_RETENTION_DAYS = 7;
