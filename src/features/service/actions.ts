"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth/currentUser";
import { INCIDENT_TYPE_LABELS } from "@/features/incidents/labels";
import type { IncidentType } from "@/features/incidents/types";

export type RequestServiceResult =
  | { ok: true; status: "created" | "already_requested"; requestId: string }
  | { ok: false; error: "UNAUTHENTICATED" | "INCIDENT_NOT_FOUND" };

interface IncidentForRequest {
  id: string;
  site_id: string;
  type: IncidentType;
  cameras: { name: string } | { name: string }[] | null;
}

function one<T>(value: T | T[] | null): T | null {
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

/**
 * Creates a service request for an open incident — the client's only
 * available action on Overview. Re-validates everything server-side rather
 * than trusting the button's rendered state:
 *   - the incident must actually be readable by this session (RLS scopes
 *     this to the caller's own organisation; there is no separate manual
 *     org_id check because Postgres RLS is the source of truth here),
 *   - an existing request for the same incident is never duplicated.
 * The INSERT uses the caller's own RLS-scoped session (not the service-role
 * client) — RLS itself permits a client to file a request for their own
 * organisation's site, which is exactly the access this needs.
 */
export async function requestServiceForIncident(incidentId: string): Promise<RequestServiceResult> {
  const currentUser = await getCurrentUser();
  if (currentUser.status !== "active") {
    return { ok: false, error: "UNAUTHENTICATED" };
  }

  const supabase = await createClient();

  const { data: incidentData, error: incidentError } = await supabase
    .from("incidents")
    .select("id, site_id, type, cameras(name)")
    .eq("id", incidentId)
    .maybeSingle();

  if (incidentError) throw incidentError;
  if (!incidentData) {
    return { ok: false, error: "INCIDENT_NOT_FOUND" };
  }
  const incident = incidentData as IncidentForRequest;

  const { data: existing, error: existingError } = await supabase
    .from("service_requests")
    .select("id")
    .eq("incident_id", incident.id)
    .limit(1)
    .maybeSingle();

  if (existingError) throw existingError;
  if (existing) {
    return { ok: true, status: "already_requested", requestId: existing.id as string };
  }

  const camera = one(incident.cameras);
  const issueLabel = INCIDENT_TYPE_LABELS[incident.type] ?? "an issue";
  const description = camera
    ? `Please resolve: ${issueLabel} — ${camera.name}.`
    : `Please resolve: ${issueLabel}.`;

  const { data: inserted, error: insertError } = await supabase
    .from("service_requests")
    .insert({
      site_id: incident.site_id,
      requested_by_client_user_id: currentUser.clientUserId,
      incident_id: incident.id,
      description,
      status: "REQUESTED",
    })
    .select("id")
    .single();

  if (insertError) {
    // Unique-constraint-style race (double click / two tabs) -> treat as already requested.
    if (insertError.code === "23505") {
      const { data: raceExisting, error: raceLookupError } = await supabase
        .from("service_requests")
        .select("id")
        .eq("incident_id", incident.id)
        .limit(1)
        .maybeSingle();
      if (raceLookupError) throw raceLookupError;
      if (raceExisting) {
        return { ok: true, status: "already_requested", requestId: raceExisting.id as string };
      }
    }
    throw insertError;
  }

  revalidatePath("/overview");
  revalidatePath("/service");
  revalidatePath(`/issues/${incident.id}`);
  return { ok: true, status: "created", requestId: inserted.id as string };
}
