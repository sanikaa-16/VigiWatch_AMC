import type { SiteStatus, TechnicianStatus } from "./types";

/** sites.status reuses the platform-wide site_status enum (ACTIVE/INACTIVE). */
export const SITE_STATUS_LABELS: Record<SiteStatus, string> = {
  ACTIVE: "Active",
  INACTIVE: "Inactive",
};

export const TECHNICIAN_STATUS_LABELS: Record<TechnicianStatus, string> = {
  ACTIVE: "Active",
  INACTIVE: "Inactive",
  SUSPENDED: "Suspended",
};

export type Tone = "green" | "amber" | "red" | "zinc";

export function siteStatusTone(status: SiteStatus): Tone {
  return status === "ACTIVE" ? "green" : "zinc";
}

export function technicianStatusTone(status: TechnicianStatus): Tone {
  if (status === "ACTIVE") return "green";
  if (status === "SUSPENDED") return "red";
  return "zinc";
}
