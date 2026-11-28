import { createClient } from "@/lib/supabase/server";
import { getCameras } from "@/features/monitoring/queries";
import { getOpenIncidents } from "@/features/incidents/queries";
import type {
  ClientUserStatus,
  OrganizationClientUserRow,
  OrganizationDetail,
  OrganizationListItem,
  OrganizationOverview,
  OrganizationSiteRow,
  OrganizationStatus,
} from "./types";

/** Mirrors the OPEN_SERVICE_REQUEST_STATUSES set used by the admin dashboard summary. */
export const OPEN_SERVICE_REQUEST_STATUSES = ["REQUESTED", "SCHEDULED", "IN_PROGRESS"];

interface OrganizationRow {
  id: string;
  name: string;
  code: string;
  industry: string | null;
  status: OrganizationStatus;
  created_at: string;
}

function countByOrganization(rows: { organization_id: string }[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const row of rows) {
    counts.set(row.organization_id, (counts.get(row.organization_id) ?? 0) + 1);
  }
  return counts;
}

export interface OrganizationListFilter {
  search?: string;
  status?: OrganizationStatus;
}

/**
 * All organisations, admin-scoped via the existing organizations_admin_all
 * RLS policy (never a service-role bypass). The status filter is a plain
 * .eq() pushed to Postgres; the search term is matched in JS rather than
 * built into a PostgREST .or() filter string, so a crafted search term can
 * never be used to inject extra filter clauses.
 */
export async function getOrganizations(filter: OrganizationListFilter = {}): Promise<OrganizationListItem[]> {
  const supabase = await createClient();

  let query = supabase
    .from("organizations")
    .select("id, name, code, industry, status, created_at")
    .order("name", { ascending: true });

  if (filter.status) {
    query = query.eq("status", filter.status);
  }

  const { data, error } = await query;
  if (error) throw error;

  let organizations = (data ?? []) as OrganizationRow[];

  const term = filter.search?.trim().toLowerCase();
  if (term) {
    organizations = organizations.filter(
      (org) => org.name.toLowerCase().includes(term) || org.code.toLowerCase().includes(term)
    );
  }

  const [sitesResult, clientUsersResult] = await Promise.all([
    supabase.from("sites").select("organization_id"),
    supabase.from("client_users").select("organization_id"),
  ]);
  if (sitesResult.error) throw sitesResult.error;
  if (clientUsersResult.error) throw clientUsersResult.error;

  const siteCounts = countByOrganization(sitesResult.data ?? []);
  const clientUserCounts = countByOrganization(clientUsersResult.data ?? []);

  return organizations.map((org) => ({
    id: org.id,
    name: org.name,
    code: org.code,
    industry: org.industry,
    status: org.status,
    createdAt: org.created_at,
    siteCount: siteCounts.get(org.id) ?? 0,
    clientUserCount: clientUserCounts.get(org.id) ?? 0,
  }));
}

/** A single organisation by id, admin-scoped. Returns null when it doesn't exist. */
export async function getOrganizationById(organizationId: string): Promise<OrganizationDetail | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("organizations")
    .select("id, name, code, industry, status, created_at")
    .eq("id", organizationId)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  const row = data as OrganizationRow;
  return {
    id: row.id,
    name: row.name,
    code: row.code,
    industry: row.industry,
    status: row.status,
    createdAt: row.created_at,
  };
}

/**
 * Operational counts for one organisation. Camera/incident figures reuse the
 * exact same getCameras()/getOpenIncidents() used everywhere else, filtered
 * down to this organisation's own site ids — no separate definition of
 * "open" is introduced here.
 */
