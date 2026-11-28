import type { IncidentSeverity, IncidentType } from "./types";

/**
 * Customer-facing translations for incident types. Raw enum values must
 * never reach the UI — every incident type handled by the system needs an
 * entry here.
 */
export const INCIDENT_TYPE_LABELS: Record<IncidentType, string> = {
  CAMERA_OFFLINE: "Camera offline",
  NO_VIDEO_SIGNAL: "No video signal",
  RECORDING_DISABLED: "Recording is disabled",
  LOW_RETENTION: "Recording retention is below requirement",
  RECORDER_OFFLINE: "Recorder offline",
  RECORDER_STORAGE_FAILURE: "Recorder storage issue",
  EDGE_DEVICE_OFFLINE: "Monitoring device offline",
};

/**
 * Full, friendly sentences for the client-facing issue detail page's "What's
 * happening" section — a parallel map to INCIDENT_TYPE_LABELS above (short
 * label vs. full sentence), not a second translation system.
 */
export const INCIDENT_TYPE_DESCRIPTIONS: Record<IncidentType, (equipmentName: string) => string> = {
  CAMERA_OFFLINE: (name) => `${name} is currently offline and isn't sending data.`,
  NO_VIDEO_SIGNAL: (name) => `${name} is online but isn't receiving a video signal.`,
  RECORDING_DISABLED: (name) => `Recording is currently disabled on ${name}.`,
  LOW_RETENTION: (name) => `${name}'s recording retention is below the required minimum.`,
  RECORDER_OFFLINE: (name) => `${name} is currently offline.`,
  RECORDER_STORAGE_FAILURE: (name) => `${name} is reporting a storage issue.`,
  EDGE_DEVICE_OFFLINE: (name) => `${name} is currently offline.`,
};

export const INCIDENT_SEVERITY_LABELS: Record<IncidentSeverity, string> = {
  CRITICAL: "Critical",
  HIGH: "High priority",
  MEDIUM: "Medium priority",
  LOW: "Low priority",
};

/**
 * The full incident_status enum (OPEN/ACKNOWLEDGED/INVESTIGATING/RESOLVED/
 * CLOSED) — getOpenIncidents() only ever returns the first three, but
 * Admin Service detail can show a resolved incident's context too (see
 * features/admin/service/queries.ts), so raw values must be covered here
 * as well rather than falling through to the unlabelled enum string.
 */
export const INCIDENT_STATUS_LABELS: Record<string, string> = {
  OPEN: "Open",
  ACKNOWLEDGED: "Acknowledged",
  INVESTIGATING: "Investigating",
  RESOLVED: "Resolved",
  CLOSED: "Closed",
};

const OPEN_STATUSES = new Set(["OPEN", "ACKNOWLEDGED", "INVESTIGATING"]);

/** An incident counts as "open" (needs attention) while not resolved or closed. */
export function isOpenStatus(status: string): boolean {
  return OPEN_STATUSES.has(status);
}
