import Link from "next/link";
import { formatDate, formatRelativeTime, formatScheduledWindow } from "@/lib/utils/time";
import type { ServiceRequestView } from "@/features/service/types";

interface ServiceRequestListProps {
  requests: ServiceRequestView[];
  emptyMessage: string;
}

export function ServiceRequestList({ requests, emptyMessage }: ServiceRequestListProps) {
  if (requests.length === 0) {
    return <p className="text-sm text-zinc-500">{emptyMessage}</p>;
  }

  return (
    <ul className="divide-y divide-zinc-200 rounded-lg border border-zinc-200 bg-white">
      {requests.map((request) => (
        <li key={request.id}>
          <Link
            href={`/service/${request.id}`}
            className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-zinc-50"
          >
            <div>
              <p className="text-sm font-medium text-zinc-900">{request.siteName}</p>
              <p className="text-sm text-zinc-600">{request.description}</p>
              <p className="mt-1 text-xs text-zinc-500">
                Requested {formatDate(request.createdAt)}
                {request.technician && ` · Technician: ${request.technician.name}`}
                {" · Updated "}
                {formatRelativeTime(request.updatedAt)}
              </p>
              {request.scheduledStart && (
                <p className="mt-1 text-xs font-medium text-zinc-700">
                  Scheduled: {formatScheduledWindow(request.scheduledStart, request.scheduledEnd)}
                </p>
              )}
            </div>
            <span className="shrink-0 text-sm font-medium text-zinc-700">{request.statusLabel}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
