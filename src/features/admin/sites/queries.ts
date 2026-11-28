import { createClient } from "@/lib/supabase/server";
import { getCameras } from "@/features/monitoring/queries";
import { computeHealthSummary } from "@/features/monitoring/summary";
import { getOpenIncidents } from "@/features/incidents/queries";
import type {
  AssignableTechnician,
  OrganizationOption,
  SiteDetail,
  SiteListItem,
  SiteStatus,
  SiteSummary,
  SiteTechnicianRow,
  TechnicianStatus,
} from "./types";

function one<T>(value: T | T[] | null): T | null {
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

interface OrgRef {
  name: string;
}

interface SiteRow {
  id: string;
  name: string;
  code: string;
  organization_id: string;
  city: string | null;
  state: string | null;
  status: SiteStatus;
  created_at: string;
  organizations: OrgRef | OrgRef[] | null;
}

export interface SiteListFilter {
  search?: string;
  organizationId?: string;
  status?: SiteStatus;
}

/**
 * All sites, admin-scoped via the existing sites_admin_all RLS policy —
 * never a service-role bypass. Search is matched in JS for the same reason
 * as getOrganizations(): a hand-built PostgREST .or() filter string would
 * let a crafted search term inject extra clauses.
 */
export async function getSites(filter: SiteListFilter = {}): Promise<SiteListItem[]> {
  const supabase = await createClient();

  let query = supabase
    .from("sites")
    .select("id, name, code, organization_id, city, state, status, created_at, organizations(name)")
    .order("name", { ascending: true });

  if (filter.organizationId) {
    query = query.eq("organization_id", filter.organizationId);
  }
  if (filter.status) {
    query = query.eq("status", filter.status);
  }

  const { data, error } = await query;
  if (error) throw error;

  let rows = (data ?? []) as unknown as SiteRow[];

  const term = filter.search?.trim().toLowerCase();
  if (term) {
    rows = rows.filter((row) => {
      const org = one(row.organizations);
      return (
        row.name.toLowerCase().includes(term) ||
        row.code.toLowerCase().includes(term) ||
        (org?.name.toLowerCase().includes(term) ?? false)
      );
    });
  }

  const siteIdSet = new Set(rows.map((row) => row.id));

  const [cameras, openIncidents, technicianSitesResult] = await Promise.all([
    getCameras(),
    getOpenIncidents(),
    supabase.from("technician_sites").select("site_id").eq("status", "ACTIVE"),
  ]);
  if (technicianSitesResult.error) throw technicianSitesResult.error;

  const cameraCounts = new Map<string, number>();
  for (const camera of cameras) {
    if (!siteIdSet.has(camera.site_id)) continue;
    cameraCounts.set(camera.site_id, (cameraCounts.get(camera.site_id) ?? 0) + 1);
  }

  const incidentCounts = new Map<string, number>();
  for (const incident of openIncidents) {
    if (!siteIdSet.has(incident.siteId)) continue;
    incidentCounts.set(incident.siteId, (incidentCounts.get(incident.siteId) ?? 0) + 1);
  }

  const technicianCounts = new Map<string, number>();
  for (const row of technicianSitesResult.data ?? []) {
    const siteId = row.site_id as string;
    if (!siteIdSet.has(siteId)) continue;
    technicianCounts.set(siteId, (technicianCounts.get(siteId) ?? 0) + 1);
  }

  return rows.map((row) => {
    const org = one(row.organizations);
    return {
      id: row.id,
      name: row.name,
      code: row.code,
      organizationId: row.organization_id,
      organizationName: org?.name ?? "Unknown organisation",
      location: [row.city, row.state].filter(Boolean).join(", ") || null,
      status: row.status,
      cameraCount: cameraCounts.get(row.id) ?? 0,
      openIncidentCount: incidentCounts.get(row.id) ?? 0,
      technicianCount: technicianCounts.get(row.id) ?? 0,
      createdAt: row.created_at,
    };
  });
}

interface SiteDetailRow {
  id: string;
  name: string;
  code: string;
  organization_id: string;
  address_line_1: string | null;
  address_line_2: string | null;
  city: string | null;
  state: string | null;
  postal_code: string | null;
  country: string;
  timezone: string;
  status: SiteStatus;
  created_at: string;
  organizations: OrgRef | OrgRef[] | null;
}

/** A single site by id, admin-scoped. Returns null when it doesn't exist. */
export async function getSiteDetail(siteId: string): Promise<SiteDetail | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("sites")
    .select(
      "id, name, code, organization_id, address_line_1, address_line_2, city, state, postal_code, country, timezone, status, created_at, organizations(name)"
    )
    .eq("id", siteId)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  const row = data as unknown as SiteDetailRow;
  const org = one(row.organizations);

  return {
    id: row.id,
    name: row.name,
    code: row.code,
    organizationId: row.organization_id,
    organizationName: org?.name ?? "Unknown organisation",
    addressLine1: row.address_line_1,
    addressLine2: row.address_line_2,
    city: row.city,
    state: row.state,
    postalCode: row.postal_code,
    country: row.country,
    timezone: row.timezone,
    status: row.status,
    createdAt: row.created_at,
  };
}

