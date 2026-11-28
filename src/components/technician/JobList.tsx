import Link from "next/link";
import { formatDate, formatRelativeTime, formatScheduledWindow } from "@/lib/utils/time";
import type { JobListView } from "@/features/technician/types";

interface JobListProps {
  jobs: JobListView[];
  emptyMessage: string;
}

export function JobList({ jobs, emptyMessage }: JobListProps) {
  if (jobs.length === 0) {
    return <p className="text-sm text-zinc-500">{emptyMessage}</p>;
  }

  return (
    <ul className="divide-y divide-zinc-200 rounded-lg border border-zinc-200 bg-white">
      {jobs.map((job) => (
        <li key={job.id}>
          <Link
            href={`/technician/jobs/${job.id}`}
            className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-zinc-50"
          >
            <div>
              <p className="text-sm font-medium text-zinc-900">{job.siteName}</p>
              <p className="text-sm text-zinc-600">
                {job.equipmentName ? `${job.equipmentName} · ` : ""}
                {job.issueLabel}
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                {job.priorityLabel} · Requested {formatDate(job.createdAt)} · Updated{" "}
                {formatRelativeTime(job.updatedAt)}
              </p>
              {job.scheduledStart && (
                <p className="mt-1 text-xs font-medium text-zinc-700">
                  Scheduled: {formatScheduledWindow(job.scheduledStart, job.scheduledEnd)}
                </p>
              )}
            </div>
            <span className="shrink-0 text-sm font-medium text-zinc-700">{job.statusLabel}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
