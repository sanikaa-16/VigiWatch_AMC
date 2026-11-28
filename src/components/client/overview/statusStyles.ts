import type { OverallStatus } from "@/features/monitoring/types";
import type { ServiceRequestStatus } from "@/features/service/types";

/**
 * Overview-local status → colour mapping, using the new VigiWatch status
 * tokens (see src/app/globals.css). Deliberately separate from the shared
 * components/ui/StatusBadge — that component also renders on /sites and
 * technician site pages, which this visual-redesign task must not change,
 * so it stays byte-for-byte as it was rather than being restyled in place.
 */
export const STATUS_LABELS: Record<OverallStatus, string> = {
  HEALTHY: "Healthy",
  NEEDS_ATTENTION: "Needs attention",
  CRITICAL: "Critical",
};

export const STATUS_TEXT_CLASSES: Record<OverallStatus, string> = {
  HEALTHY: "text-status-healthy",
  NEEDS_ATTENTION: "text-status-warning",
  CRITICAL: "text-status-critical",
};

export const STATUS_DOT_CLASSES: Record<OverallStatus, string> = {
  HEALTHY: "bg-status-healthy",
  NEEDS_ATTENTION: "bg-status-warning",
  CRITICAL: "bg-status-critical",
};

export const STATUS_BG_CLASSES: Record<OverallStatus, string> = {
  HEALTHY: "bg-status-healthy-bg",
  NEEDS_ATTENTION: "bg-status-warning-bg",
  CRITICAL: "bg-status-critical-bg",
};

export const STATUS_CAPTIONS: Record<OverallStatus, string> = {
  HEALTHY: "All systems operational",
  NEEDS_ATTENTION: "Some cameras need attention",
  CRITICAL: "Immediate attention required",
};

/** The Overview page's dynamic headline — never a hardcoded "Your CCTV systems are healthy". */
export const STATUS_HEADLINES: Record<OverallStatus, string> = {
  HEALTHY: "Your CCTV systems are healthy",
  NEEDS_ATTENTION: "Some cameras need your attention",
  CRITICAL: "Your CCTV systems need immediate attention",
};

/** Tone for a service_requests.status badge — a separate domain from camera/site OverallStatus above. */
export const SERVICE_STATUS_CLASSES: Record<ServiceRequestStatus, { text: string; bg: string }> = {
  REQUESTED: { text: "text-status-warning", bg: "bg-status-warning-bg" },
  SCHEDULED: { text: "text-brand-primary", bg: "bg-brand-primary-light" },
  IN_PROGRESS: { text: "text-status-warning", bg: "bg-status-warning-bg" },
  COMPLETED: { text: "text-status-healthy", bg: "bg-status-healthy-bg" },
  CANCELLED: { text: "text-app-text-muted", bg: "bg-app-surface-secondary" },
};
