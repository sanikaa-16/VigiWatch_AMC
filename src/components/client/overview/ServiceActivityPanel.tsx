import Link from "next/link";
import { formatDate } from "@/lib/utils/time";
import { WrenchIcon } from "@/components/client/icons";
import { SERVICE_STATUS_CLASSES } from "./statusStyles";
import type { ServiceRequestView } from "@/features/service/types";

/**
 * Overview-only "recent activity" panel. Reuses ServiceRequestView data
 * already returned by getServiceRequests() (features/service/queries.ts,
 * unmodified, RLS-scoped) — no new query. The full list still lives at
 * /service, which this task does not touch.
 */
export function ServiceActivityPanel({ requests }: { requests: ServiceRequestView[] }) {
  return (
    <section>
      <div className="flex items-baseline justify-between">
        <h2 className="flex items-center gap-2 text-[17px] font-semibold text-app-text-primary">
          <WrenchIcon className="h-4.5 w-4.5 text-brand-primary" />
          Recent Service Activity
        </h2>
        {requests.length > 0 && (
          <Link href="/service" className="text-sm font-medium text-brand-primary hover:text-brand-primary-hover">
            View all service requests →
          </Link>
        )}
      </div>

      {requests.length === 0 ? (
        <div className="mt-3 flex items-center gap-3 rounded-2xl border border-app-border bg-app-surface px-5 py-4">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-app-surface-secondary text-app-text-muted">
            <WrenchIcon className="h-4.5 w-4.5" />
          </span>
          <p className="text-sm text-app-text-muted">No service activity yet.</p>
        </div>
      ) : (
        <div className="mt-3 overflow-x-auto rounded-2xl border border-app-border bg-app-surface">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-app-border-subtle text-xs font-medium text-app-text-muted">
                <th className="px-5 py-3 font-medium">Site</th>
                <th className="px-5 py-3 font-medium">Issue</th>
                <th className="px-5 py-3 font-medium">Technician</th>
                <th className="px-5 py-3 font-medium">Date</th>
                <th className="px-5 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-app-border-subtle">
              {requests.map((request) => {
                const tone = SERVICE_STATUS_CLASSES[request.status];
                return (
                  <tr key={request.id} className="transition-colors hover:bg-app-surface-secondary/50">
                    <td className="px-5 py-3.5 font-semibold text-app-text-primary">
                      <Link href={`/service/${request.id}`} className="hover:text-brand-primary">
                        {request.siteName}
                      </Link>
                    </td>
                    <td className="max-w-xs px-5 py-3.5 text-app-text-secondary">{request.description}</td>
                    <td className="px-5 py-3.5 text-app-text-secondary">{request.technician?.name ?? "—"}</td>
                    <td className="px-5 py-3.5 whitespace-nowrap text-app-text-secondary">
                      {formatDate(request.scheduledStart ?? request.createdAt)}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${tone.bg} ${tone.text}`}>
                        {request.statusLabel}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
