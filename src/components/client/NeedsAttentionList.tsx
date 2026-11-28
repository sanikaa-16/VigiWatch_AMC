import { formatRelativeTime } from "@/lib/utils/time";
import { ServiceRequestButton } from "./ServiceRequestButton";
import type { OpenIncidentView } from "@/features/incidents/types";

export function NeedsAttentionList({ incidents }: { incidents: OpenIncidentView[] }) {
  return (
    <section>
      <h2 className="text-sm font-semibold text-zinc-900">Needs attention</h2>

      {incidents.length === 0 ? (
        <p className="mt-3 text-sm text-zinc-500">Nothing needs attention right now.</p>
      ) : (
        <ul className="mt-3 divide-y divide-zinc-200 rounded-lg border border-zinc-200 bg-white">
          {incidents.map((incident) => (
            <li key={incident.id} className="flex items-center justify-between gap-4 px-5 py-4">
              <div>
                <p className="text-sm font-medium text-zinc-900">{incident.siteName}</p>
                <p className="text-sm text-zinc-600">{incident.equipmentName}</p>
                <p className="mt-1 text-sm text-zinc-900">{incident.issueLabel}</p>
                <p className="mt-1 text-xs text-zinc-500">
                  {incident.severityLabel} · Detected {formatRelativeTime(incident.detectedAt)}
                </p>
              </div>
              <ServiceRequestButton incidentId={incident.id} initiallyRequested={incident.hasServiceRequest} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
