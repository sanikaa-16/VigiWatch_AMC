export type OrganizationStatus = "ACTIVE" | "INACTIVE";

export type ClientUserStatus = "ACTIVE" | "SUSPENDED" | "DISABLED";

export interface OrganizationListItem {
  id: string;
  name: string;
  code: string;
  industry: string | null;
  status: OrganizationStatus;
  siteCount: number;
  clientUserCount: number;
  createdAt: string;
}

export interface OrganizationDetail {
  id: string;
  name: string;
  code: string;
  industry: string | null;
  status: OrganizationStatus;
  createdAt: string;
}

export interface OrganizationOverview {
  siteCount: number;
  activeSiteCount: number;
  clientUserCount: number;
  technicianCount: number;
  cameraCount: number;
  openIncidentCount: number;
  openServiceRequestCount: number;
}

export interface OrganizationSiteRow {
  id: string;
  name: string;
  code: string;
  location: string | null;
  status: string;
  cameraCount: number;
  openIssueCount: number;
}

/**
 * Deliberately no email field — client_users has no email column, and the
 * corresponding auth.users row is only reachable via the service-role Auth
 * Admin API, which this module does not use for ordinary display (see the
 * "do not use service-role for ordinary Admin CRUD" constraint). Fetching
 * email would require a dedicated Auth Admin API workflow — reported as a
 * follow-up rather than invented here.
 */
export interface OrganizationClientUserRow {
  id: string;
  name: string;
  status: ClientUserStatus;
  createdAt: string;
}
