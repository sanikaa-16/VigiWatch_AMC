import type { OverallStatus } from "@/features/monitoring/types";

export interface SiteRow {
  id: string;
  name: string;
  city: string | null;
  state: string | null;
}

/**
 * Per-site rollup. Status reuses the exact same three-tier definition
 * (HEALTHY / NEEDS_ATTENTION / CRITICAL) computed for Overview — see
 * features/monitoring/summary.ts's computeHealthSummary — there is no
 * separate site-level status definition.
 */
export interface SiteSummaryView {
  id: string;
  name: string;
  location: string | null;
  totalCameras: number;
  operationalCameras: number;
  camerasNeedingAttention: number;
  status: OverallStatus;
}