interface ContractStatusRef {
  status: string;
}

interface ContractSiteRow {
  amc_contracts: ContractStatusRef | ContractStatusRef[] | null;
}

/**
 * Operational counts for one site. Camera/incident figures reuse the exact
 * same getCameras()/getOpenIncidents()/computeHealthSummary() used
 * everywhere else, filtered down to this site — no separate definition of
 * "operational"/"open" is introduced here.
 */
export async function getSiteSummary(siteId: string): Promise<SiteSummary> {
  const supabase = await createClient();

  const [cameras, openIncidents, technicianResult, contractResult] = await Promise.all([
    getCameras(),
    getOpenIncidents(),
    supabase
      .from("technician_sites")
      .select("technician_id", { count: "exact", head: true })
      .eq("site_id", siteId)
      .eq("status", "ACTIVE"),
    supabase.from("contract_sites").select("amc_contracts(status)").eq("site_id", siteId),
  ]);

  if (technicianResult.error) throw technicianResult.error;
  if (contractResult.error) throw contractResult.error;

  const siteCameras = cameras.filter((camera) => camera.site_id === siteId);
  const siteIncidents = openIncidents.filter((incident) => incident.siteId === siteId);
  const health = computeHealthSummary(siteCameras, siteIncidents);

  const activeContractCount = ((contractResult.data ?? []) as unknown as ContractSiteRow[]).filter((row) => {
    const contract = one(row.amc_contracts);
    return contract?.status === "ACTIVE";
  }).length;

  return {
    cameraCount: health.totalCameras,
    operationalCameras: health.operationalCameras,
    camerasNeedingAttention: health.camerasNeedingAttention,
    openIncidentCount: siteIncidents.length,
    assignedTechnicianCount: technicianResult.count ?? 0,
    activeContractCount,
  };
}

interface TechnicianRef {
  id: string;
  name: string;
  employee_code: string;
  specialization: string | null;
  status: TechnicianStatus;
}

interface AssignmentRow {
  technician_id: string;
  technicians: TechnicianRef | TechnicianRef[] | null;
}

/** Technicians currently (ACTIVE-assignment) covering this site. */
export async function getSiteTechnicians(siteId: string): Promise<SiteTechnicianRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("technician_sites")
    .select("technician_id, technicians(id, name, employee_code, specialization, status)")
    .eq("site_id", siteId)
    .eq("status", "ACTIVE")
    .order("assigned_at", { ascending: true });

  if (error) throw error;

  return ((data ?? []) as unknown as AssignmentRow[]).map((row) => {
    const technician = one(row.technicians);
    return {
      technicianId: row.technician_id,
      name: technician?.name ?? "Unknown technician",
      employeeCode: technician?.employee_code ?? "—",
      specialization: technician?.specialization ?? null,
      status: technician?.status ?? "ACTIVE",
    };
  });
}

/** ACTIVE technicians not already actively assigned to this site — the assignable pool. */
export async function getAssignableTechnicians(siteId: string): Promise<AssignableTechnician[]> {
  const supabase = await createClient();
  const [technicianResult, assignedResult] = await Promise.all([
    supabase
      .from("technicians")
      .select("id, name, employee_code, specialization")
      .eq("status", "ACTIVE")
      .order("name", { ascending: true }),
    supabase.from("technician_sites").select("technician_id").eq("site_id", siteId).eq("status", "ACTIVE"),
  ]);

  if (technicianResult.error) throw technicianResult.error;
  if (assignedResult.error) throw assignedResult.error;

  const assignedIds = new Set((assignedResult.data ?? []).map((row) => row.technician_id as string));

  return (technicianResult.data ?? [])
    .filter((row) => !assignedIds.has(row.id as string))
    .map((row) => ({
      id: row.id as string,
      name: row.name as string,
      employeeCode: row.employee_code as string,
      specialization: (row.specialization as string | null) ?? null,
    }));
}

/** id + name + status for every organisation — the picklist for creating a site. */
export async function getOrganizationOptions(): Promise<OrganizationOption[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("organizations")
    .select("id, name, status")
    .order("name", { ascending: true });

  if (error) throw error;
  return (data ?? []) as OrganizationOption[];
}
