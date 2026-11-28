import { notFound, redirect } from "next/navigation";
import { getCurrentTechnician } from "@/lib/auth/currentTechnician";
import { getJobById } from "@/features/technician/queries";
import { formatDate, formatRelativeTime, formatScheduledWindow } from "@/lib/utils/time";
import { TechnicianAppShell } from "@/components/technician/TechnicianAppShell";
import { JobActions } from "@/components/technician/JobActions";

export default async function TechnicianJobDetailPage(props: PageProps<"/technician/jobs/[workOrderId]">) {
  const technician = await getCurrentTechnician();

  if (technician.status === "unauthenticated" || technician.status === "not_technician") {
    redirect("/technician/login");
  }

  const { workOrderId } = await props.params;

  const job = await getJobById(workOrderId);

  // getJobById is RLS-scoped (work_orders_technician_read): a null result
  // here means either the job doesn't exist, or it's assigned to another
  // technician. Both cases must look identical — never confirm that a given
  // ID belongs to someone else's job.
  if (!job) {
    notFound();
  }

  return (
    <TechnicianAppShell technicianName={technician.name}>
      <div className="mx-auto max-w-3xl px-6 py-10">
        <div>
          <p className="text-sm text-zinc-500">{job.siteName}</p>
          <h1 className="mt-1 text-xl font-semibold text-zinc-900">
            {job.equipmentName ? `${job.equipmentName} — ${job.issueLabel}` : job.issueLabel}
          </h1>
        </div>

        <div className="mt-8 rounded-lg border border-zinc-200 bg-white px-6 py-6">
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-xs text-zinc-500">Status</dt>
              <dd className="mt-1 text-sm font-medium text-zinc-900">{job.statusLabel}</dd>
            </div>
            <div>
              <dt className="text-xs text-zinc-500">Priority</dt>
              <dd className="mt-1 text-sm font-medium text-zinc-900">{job.priorityLabel}</dd>
            </div>
            <div>
              <dt className="text-xs text-zinc-500">Assigned to</dt>
              <dd className="mt-1 text-sm text-zinc-900">{job.technicianName}</dd>
            </div>
            <div>
              <dt className="text-xs text-zinc-500">Requested</dt>
              <dd className="mt-1 text-sm text-zinc-900">{formatDate(job.createdAt)}</dd>
            </div>
            {job.scheduledStart && (
              <div>
                <dt className="text-xs text-zinc-500">Scheduled</dt>
                <dd className="mt-1 text-sm text-zinc-900">
                  {formatScheduledWindow(job.scheduledStart, job.scheduledEnd)}
                </dd>
              </div>
            )}
            {job.startedAt && (
              <div>
                <dt className="text-xs text-zinc-500">Started</dt>
                <dd className="mt-1 text-sm text-zinc-900">{formatRelativeTime(job.startedAt)}</dd>
              </div>
            )}
            {job.completedAt && (
              <div>
                <dt className="text-xs text-zinc-500">Completed</dt>
                <dd className="mt-1 text-sm text-zinc-900">{formatRelativeTime(job.completedAt)}</dd>
              </div>
            )}
          </dl>

          {job.camera && (
            <div className="mt-6 border-t border-zinc-100 pt-4">
              <p className="text-xs text-zinc-500">Camera</p>
              <p className="mt-1 text-sm font-medium text-zinc-900">{job.camera.name}</p>
              <p className="text-sm text-zinc-600">
                {job.camera.connectivityLabel} · {job.camera.recordingLabel}
              </p>
            </div>
          )}

          {job.serviceRequest && (
            <div className="mt-6 border-t border-zinc-100 pt-4">
              <p className="text-xs text-zinc-500">Customer request</p>
              <p className="mt-1 text-sm text-zinc-900">{job.serviceRequest.description}</p>
              <p className="text-sm text-zinc-500">{job.serviceRequest.statusLabel}</p>
            </div>
          )}

          <div className="mt-6 border-t border-zinc-100 pt-4">
            <p className="text-xs text-zinc-500">Instructions</p>
            <p className="mt-1 text-sm text-zinc-900">{job.instructions}</p>
          </div>

          {job.resolution && (
            <div className="mt-6 border-t border-zinc-100 pt-4">
              <p className="text-xs text-zinc-500">Resolution notes</p>
              <p className="mt-1 text-sm text-zinc-900">{job.resolution}</p>
            </div>
          )}
        </div>

        <div className="mt-6">
          <JobActions workOrderId={job.id} status={job.status} />
        </div>
      </div>
    </TechnicianAppShell>
  );
}
