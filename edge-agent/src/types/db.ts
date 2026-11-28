/**
 * Row shapes for the existing Supabase schema, limited to the columns the
 * edge agent actually reads or writes. Names and enum values match the live
 * schema exactly (verified via the project's PostgREST OpenAPI spec) —
 * do not add columns here that don't already exist in the database.
 */

export interface EdgeDeviceRow {
  id: string;
  site_id: string;
  device_identifier: string;
  status: string;
  check_interval_minutes: number;
}

export interface RecorderRow {
  id: string;
  site_id: string;
  edge_device_id: string | null;
  name: string;
  driver_type: string;
  status: string;
  created_at: string;
}

export interface CameraRow {
  id: string;
  site_id: string;
  recorder_id: string;
  channel_number: number;
  connectivity_status: string;
  recording_status: string;
  retention_days: number;
  last_seen_at: string | null;
}

export interface HealthCheckInsert {
  camera_id: string;
  edge_device_id?: string;
  checked_at: string;
  connectivity_status: string;
  recording_status: string;
  retention_days: number;
  response_time_ms?: number;
  result: string;
  failure_reason: string | null;
  raw_data?: Record<string, unknown>;
}

export interface IncidentRow {
  id: string;
  site_id: string;
  camera_id: string | null;
  recorder_id: string | null;
  edge_device_id: string | null;
  type: string;
  severity: string;
  status: string;
  title: string;
  description: string | null;
  started_at: string;
  resolved_at: string | null;
  created_at: string;
}

export interface IncidentInsert {
  site_id: string;
  camera_id?: string | null;
  recorder_id?: string | null;
  edge_device_id?: string | null;
  type: string;
  severity: string;
  title: string;
  description?: string;
  started_at: string;
}

export interface IncidentEventInsert {
  incident_id: string;
  event_type: string;
  metadata?: Record<string, unknown>;
}
