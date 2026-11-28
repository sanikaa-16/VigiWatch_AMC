import { createClient } from "@/lib/supabase/server";
import type { CameraRow } from "./types";

/**
 * All cameras visible to the current session. Uses the RLS-scoped server
 * client (not the service-role client), so Postgres RLS — not app code —
 * is what restricts this to the caller's own organisation.
 */
export async function getCameras(): Promise<CameraRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("cameras")
    .select("id, site_id, name, location, connectivity_status, recording_status, retention_days, last_seen_at");

  if (error) throw error;
  return (data ?? []) as CameraRow[];
}
