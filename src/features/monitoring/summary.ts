import type { OpenIncidentView } from "@/features/incidents/types";
import type { CameraRow, HealthSummary, OverallStatus } from "./types";

/**
 * Share of cameras affected at/above which a site or organisation is
 * considered "Critical" rather than just "Needs attention" (documented, not
 * arbitrary). This function runs at two different scales — the whole
 * organisation (dozens of cameras) and a single site (as few as 3-6 cameras)
 * — so the threshold has to mean "a serious, widespread problem" at both:
 * 50% keeps one isolated issue at a small site from reading as "Critical",
 * while still catching genuinely majority-down situations at any scale.
 */
const CRITICAL_AFFECTED_SHARE = 0.5;

/**
 * Derives the health summary purely from currently open incidents — a
 * camera counts as needing attention exactly when it has an open incident,
 * so this always agrees with what "Needs attention" displays. No independent
 * judgement is made from raw camera fields.
 *
 * Overall status:
 *   - "CRITICAL": any open incident has severity CRITICAL, OR at least
 *     CRITICAL_AFFECTED_SHARE (50%) of cameras are currently affected.
 *   - "NEEDS_ATTENTION": at least one open incident exists, but the above
 *     isn't met.
 *   - "HEALTHY": no open incidents.
 *
 * Reused as-is at both the organisation level (Overview) and the single-site
 * level (Sites / Site detail) — there is only one definition of these
 * three states in the codebase.
 */
export function computeHealthSummary(
  cameras: CameraRow[],
  openIncidents: OpenIncidentView[]
): HealthSummary {
  const affectedCameraIds = new Set(
    openIncidents.map((incident) => incident.cameraId).filter((id): id is string => id !== null)
  );

  const totalCameras = cameras.length;
  const camerasNeedingAttention = affectedCameraIds.size;
  const operationalCameras = totalCameras - camerasNeedingAttention;

  const hasCriticalIncident = openIncidents.some((incident) => incident.severity === "CRITICAL");
  const affectedShare = totalCameras > 0 ? camerasNeedingAttention / totalCameras : 0;

  let overallStatus: OverallStatus;
  if (hasCriticalIncident || affectedShare >= CRITICAL_AFFECTED_SHARE) {
    overallStatus = "CRITICAL";
  } else if (openIncidents.length > 0) {
    overallStatus = "NEEDS_ATTENTION";
  } else {
    overallStatus = "HEALTHY";
  }

  return { totalCameras, operationalCameras, camerasNeedingAttention, overallStatus };
}
