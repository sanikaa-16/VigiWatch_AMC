export type TechnicianStatus = "ACTIVE" | "INACTIVE" | "SUSPENDED";

export type TechnicianAssignmentStatus = "ACTIVE" | "INACTIVE";

export interface TechnicianListItem {
  id: string;
  name: string;
  employeeCode: string;
  specialization: string | null;
  status: TechnicianStatus;
  assignedSiteCount: number;
  activeWorkOrderCount: number;
  completedWorkOrderCount: number;
  createdAt: string;
}

/** Deliberately no auth_user_id — never returned by any query in this feature, not just unrendered. */
export interface TechnicianDetail {
  id: string;
  name: string;
  employeeCode: string;
  specialization: string | null;
  status: TechnicianStatus;
  createdAt: string;
}

export interface TechnicianAssignedSiteRow {
  siteId: string;
  siteName: string;
  siteCode: string;
  siteStatus: string;
  assignmentStatus: TechnicianAssignmentStatus;
}

/** One organisation's worth of assigned sites — the grouping that lets the UI show the org name once, not per row. */
export interface TechnicianOrganizationGroup {
  organizationId: string;
  organizationName: string;
  sites: TechnicianAssignedSiteRow[];
}

export interface TechnicianWorkload {
  activeWorkOrders: number;
  assignedJobs: number;
  inProgressJobs: number;
  upcomingScheduledVisits: number;
  completedWorkOrders: number;
}

export interface AssignableSite {
  id: string;
  name: string;
  code: string;
  organizationName: string;
}
