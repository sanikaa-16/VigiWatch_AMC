import type { ServiceRequestStatus } from "@/features/service/types";

/** Friendlier option text for the admin status filter — the underlying value/badge still uses SERVICE_REQUEST_STATUS_LABELS. */
export const ADMIN_STATUS_FILTER_LABELS: Record<ServiceRequestStatus, string> = {
  REQUESTED: "Needs scheduling",
  SCHEDULED: "Scheduled",
  IN_PROGRESS: "In progress",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

export type Tone = "green" | "amber" | "red" | "zinc";

export function serviceRequestStatusTone(status: ServiceRequestStatus): Tone {
  switch (status) {
    case "REQUESTED":
      return "amber";
    case "IN_PROGRESS":
      return "amber";
    case "COMPLETED":
      return "green";
    case "CANCELLED":
      return "zinc";
    case "SCHEDULED":
    default:
      return "zinc";
  }
}