export async function getOrganizationOverview(organizationId: string): Promise<OrganizationOverview> {
  const supabase = await createClient();

  const { data: siteRows, error: siteError } = await supabase
    .from("sites")
    .select("id, status")
    .eq("organization_id", organizationId);
  if (siteError) throw siteError;

  const siteIds = (siteRows ?? []).map((row) => row.id as string);
  const activeSiteCount = (siteRows ?? []).filter((row) => row.status === "ACTIVE").length;

  const [clientUserResult, technicianSiteResult, cameraResult, serviceRequestResult, openIncidents] =
    await Promise.all([
      supabase
        .from("client_users")
        .select("id", { count: "exact", head: true })
        .eq("organization_id", organizationId),
      siteIds.length
        ? supabase.from("technician_sites").select("technician_id").eq("status", "ACTIVE").in("site_id", siteIds)
        : Promise.resolve({ data: [] as { technician_id: string }[], error: null }),
      siteIds.length
        ? supabase.from("cameras").select("id", { count: "exact", head: true }).in("site_id", siteIds)
        : Promise.resolve({ count: 0, error: null }),
      siteIds.length
        ? supabase.from("service_requests").select("status").in("site_id", siteIds)
        : Promise.resolve({ data: [] as { status: string }[], error: null }),
      getOpenIncidents(),
    ]);

  if (clientUserResult.error) throw clientUserResult.error;
  if (technicianSiteResult.error) throw technicianSiteResult.error;
  if (cameraResult.error) throw cameraResult.error;
  if (serviceRequestResult.error) throw serviceRequestResult.error;

  const technicianIds = new Set((technicianSiteResult.data ?? []).map((row) => row.technician_id));
  const openServiceRequestCount = (serviceRequestResult.data ?? []).filter((row) =>
    OPEN_SERVICE_REQUEST_STATUSES.includes(row.status)
  ).length;
  const siteIdSet = new Set(siteIds);
  const openIncidentCount = openIncidents.filter((incident) => siteIdSet.has(incident.siteId)).length;

  return {
    siteCount: siteIds.length,
    activeSiteCount,
    clientUserCount: clientUserResult.count ?? 0,
    technicianCount: technicianIds.size,
    cameraCount: cameraResult.count ?? 0,
    openIncidentCount,
    openServiceRequestCount,
  };
}

/** Compact per-site rows for the organisation detail page. */
export async function getOrganizationSites(organizationId: string): Promise<OrganizationSiteRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("sites")
    .select("id, name, code, city, state, status")
    .eq("organization_id", organizationId)
    .order("name", { ascending: true });
  if (error) throw error;

  const sites = data ?? [];
  const siteIdSet = new Set(sites.map((site) => site.id as string));

  const [cameras, openIncidents] = await Promise.all([getCameras(), getOpenIncidents()]);

  const cameraCounts = new Map<string, number>();
  for (const camera of cameras) {
    if (!siteIdSet.has(camera.site_id)) continue;
    cameraCounts.set(camera.site_id, (cameraCounts.get(camera.site_id) ?? 0) + 1);
  }

  const issueCounts = new Map<string, number>();
  for (const incident of openIncidents) {
    if (!siteIdSet.has(incident.siteId)) continue;
    issueCounts.set(incident.siteId, (issueCounts.get(incident.siteId) ?? 0) + 1);
  }

  return sites.map((site) => ({
    id: site.id as string,
    name: site.name as string,
    code: site.code as string,
    location: [site.city, site.state].filter(Boolean).join(", ") || null,
    status: site.status as string,
    cameraCount: cameraCounts.get(site.id as string) ?? 0,
    openIssueCount: issueCounts.get(site.id as string) ?? 0,
  }));
}

/** Client users belonging to one organisation. No email — see the note on OrganizationClientUserRow. */
export async function getOrganizationClientUsers(organizationId: string): Promise<OrganizationClientUserRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("client_users")
    .select("id, name, status, created_at")
    .eq("organization_id", organizationId)
    .order("created_at", { ascending: true });
  if (error) throw error;

  return (data ?? []).map((row) => ({
    id: row.id as string,
    name: row.name as string,
    status: row.status as ClientUserStatus,
    createdAt: row.created_at as string,
  }));
}
