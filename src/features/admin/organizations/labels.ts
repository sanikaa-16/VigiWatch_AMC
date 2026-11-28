import type { ClientUserStatus, OrganizationStatus } from "./types";

export const ORGANIZATION_STATUS_LABELS: Record<OrganizationStatus, string> = {
  ACTIVE: "Active",
  INACTIVE: "Inactive",
};

/** sites.status reuses the same site_status enum as organizations.status. */
export const SITE_STATUS_LABELS: Record<string, string> = {
  ACTIVE: "Active",
  INACTIVE: "Inactive",
};

export const CLIENT_USER_STATUS_LABELS: Record<ClientUserStatus, string> = {
  ACTIVE: "Active",
  SUSPENDED: "Suspended",
  DISABLED: "Disabled",
};

export type Tone = "green" | "amber" | "red" | "zinc";

export function organizationStatusTone(status: OrganizationStatus): Tone {
  return status === "ACTIVE" ? "green" : "zinc";
}

export function siteStatusTone(status: string): Tone {
  return status === "ACTIVE" ? "green" : "zinc";
}

export function clientUserStatusTone(status: ClientUserStatus): Tone {
  if (status === "ACTIVE") return "green";
  if (status === "SUSPENDED") return "amber";
  return "red";
}
