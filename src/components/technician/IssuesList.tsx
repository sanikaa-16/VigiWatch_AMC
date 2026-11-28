import { formatRelativeTime } from "@/lib/utils/time";
import type { OpenIncidentView } from "@/features/incidents/types";

/** Read-only issue list for technician pages — no client-facing "Get this fixed" action here. */
export function IssuesList({ incidents }: { incidents: OpenIncidentView[] }) {
  if (incidents.length === 0) {
    return <p className="text-sm text-zinc-500">No open issues.</p>;
  }

  return (
    <ul className="divide-y divide-zinc-200 rounded-lg border border-zinc-200 bg-white">
      {incidents.map((incident) => (
        <li key={incident.id} className="px-5 py-4">
          <p className="text-sm font-medium text-zinc-900">{incident.equipmentName}</p>
          <p className="text-sm text-zinc-600">{incident.issueLabel}</p>
          <p className="mt-1 text-xs text-zinc-500">
            {incident.severityLabel} · Detected {formatRelativeTime(incident.detectedAt)}
          </p>
        </li>
      ))}
    </ul>
  );
}
