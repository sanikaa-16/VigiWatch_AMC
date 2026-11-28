export type WorkOrderStatus = "ASSIGNED" | "SCHEDULED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
export type WorkOrderPriority = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";

export interface JobListView {
  id: string;
  siteName: string;
  equipmentName: string | null;
  issueLabel: string;
  priorityLabel: string;
  status: WorkOrderStatus;
  statusLabel: string;
  createdAt: string;
  updatedAt: string;
  /** From this work order's current service_visit, if Admin has scheduled one. */
  scheduledStart: string | null;
  scheduledEnd: string | null;
}

export interface JobCameraInfo {
  name: string;
  connectivityLabel: string;
  recordingLabel: string;
}

export interface JobServiceRequestInfo {
  description: string;
  statusLabel: string;
}

export interface JobDetailView extends JobListView {
  siteId: string;
  instructions: string;
  startedAt: string | null;
  completedAt: string | null;
  resolution: string | null;
  technicianName: string;
  camera: JobCameraInfo | null;
  serviceRequest: JobServiceRequestInfo | null;
}

export interface ActivityItemView {
  id: string;
  label: string;
  siteName: string;
  equipmentName: string | null;
  detail: string | null;
  occurredAt: string;
}
