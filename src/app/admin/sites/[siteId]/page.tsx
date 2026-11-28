import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentAdmin } from "@/lib/auth/currentAdmin";
import {
  getAssignableTechnicians,
  getSiteDetail,
  getSiteSummary,
  getSiteTechnicians,
} from "@/features/admin/sites/queries";
import { getOpenIncidents } from "@/features/incidents/queries";
import {
  SITE_STATUS_LABELS,
  TECHNICIAN_STATUS_LABELS,
  siteStatusTone,
  technicianStatusTone,
} from "@/features/admin/sites/labels";
import { INCIDENT_SEVERITY_LABELS } from "@/features/incidents/labels";
import { AdminAppShell } from "@/components/admin/AdminAppShell";
import { StatusTag } from "@/components/admin/StatusTag";
import { AssignTechnicianForm } from "@/components/admin/AssignTechnicianForm";
import { RemoveTechnicianControl } from "@/components/admin/RemoveTechnicianControl";
import { formatDate } from "@/lib/utils/time";

function SummaryStat({ label, value, emphasis }: { label: string; value: number; emphasis?: boolean }) {
  return (
    <div className="rounded-md border border-zinc-200 px-3 py-2.5">
      <p className="text-xs text-zinc-500">{label}</p>
      <p className={`mt-0.5 text-lg font-semibold ${emphasis ? "text-amber-700" : "text-zinc-900"}`}>{value}</p>
    </div>
  );
}

