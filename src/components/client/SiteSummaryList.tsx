import Link from "next/link";
import { BuildingIcon, ChevronRightIcon, LocationIcon } from "./icons";
import { STATUS_BG_CLASSES, STATUS_DOT_CLASSES, STATUS_LABELS, STATUS_TEXT_CLASSES } from "./overview/statusStyles";
import type { SiteSummaryView } from "@/features/sites/types";

/** Only used by the Overview page — safe to redesign as a card grid without affecting /sites (a separate component, SitesList, renders that page). */
export function SiteSummaryList({ sites }: { sites: SiteSummaryView[] }) {
  return (
    <section>
      <div className="flex items-baseline justify-between">
        <h2 className="flex items-center gap-2 text-[17px] font-semibold text-app-text-primary">
          <BuildingIcon className="h-4.5 w-4.5 text-brand-primary" />
          Sites
        </h2>
        <Link href="/sites" className="text-sm font-medium text-brand-primary hover:text-brand-primary-hover">
          View all sites →
        </Link>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {sites.map((site) => (
          <Link
            key={site.id}
            href={`/sites/${site.id}`}
            className="group flex flex-col rounded-2xl border border-app-border bg-app-surface px-5 py-5 transition-all duration-150 hover:border-brand-primary/40 hover:shadow-[0_1px_3px_rgba(15,23,42,0.04)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
          >
            <p className="text-[15px] font-semibold text-app-text-primary">{site.name}</p>
            {site.location && (
              <p className="mt-1 flex items-center gap-1.5 text-sm text-app-text-muted">
                <LocationIcon className="h-3.5 w-3.5 shrink-0" />
                {site.location}
              </p>
            )}

            <p className="mt-4 text-sm text-app-text-secondary">
              <span className="font-semibold text-app-text-primary">{site.operationalCameras}</span> /{" "}
              {site.totalCameras}
              <br />
              cameras operational
            </p>

            <div className="mt-4 flex items-center justify-between border-t border-app-border-subtle pt-3">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_BG_CLASSES[site.status]} ${STATUS_TEXT_CLASSES[site.status]}`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT_CLASSES[site.status]}`} aria-hidden="true" />
                {STATUS_LABELS[site.status]}
              </span>
              <ChevronRightIcon className="h-4 w-4 text-app-text-tertiary transition-colors group-hover:text-brand-primary" />
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
