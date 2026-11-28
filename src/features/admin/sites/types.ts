export type SiteStatus = "ACTIVE" | "INACTIVE";

export type TechnicianStatus = "ACTIVE" | "INACTIVE" | "SUSPENDED";

export interface SiteListItem {
  id: string;
  name: string;
  code: string;
  organizationId: string;
  organizationName: string;
  location: string | null;
  status: SiteStatus;
  cameraCount: number;
  openIncidentCount: number;
  technicianCount: number;
  createdAt: string;
}

export interface SiteDetail {
  id: string;
  name: string;
  code: string;
  organizationId: string;
  organizationName: string;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  country: string;
  timezone: string;
  status: SiteStatus;
  createdAt: string;
}

export interface SiteSummary {
  cameraCount: number;
  operationalCameras: number;
  camerasNeedingAttention: number;
  openIncidentCount: number;
  assignedTechnicianCount: number;
  activeContractCount: number;
}

/**
 * Deliberately no auth_user_id/phone — an admin viewing site assignments has
 * no need for a technician's contact/auth details here, only enough to
 * identify and manage the assignment.
 */
export interface SiteTechnicianRow {
  technicianId: string;
  name: string;
  employeeCode: string;
  specialization: string | null;
  status: TechnicianStatus;
}

export interface AssignableTechnician {
  id: string;
  name: string;
  employeeCode: string;
  specialization: string | null;
}

export interface OrganizationOption {
  id: string;
  name: string;
  status: string;
}
