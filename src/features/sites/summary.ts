import { computeHealthSummary } from "@/features/monitoring/summary";
import type { CameraRow } from "@/features/monitoring/types";
import type { OpenIncidentView } from "@/features/incidents/types";
import type { SiteRow, SiteSummaryView } from "./types";

/**
 * Per-site summaries, each computed by running the exact same
 * computeHealthSummary used for the org-wide Overview against just that
 * site's cameras/incidents — one shared status definition, not a second one.
 */
export function computeSiteSummaries(
  sites: SiteRow[],
  cameras: CameraRow[],
  openIncidents: OpenIncidentView[]
): SiteSummaryView[] {
  return sites.map((site) => {
    const siteCameras = cameras.filter((camera) => camera.site_id === site.id);
    const siteIncidents = openIncidents.filter((incident) => incident.siteId === site.id);
    const health = computeHealthSummary(siteCameras, siteIncidents);
    const location = [site.city, site.state].filter(Boolean).join(", ") || null;

    return {
      id: site.id,
      name: site.name,
      location,
      totalCameras: health.totalCameras,
      operationalCameras: health.operationalCameras,
      camerasNeedingAttention: health.camerasNeedingAttention,
      status: health.overallStatus,
    };
  });
}
