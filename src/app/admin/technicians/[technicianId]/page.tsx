import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentAdmin } from "@/lib/auth/currentAdmin";
import {
  getAssignableSites,
  getTechnicianActivity,
  getTechnicianAssignedSites,
  getTechnicianDetail,
  getTechnicianWorkload,
} from "@/features/admin/technicians/queries";
import {
  ASSIGNMENT_STATUS_LABELS,
  TECHNICIAN_STATUS_LABELS,
  assignmentStatusTone,
  technicianStatusTone,
} from "@/features/admin/technicians/labels";
import { SITE_STATUS_LABELS, siteStatusTone } from "@/features/admin/sites/labels";
import { AdminAppShell } from "@/components/admin/AdminAppShell";
import { StatusTag } from "@/components/admin/StatusTag";
import { AssignSiteForm } from "@/components/admin/AssignSiteForm";
import { RemoveTechnicianControl } from "@/components/admin/RemoveTechnicianControl";
import { formatDate, formatRelativeTime } from "@/lib/utils/time";

function WorkloadStat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-md border border-zinc-200 px-3 py-2.5">
      <p className="text-xs text-zinc-500">{label}</p>
      <p className="mt-0.5 text-lg font-semibold text-zinc-900">{value}</p>
    </div>
  );
}

export default async function AdminTechnicianDetailPage(props: PageProps<"/admin/technicians/[technicianId]">) {
  const admin = await getCurrentAdmin();
  if (admin.status === "unauthenticated" || admin.status === "not_admin") {
    redirect("/admin/login");
  }

  const { technicianId } = await props.params;
  const technician = await getTechnicianDetail(technicianId);
  if (!technician) {
    notFound();
  }

  const searchParams = await props.searchParams;
  const invitedRaw = searchParams.invited;
  const invitedEmail = typeof invitedRaw === "string" ? invitedRaw : Array.isArray(invitedRaw) ? invitedRaw[0] : undefined;

  const [organizationGroups, workload, activity, assignableSites] = await Promise.all([
    getTechnicianAssignedSites(technicianId),
    getTechnicianWorkload(technicianId),
    getTechnicianActivity(technicianId),
    getAssignableSites(technicianId),
  ]);

  const isAssignable = technician.status === "ACTIVE";

  return (
    <AdminAppShell adminEmail={admin.email ?? "Admin"}>
      <div className="mx-auto max-w-4xl px-6 py-10">
        {invitedEmail && (
          <div className="mb-6 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
            Technician created. An invitation to set up a password was sent to <strong>{invitedEmail}</strong>.
          </div>
        )}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-semibold text-zinc-900">{technician.name}</h1>
              <StatusTag
                label={TECHNICIAN_STATUS_LABELS[technician.status]}
                tone={technicianStatusTone(technician.status)}
              />
            </div>
            <p className="mt-1 font-mono text-xs text-zinc-500">{technician.employeeCode}</p>
          </div>
          <Link
            href={`/admin/technicians/${technician.id}/edit`}
            className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50"
          >
            Edit
          </Link>
        </div>

        <div className="mt-8">
          <h2 className="text-sm font-semibold text-zinc-900">Technician information</h2>
          <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-3 rounded-lg border border-zinc-200 bg-white px-5 py-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-zinc-500">Specialization</dt>
              <dd className="mt-0.5 text-zinc-900">{technician.specialization ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-xs text-zinc-500">Status</dt>
              <dd className="mt-0.5 text-zinc-900">{TECHNICIAN_STATUS_LABELS[technician.status]}</dd>
            </div>
            <div>
              <dt className="text-xs text-zinc-500">Created</dt>
              <dd className="mt-0.5 text-zinc-900">{formatDate(technician.createdAt)}</dd>
            </div>
          </dl>
        </div>

        <div className="mt-8">
          <h2 className="text-sm font-semibold text-zinc-900">Current workload</h2>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <WorkloadStat label="Active work orders" value={workload.activeWorkOrders} />
            <WorkloadStat label="Assigned jobs" value={workload.assignedJobs} />
            <WorkloadStat label="In progress" value={workload.inProgressJobs} />
            <WorkloadStat label="Upcoming scheduled" value={workload.upcomingScheduledVisits} />
          </div>
        </div>

        <div className="mt-10">
          <h2 className="text-sm font-semibold text-zinc-900">Assigned sites</h2>

          {organizationGroups.length === 0 ? (
            <p className="mt-3 text-sm text-zinc-500">No site assignments yet.</p>
          ) : (
            <div className="mt-3 space-y-5">
              {organizationGroups.map((group) => (
                <div key={group.organizationId} className="overflow-hidden rounded-lg border border-zinc-200 bg-white">
                  <div className="border-b border-zinc-200 bg-zinc-50 px-4 py-2 text-sm font-medium text-zinc-900">
                    {group.organizationName}
                  </div>
                  <table className="min-w-full divide-y divide-zinc-100 text-sm">
                    <tbody className="divide-y divide-zinc-100">
                      {group.sites.map((site) => (
                        <tr key={site.siteId}>
                          <td className="px-4 py-3 font-medium text-zinc-900">
                            {site.siteName}
                            <span className="ml-2 font-mono text-xs font-normal text-zinc-500">{site.siteCode}</span>
                          </td>
                          <td className="px-4 py-3">
                            <StatusTag
                              label={SITE_STATUS_LABELS[site.siteStatus as "ACTIVE" | "INACTIVE"] ?? site.siteStatus}
                              tone={siteStatusTone(site.siteStatus as "ACTIVE" | "INACTIVE")}
                            />
                          </td>
                          <td className="px-4 py-3">
                            <StatusTag
                              label={ASSIGNMENT_STATUS_LABELS[site.assignmentStatus] ?? site.assignmentStatus}
                              tone={assignmentStatusTone(site.assignmentStatus)}
                            />
                          </td>
                          <td className="px-4 py-3 text-right">
                            {site.assignmentStatus === "ACTIVE" && (
                              <RemoveTechnicianControl siteId={site.siteId} technicianId={technician.id} />
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ))}
            </div>
          )}

          <div className="mt-4">
            {isAssignable ? (
              <AssignSiteForm technicianId={technician.id} assignableSites={assignableSites} />
            ) : (
              <p className="text-sm text-zinc-500">
                Only active technicians can receive new site assignments. Reactivate this technician first.
              </p>
            )}
          </div>
        </div>

        <div className="mt-10">
          <h2 className="text-sm font-semibold text-zinc-900">Recent activity</h2>
          <div className="mt-3">
            {activity.length === 0 ? (
              <p className="text-sm text-zinc-500">No recent activity.</p>
            ) : (
              <ul className="divide-y divide-zinc-200 rounded-lg border border-zinc-200 bg-white">
                {activity.map((item) => (
                  <li key={item.id} className="px-5 py-4">
                    <p className="text-sm font-medium text-zinc-900">{item.label}</p>
                    <p className="text-sm text-zinc-600">
                      {item.siteName}
                      {item.equipmentName ? ` · ${item.equipmentName}` : ""}
                      {item.detail ? ` · ${item.detail}` : ""}
                    </p>
                    <p className="mt-1 text-xs text-zinc-500">{formatRelativeTime(item.occurredAt)}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </AdminAppShell>
  );
}
