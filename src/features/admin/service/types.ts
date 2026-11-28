import type { ServiceRequestStatus } from "@/features/service/types";
import type { WorkOrderStatus } from "@/features/technician/types";

export interface AdminServiceRequestListItem {
  id: string;
  organizationId: string;
  organizationName: string;
  siteId: string;
  siteName: string;
  description: string;
  status: ServiceRequestStatus;
  statusLabel: string;
  /** Derived: the current work order's priority, or (if none yet) the linked incident's severity. Null if neither exists. */
  priorityLabel: string | null;
  requestedAt: string;
  updatedAt: string;
  technicianId: string | null;
  technicianName: string | null;
  scheduledStart: string | null;
  scheduledEnd: string | null;
  workOrderId: string | null;
  workOrderStatus: WorkOrderStatus | null;
}

export interface AdminIncidentContext {
  typeLabel: string;
  severityLabel: string;
  statusLabel: string;
  equipmentName: string | null;
}

export interface AdminServiceRequestDetail extends AdminServiceRequestListItem {
  incident: AdminIncidentContext | null;
}

export interface EligibleTechnician {
  id: string;
  name: string;
  employeeCode: string;
}

export interface TechnicianOption {
  id: string;
  name: string;
}

export interface ServiceDashboardSummary {
  needsScheduling: number;
  scheduledToday: number;
  upcoming: number;
  inProgress: number;
  completedToday: number;
  openRequests: number;
}
