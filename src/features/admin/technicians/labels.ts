import type { TechnicianStatus } from "./types";

export const TECHNICIAN_STATUS_LABELS: Record<TechnicianStatus, string> = {
  ACTIVE: "Active",
  INACTIVE: "Inactive",
  SUSPENDED: "Suspended",
};

/** technician_sites.status reuses the platform-wide site_status enum (ACTIVE/INACTIVE). */
export const ASSIGNMENT_STATUS_LABELS: Record<string, string> = {
  ACTIVE: "Active",
  INACTIVE: "Removed",
};

export type Tone = "green" | "amber" | "red" | "zinc";

export function technicianStatusTone(status: TechnicianStatus): Tone {
  if (status === "ACTIVE") return "green";
  if (status === "SUSPENDED") return "red";
  return "zinc";
}

export function assignmentStatusTone(status: string): Tone {
  return status === "ACTIVE" ? "green" : "zinc";
}