export default async function AdminSiteDetailPage(props: PageProps<"/admin/sites/[siteId]">) {
  const admin = await getCurrentAdmin();
  if (admin.status === "unauthenticated" || admin.status === "not_admin") {
    redirect("/admin/login");
  }

  const { siteId } = await props.params;
  const site = await getSiteDetail(siteId);
  if (!site) {
    notFound();
  }

  const [summary, technicians, assignableTechnicians, openIncidents] = await Promise.all([
    getSiteSummary(siteId),
    getSiteTechnicians(siteId),
    getAssignableTechnicians(siteId),
    getOpenIncidents(),
  ]);

  const siteIncidents = openIncidents.filter((incident) => incident.siteId === siteId);
  const addressLines = [site.addressLine1, site.addressLine2].filter(Boolean);
  const location = [site.city, site.state, site.postalCode].filter(Boolean).join(", ") || null;

  return (
    <AdminAppShell adminEmail={admin.email ?? "Admin"}>
      <div className="mx-auto max-w-4xl px-6 py-10">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-semibold text-zinc-900">{site.name}</h1>
              <StatusTag label={SITE_STATUS_LABELS[site.status]} tone={siteStatusTone(site.status)} />
            </div>
            <p className="mt-1 font-mono text-xs text-zinc-500">{site.code}</p>
          </div>
          <Link
            href={`/admin/sites/${site.id}/edit`}
            className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50"
          >
            Edit
          </Link>
        </div>

        <div className="mt-8">
          <h2 className="text-sm font-semibold text-zinc-900">Site information</h2>
          <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-3 rounded-lg border border-zinc-200 bg-white px-5 py-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-zinc-500">Organisation</dt>
              <dd className="mt-0.5 text-zinc-900">
                <Link href={`/admin/organisations/${site.organizationId}`} className="hover:underline">
                  {site.organizationName}
                </Link>
              </dd>
            </div>
            <div>
              <dt className="text-xs text-zinc-500">Status</dt>
              <dd className="mt-0.5 text-zinc-900">{SITE_STATUS_LABELS[site.status]}</dd>
            </div>
            <div>
              <dt className="text-xs text-zinc-500">Address</dt>
              <dd className="mt-0.5 text-zinc-900">
                {addressLines.length > 0 ? addressLines.join(", ") : "—"}
                {location && <span className="block">{location}</span>}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-zinc-500">Created</dt>
              <dd className="mt-0.5 text-zinc-900">{formatDate(site.createdAt)}</dd>
            </div>
          </dl>
        </div>

        <div className="mt-8">
          <h2 className="text-sm font-semibold text-zinc-900">Summary</h2>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <SummaryStat label="Cameras" value={summary.cameraCount} />
            <SummaryStat label="Operational" value={summary.operationalCameras} />
            <SummaryStat
              label="Need attention"
              value={summary.camerasNeedingAttention}
              emphasis={summary.camerasNeedingAttention > 0}
            />
            <SummaryStat
              label="Open incidents"
              value={summary.openIncidentCount}
              emphasis={summary.openIncidentCount > 0}
            />
            <SummaryStat label="Assigned technicians" value={summary.assignedTechnicianCount} />
            <SummaryStat label="Active AMC contracts" value={summary.activeContractCount} />
          </div>
        </div>

        <div className="mt-10">
          <h2 className="text-sm font-semibold text-zinc-900">Technicians</h2>
          <div className="mt-3 overflow-x-auto rounded-lg border border-zinc-200 bg-white">
            <table className="min-w-full divide-y divide-zinc-200 text-sm">
              <thead>
                <tr className="text-left text-xs font-medium uppercase tracking-wide text-zinc-500">
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Employee code</th>
                  <th className="px-4 py-3">Specialization</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {technicians.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-center text-sm text-zinc-500">
                      No technicians assigned yet.
                    </td>
                  </tr>
                ) : (
                  technicians.map((technician) => (
                    <tr key={technician.technicianId} className="hover:bg-zinc-50">
                      <td className="px-4 py-3 font-medium text-zinc-900">{technician.name}</td>
                      <td className="px-4 py-3 font-mono text-xs text-zinc-600">{technician.employeeCode}</td>
                      <td className="px-4 py-3 text-zinc-600">{technician.specialization ?? "—"}</td>
                      <td className="px-4 py-3">
                        <StatusTag
                          label={TECHNICIAN_STATUS_LABELS[technician.status]}
                          tone={technicianStatusTone(technician.status)}
                        />
                      </td>
                      <td className="px-4 py-3">
                        <RemoveTechnicianControl siteId={site.id} technicianId={technician.technicianId} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div className="mt-4">
            <AssignTechnicianForm siteId={site.id} assignableTechnicians={assignableTechnicians} />
          </div>
        </div>

        <div className="mt-10">
          <h2 className="text-sm font-semibold text-zinc-900">Cameras</h2>
          <p className="mt-1 text-xs text-zinc-500">Full camera management is coming in a future update.</p>
          <div className="mt-3 grid grid-cols-3 gap-3">
            <SummaryStat label="Total cameras" value={summary.cameraCount} />
            <SummaryStat label="Operational" value={summary.operationalCameras} />
            <SummaryStat
              label="Needs attention"
              value={summary.camerasNeedingAttention}
              emphasis={summary.camerasNeedingAttention > 0}
            />
          </div>
        </div>

        <div className="mt-10">
          <h2 className="text-sm font-semibold text-zinc-900">Open incidents</h2>
          <div className="mt-3 overflow-x-auto rounded-lg border border-zinc-200 bg-white">
            <table className="min-w-full divide-y divide-zinc-200 text-sm">
              <thead>
                <tr className="text-left text-xs font-medium uppercase tracking-wide text-zinc-500">
                  <th className="px-4 py-3">Issue</th>
                  <th className="px-4 py-3">Severity</th>
                  <th className="px-4 py-3">Camera</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {siteIncidents.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-center text-sm text-zinc-500">
                      No open incidents.
                    </td>
                  </tr>
                ) : (
                  siteIncidents.map((incident) => (
                    <tr key={incident.id} className="hover:bg-zinc-50">
                      <td className="px-4 py-3 font-medium text-zinc-900">{incident.issueLabel}</td>
                      <td className="px-4 py-3 text-zinc-600">
                        {INCIDENT_SEVERITY_LABELS[incident.severity] ?? incident.severityLabel}
                      </td>
                      <td className="px-4 py-3 text-zinc-600">{incident.equipmentName}</td>
                      <td className="px-4 py-3 text-zinc-600">{incident.statusLabel}</td>
                      <td className="px-4 py-3 text-zinc-600">{formatDate(incident.detectedAt)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminAppShell>
  );
}
