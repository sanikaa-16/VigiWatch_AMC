import type { ServiceRequestStatus } from "./types";

/** Raw service_requests.status values must never reach the UI. */
export const SERVICE_REQUEST_STATUS_LABELS: Record<ServiceRequestStatus, string> = {
  REQUESTED: "Request received",
  SCHEDULED: "Technician scheduled",
  IN_PROGRESS: "Work in progress",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

/** Which section (Active vs Completed) a request belongs to. Cancelled requests are hidden by default. */
export function isActiveStatus(status: ServiceRequestStatus): boolean {
  return status === "REQUESTED" || status === "SCHEDULED" || status === "IN_PROGRESS";
}
