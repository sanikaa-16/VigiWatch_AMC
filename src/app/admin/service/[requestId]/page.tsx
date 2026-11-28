import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentAdmin } from "@/lib/auth/currentAdmin";
import { getEligibleTechnicians, getServiceRequestDetail } from "@/features/admin/service/queries";
import { serviceRequestStatusTone } from "@/features/admin/service/labels";
import { AdminAppShell } from "@/components/admin/AdminAppShell";
import { StatusTag } from "@/components/admin/StatusTag";
import { ScheduleServiceForm } from "@/components/admin/ScheduleServiceForm";
import { CancelServiceControl } from "@/components/admin/CancelServiceControl";
import { formatDate, formatRelativeTime, formatScheduledWindow } from "@/lib/utils/time";

export default async function AdminServiceRequestDetailPage(props: PageProps<"/admin/service/[requestId]">) {
  const admin = await getCurrentAdmin();
  if (admin.status === "unauthenticated" || admin.status === "not_admin") {
    redirect("/admin/login");
  }

  const { requestId } = await props.params;
  const request = await getServiceRequestDetail(requestId);
  if (!request) {
    notFound();
  }

  const canSchedule = request.status === "REQUESTED" || request.status === "SCHEDULED";
  const eligibleTechnicians = canSchedule ? await getEligibleTechnicians(request.siteId) : [];

  return (
    <AdminAppShell adminEmail={admin.email ?? "Admin"}>
      <div className="mx-auto max-w-3xl px-6 py-10">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm text-zinc-500">
              <Link href={`/admin/organisations/${request.organizationId}`} className="hover:underline">
                {request.organizationName}
              </Link>
              {" · "}
              <Link href={`/admin/sites/${request.siteId}`} className="hover:underline">
                {request.siteName}
              </Link>
            </p>
            <h1 className="mt-1 text-xl font-semibold text-zinc-900">{request.description}</h1>
          </div>
          <StatusTag label={request.statusLabel} tone={serviceRequestStatusTone(request.status)} />
        </div>

        <div className="mt-8 rounded-lg border border-zinc-200 bg-white px-6 py-6">
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-xs text-zinc-500">Priority</dt>
              <dd className="mt-1 text-sm font-medium text-zinc-900">{request.priorityLabel ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-xs text-zinc-500">Technician</dt>
              <dd className="mt-1 text-sm text-zinc-900">{request.technicianName ?? "Not yet assigned"}</dd>
            </div>
            <div>
              <dt className="text-xs text-zinc-500">Requested</dt>
              <dd className="mt-1 text-sm text-zinc-900">{formatDate(request.requestedAt)}</dd>
            </div>
            <div>
              <dt className="text-xs text-zinc-500">Last updated</dt>
              <dd className="mt-1 text-sm text-zinc-900">{formatRelativeTime(request.updatedAt)}</dd>
            </div>
            {request.scheduledStart && (
              <div className="sm:col-span-2">
                <dt className="text-xs text-zinc-500">Scheduled visit</dt>
                <dd className="mt-1 text-sm font-medium text-zinc-900">
                  {formatScheduledWindow(request.scheduledStart, request.scheduledEnd)}
                </dd>
              </div>
            )}
          </dl>

          {request.incident && (
            <div className="mt-6 border-t border-zinc-100 pt-4">
              <p className="text-xs text-zinc-500">Originating incident</p>
              <dl className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-zinc-500">Type</dt>
                  <dd className="mt-0.5 text-sm text-zinc-900">{request.incident.typeLabel}</dd>
                </div>
                <div>
                  <dt className="text-xs text-zinc-500">Severity</dt>
                  <dd className="mt-0.5 text-sm text-zinc-900">{request.incident.severityLabel}</dd>
                </div>
                <div>
                  <dt className="text-xs text-zinc-500">Camera / equipment</dt>
                  <dd className="mt-0.5 text-sm text-zinc-900">{request.incident.equipmentName ?? "—"}</dd>
                </div>
                <div>
                  <dt className="text-xs text-zinc-500">Incident status</dt>
                  <dd className="mt-0.5 text-sm text-zinc-900">{request.incident.statusLabel}</dd>
                </div>
              </dl>
            </div>
          )}
        </div>

        <div className="mt-10">
          <h2 className="text-sm font-semibold text-zinc-900">
            {request.status === "REQUESTED" ? "Schedule Service" : "Scheduling"}
          </h2>

          <div className="mt-3 rounded-lg border border-zinc-200 bg-white px-6 py-6">
            {request.status === "REQUESTED" && (
              <ScheduleServiceForm serviceRequestId={request.id} eligibleTechnicians={eligibleTechnicians} mode="schedule" />
            )}

            {request.status === "SCHEDULED" && (
              <div className="space-y-6">
                <p className="text-sm text-zinc-600">
                  Currently scheduled with <strong>{request.technicianName}</strong>
                  {request.scheduledStart && ` for ${formatScheduledWindow(request.scheduledStart, request.scheduledEnd)}`}.
                </p>
                <div className="border-t border-zinc-100 pt-4">
                  <p className="mb-3 text-xs font-medium uppercase tracking-wide text-zinc-500">Reschedule</p>
                  <ScheduleServiceForm
                    serviceRequestId={request.id}
                    eligibleTechnicians={eligibleTechnicians}
                    mode="reschedule"
                    initialTechnicianId={request.technicianId ?? undefined}
                  />
                </div>
              </div>
            )}

            {request.status === "IN_PROGRESS" && (
              <p className="text-sm text-zinc-600">
                Work is in progress with <strong>{request.technicianName}</strong>
                {request.scheduledStart && ` (scheduled ${formatScheduledWindow(request.scheduledStart, request.scheduledEnd)})`}.
                Rescheduling isn&apos;t available once work has started.
              </p>
            )}

            {request.status === "COMPLETED" && (
              <p className="text-sm text-zinc-600">
                Completed by <strong>{request.technicianName ?? "—"}</strong>
                {request.scheduledStart && ` — scheduled visit was ${formatScheduledWindow(request.scheduledStart, request.scheduledEnd)}`}.
              </p>
            )}

            {request.status === "CANCELLED" && <p className="text-sm text-zinc-600">This request was cancelled.</p>}
          </div>
        </div>

        {(request.status === "REQUESTED" || request.status === "SCHEDULED" || request.status === "IN_PROGRESS") && (
          <div className="mt-6">
            <CancelServiceControl serviceRequestId={request.id} />
          </div>
        )}
      </div>
    </AdminAppShell>
  );
}
