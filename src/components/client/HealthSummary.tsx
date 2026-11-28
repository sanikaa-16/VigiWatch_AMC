import { StatusBadge } from "@/components/ui/StatusBadge";
import type { HealthSummary as HealthSummaryData } from "@/features/monitoring/types";

export function HealthSummary({ summary }: { summary: HealthSummaryData }) {
  return (
    <section className="rounded-lg border border-zinc-200 bg-white px-6 py-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-zinc-500">CCTV infrastructure</p>
          <p className="mt-1 text-2xl font-semibold text-zinc-900">
            {summary.operationalCameras} of {summary.totalCameras} cameras operational
          </p>
        </div>
        <StatusBadge status={summary.overallStatus} />
      </div>
    </section>
  );
}
