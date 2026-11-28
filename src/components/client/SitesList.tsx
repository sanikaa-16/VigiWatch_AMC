import Link from "next/link";
import { StatusBadge } from "@/components/ui/StatusBadge";
import type { SiteSummaryView } from "@/features/sites/types";

export function SitesList({ sites }: { sites: SiteSummaryView[] }) {
  return (
    <ul className="divide-y divide-zinc-200 rounded-lg border border-zinc-200 bg-white">
      {sites.map((site) => (
        <li key={site.id}>
          <Link
            href={`/sites/${site.id}`}
            className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-zinc-50"
          >
            <div>
              <p className="text-sm font-medium text-zinc-900">{site.name}</p>
              {site.location && <p className="text-sm text-zinc-500">{site.location}</p>}
              <p className="mt-1 text-xs text-zinc-500">
                {site.totalCameras} camera{site.totalCameras === 1 ? "" : "s"}
                {" · "}
                {site.operationalCameras} operational
                {site.camerasNeedingAttention > 0
                  ? ` · ${site.camerasNeedingAttention} needing attention`
                  : ""}
              </p>
            </div>
            <StatusBadge status={site.status} />
          </Link>
        </li>
      ))}
    </ul>
  );
}
