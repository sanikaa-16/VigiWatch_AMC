import type { WorkOrderPriority, WorkOrderStatus } from "./types";

/** Raw work_orders.status values must never reach the UI. */
export const WORK_ORDER_STATUS_LABELS: Record<WorkOrderStatus, string> = {
  ASSIGNED: "Assigned",
  SCHEDULED: "Scheduled",
  IN_PROGRESS: "In progress",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

export const WORK_ORDER_PRIORITY_LABELS: Record<WorkOrderPriority, string> = {
  CRITICAL: "Critical",
  HIGH: "High priority",
  MEDIUM: "Medium priority",
  LOW: "Low priority",
};

/** Which section (Active vs Completed) a job belongs to. Cancelled jobs are hidden by default. */
export function isActiveJobStatus(status: WorkOrderStatus): boolean {
  return status === "ASSIGNED" || status === "SCHEDULED" || status === "IN_PROGRESS";
}

/**
 * Human labels for the incident_events this workflow writes/reads (see
 * features/technician/actions.ts and features/admin/service/actions.ts —
 * both write into the same table/label map, never a second activity system).
 */
export const ACTIVITY_EVENT_LABELS: Record<string, string> = {
  CREATED: "Issue detected",
  OBSERVED_AGAIN: "Issue still ongoing",
  WORK_STARTED: "Work started",
  RESOLVED: "Issue resolved",
  WORK_SCHEDULED: "Service scheduled",
  SERVICE_RESCHEDULED: "Service rescheduled",
  SERVICE_CANCELLED: "Service cancelled",
};
