import { createClient } from "@/lib/supabase/server";
import { getOpenIncidents } from "@/features/incidents/queries";
import { INCIDENT_TYPE_LABELS } from "@/features/incidents/labels";
import type { IncidentType } from "@/features/incidents/types";
import { ACTIVITY_EVENT_LABELS } from "@/features/technician/labels";
import type { AdminActivityItemView, DashboardSummary } from "./types";

/**
 * A contract counts as "needing attention" when it's still ACTIVE but ends
 * within this many days (documented, not arbitrary — mirrors the pattern
 * used for the health-status thresholds in features/monitoring/summary.ts).
 */
const CONTRACT_ATTENTION_WINDOW_DAYS = 30;

const ACTIVE_WORK_ORDER_STATUSES = ["ASSIGNED", "SCHEDULED", "IN_PROGRESS"];
const OPEN_SERVICE_REQUEST_STATUSES = ["REQUESTED", "SCHEDULED", "IN_PROGRESS"];

function one<T>(value: T | T[] | null): T | null {
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

/**
 * Platform-wide operational summary for the admin dashboard. Every query
 * here uses the RLS-scoped session client — under an ADMIN session, the
 * existing {table}_admin_all policies are what grant visibility across all
 * organisations, not a service-role bypass. openIncidents reuses the exact
 * same getOpenIncidents() used everywhere else in the app (there is only
 * one definition of "open"), surfaced here purely as context for the
 * Service row — this is not a monitoring dashboard.
 */
export async function getDashboardSummary(): Promise<DashboardSummary> {
  const supabase = await createClient();

  const [orgResult, siteResult, openIncidents, serviceRequestResult, workOrderStatusResult, contractResult] =
    await Promise.all([
      supabase.from("organizations").select("id", { count: "exact", head: true }).eq("status", "ACTIVE"),
      supabase.from("sites").select("id", { count: "exact", head: true }).eq("status", "ACTIVE"),
      getOpenIncidents(),
      supabase
        .from("service_requests")
        .select("id", { count: "exact", head: true })
        .in("status", OPEN_SERVICE_REQUEST_STATUSES),
      supabase.from("work_orders").select("status"),
      supabase.from("amc_contracts").select("end_date").eq("status", "ACTIVE"),
    ]);

  if (orgResult.error) throw orgResult.error;
  if (siteResult.error) throw siteResult.error;
  if (serviceRequestResult.error) throw serviceRequestResult.error;
  if (workOrderStatusResult.error) throw workOrderStatusResult.error;
  if (contractResult.error) throw contractResult.error;

  const workOrderStatuses = (workOrderStatusResult.data ?? []).map((row) => row.status as string);
  const activeWorkOrders = workOrderStatuses.filter((status) =>
    ACTIVE_WORK_ORDER_STATUSES.includes(status)
  ).length;
  const scheduledWorkOrders = workOrderStatuses.filter((status) => status === "SCHEDULED").length;

  const attentionCutoff = new Date();
  attentionCutoff.setDate(attentionCutoff.getDate() + CONTRACT_ATTENTION_WINDOW_DAYS);
  const contractRows = contractResult.data ?? [];
  const contractsNeedingAttention = contractRows.filter(
    (contract) => new Date(contract.end_date as string) <= attentionCutoff
  ).length;

  return {
    activeOrganizations: orgResult.count ?? 0,
    activeSites: siteResult.count ?? 0,
    openServiceRequests: serviceRequestResult.count ?? 0,
    activeWorkOrders,
    scheduledWorkOrders,
    openIncidents: openIncidents.length,
    activeContracts: contractRows.length,
    contractsNeedingAttention,
  };
}

interface RawActivityIncident {
  type: IncidentType;
  sites: { name: string } | { name: string }[] | null;
  cameras: { name: string } | { name: string }[] | null;
}

interface RawActivityRow {
  id: string;
  event_type: string;
  timestamp: string;
  incidents: RawActivityIncident | RawActivityIncident[] | null;
}

/** Recent platform-wide incident activity — the existing incident_events table, not a separate audit system. */
export async function getRecentActivity(): Promise<AdminActivityItemView[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("incident_events")
    .select("id, event_type, timestamp, incidents(type, sites(name), cameras(name))")
    .order("timestamp", { ascending: false })
    .limit(10);

  if (error) throw error;

  return ((data ?? []) as unknown as RawActivityRow[]).map((row) => {
    const incident = one(row.incidents);
    const site = incident ? one(incident.sites) : null;
    const camera = incident ? one(incident.cameras) : null;

    return {
      id: row.id,
      label: ACTIVITY_EVENT_LABELS[row.event_type] ?? "Activity",
      siteName: site?.name ?? "Unknown site",
      equipmentName: camera?.name ?? null,
      detail: incident ? (INCIDENT_TYPE_LABELS[incident.type] ?? null) : null,
      occurredAt: row.timestamp,
    };
  });
}
