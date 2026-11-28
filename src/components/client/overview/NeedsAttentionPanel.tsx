import Link from "next/link";
import { formatRelativeTime } from "@/lib/utils/time";
import { AlertIcon, CheckCircleIcon, ChevronRightIcon } from "@/components/client/icons";
import type { OpenIncidentView } from "@/features/incidents/types";

/**
 * Overview-only presentation of the same OpenIncidentView data the shared
 * components/client/NeedsAttentionList already renders on /sites/[siteId]
 * and /technician/sites/[siteId] — those two pages are out of scope for
 * this redesign, so that component is left untouched and this is a new,
 * Overview-exclusive layout instead. incident.issueLabel/severityLabel are
 * already translated at the data layer (features/incidents/queries.ts) —
 * no raw CAMERA_OFFLINE-style enum ever reaches this component.
 *
 * Each card is a single Link to /issues/[incidentId] — the client's whole
 * "something's wrong -> understand it -> request service" path starts here,
 * rather than a separate inline action per card (see the issue detail page,
 * which now owns the Request Service flow).
 */
export function NeedsAttentionPanel({ incidents }: { incidents: OpenIncidentView[] }) {
  return (
    <section>
      <div className="flex items-baseline justify-between">
        <h2 className="flex items-center gap-2 text-[17px] font-semibold text-app-text-primary">
          <AlertIcon className="h-4.5 w-4.5 text-brand-primary" />
          Needs Attention
        </h2>
        {incidents.length > 0 && (
          <span className="text-sm font-medium text-app-text-muted">
            {incidents.length} issue{incidents.length === 1 ? "" : "s"}
          </span>
        )}
      </div>

      {incidents.length === 0 ? (
        <div className="mt-3 flex items-center gap-3 rounded-2xl border border-app-border bg-app-surface px-5 py-4">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-status-healthy-bg text-status-healthy">
            <CheckCircleIcon className="h-5 w-5" />
          </span>
          <div>
            <p className="text-[15px] font-semibold text-app-text-primary">Everything is operating normally</p>
            <p className="text-sm text-app-text-muted">No active CCTV issues across your sites.</p>
          </div>
        </div>
      ) : (
        <ul className="mt-3 space-y-2.5">
          {incidents.map((incident) => {
            const isCritical = incident.severity === "CRITICAL";
            return (
              <li key={incident.id}>
                <Link
                  href={`/issues/${incident.id}`}
                  className="group flex items-start justify-between gap-4 rounded-2xl border border-app-border bg-app-surface px-5 py-4 transition-all duration-150 hover:border-brand-primary/40 hover:shadow-[0_1px_3px_rgba(15,23,42,0.04)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                        isCritical ? "bg-status-critical-bg text-status-critical" : "bg-status-warning-bg text-status-warning"
                      }`}
                    >
                      <AlertIcon className="h-4.5 w-4.5" />
                    </span>
                    <div>
                      <p className="text-[15px] font-semibold text-app-text-primary">{incident.siteName}</p>
                      <p className="mt-0.5 text-sm text-app-text-secondary">{incident.issueLabel}</p>
                      <p className="mt-1 text-xs text-app-text-muted">
                        {incident.equipmentName} · Detected {formatRelativeTime(incident.detectedAt)}
                      </p>
                      <p
                        className={`mt-1.5 text-xs font-medium ${
                          incident.hasServiceRequest ? "text-app-text-muted" : isCritical ? "text-status-critical" : "text-status-warning"
                        }`}
                      >
                        {incident.hasServiceRequest ? "Service already requested" : "Service request not yet raised"}
                      </p>
                    </div>
                  </div>
                  <ChevronRightIcon className="mt-1 h-4 w-4 shrink-0 text-app-text-tertiary transition-colors group-hover:text-brand-primary" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
