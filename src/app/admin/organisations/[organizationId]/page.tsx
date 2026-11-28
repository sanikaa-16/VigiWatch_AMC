import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentAdmin } from "@/lib/auth/currentAdmin";
import {
  getOrganizationById,
  getOrganizationClientUsers,
  getOrganizationOverview,
  getOrganizationSites,
} from "@/features/admin/organizations/queries";
import {
  CLIENT_USER_STATUS_LABELS,
  ORGANIZATION_STATUS_LABELS,
  SITE_STATUS_LABELS,
  clientUserStatusTone,
  organizationStatusTone,
  siteStatusTone,
} from "@/features/admin/organizations/labels";
import { AdminAppShell } from "@/components/admin/AdminAppShell";
import { StatusTag } from "@/components/admin/StatusTag";
import { ClientUserStatusControl } from "@/components/admin/ClientUserStatusControl";
import { formatDate } from "@/lib/utils/time";

function OverviewStat({ label, value, emphasis }: { label: string; value: number; emphasis?: boolean }) {
  return (
    <div className="rounded-md border border-zinc-200 px-3 py-2.5">
      <p className="text-xs text-zinc-500">{label}</p>
      <p className={`mt-0.5 text-lg font-semibold ${emphasis ? "text-amber-700" : "text-zinc-900"}`}>{value}</p>
    </div>
  );
}

export default async function AdminOrganisationDetailPage(
  props: PageProps<"/admin/organisations/[organizationId]">
) {
  const admin = await getCurrentAdmin();
  if (admin.status === "unauthenticated" || admin.status === "not_admin") {
    redirect("/admin/login");
  }

  const { organizationId } = await props.params;
  const organization = await getOrganizationById(organizationId);
  if (!organization) {
    notFound();
  }

  const [overview, sites, clientUsers] = await Promise.all([
    getOrganizationOverview(organizationId),
    getOrganizationSites(organizationId),
    getOrganizationClientUsers(organizationId),
  ]);

  return (
    <AdminAppShell adminEmail={admin.email ?? "Admin"}>
      <div className="mx-auto max-w-4xl px-6 py-10">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-semibold text-zinc-900">{organization.name}</h1>
              <StatusTag
                label={ORGANIZATION_STATUS_LABELS[organization.status]}
                tone={organizationStatusTone(organization.status)}
              />
            </div>
            <p className="mt-1 font-mono text-xs text-zinc-500">{organization.code}</p>
          </div>
          <Link
            href={`/admin/organisations/${organization.id}/edit`}
            className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50"
          >
            Edit
          </Link>
        </div>

        <div className="mt-8">
          <h2 className="text-sm font-semibold text-zinc-900">Organisation</h2>
          <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-3 rounded-lg border border-zinc-200 bg-white px-5 py-4 text-sm sm:grid-cols-4">
            <div>
              <dt className="text-xs text-zinc-500">Industry</dt>
              <dd className="mt-0.5 text-zinc-900">{organization.industry ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-xs text-zinc-500">Status</dt>
              <dd className="mt-0.5 text-zinc-900">{ORGANIZATION_STATUS_LABELS[organization.status]}</dd>
            </div>
            <div>
              <dt className="text-xs text-zinc-500">Created</dt>
              <dd className="mt-0.5 text-zinc-900">{formatDate(organization.createdAt)}</dd>
            </div>
          </dl>
        </div>

        <div className="mt-8">
          <h2 className="text-sm font-semibold text-zinc-900">Overview</h2>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <OverviewStat label="Sites" value={overview.siteCount} />
            <OverviewStat label="Active sites" value={overview.activeSiteCount} />
            <OverviewStat label="Client users" value={overview.clientUserCount} />
            <OverviewStat label="Technicians assigned" value={overview.technicianCount} />
            <OverviewStat label="Cameras" value={overview.cameraCount} />
            <OverviewStat
              label="Open incidents"
              value={overview.openIncidentCount}
              emphasis={overview.openIncidentCount > 0}
            />
            <OverviewStat
              label="Open service requests"
              value={overview.openServiceRequestCount}
              emphasis={overview.openServiceRequestCount > 0}
            />
          </div>
        </div>

        <div className="mt-10">
          <h2 className="text-sm font-semibold text-zinc-900">Sites</h2>
          <div className="mt-3 overflow-x-auto rounded-lg border border-zinc-200 bg-white">
            <table className="min-w-full divide-y divide-zinc-200 text-sm">
              <thead>
                <tr className="text-left text-xs font-medium uppercase tracking-wide text-zinc-500">
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Cameras</th>
                  <th className="px-4 py-3 text-right">Open issues</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {sites.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-6 text-center text-sm text-zinc-500">
                      No sites yet.
                    </td>
                  </tr>
                ) : (
                  sites.map((site) => (
                    <tr key={site.id} className="hover:bg-zinc-50">
                      <td className="px-4 py-3 font-medium text-zinc-900">
                        <Link href={`/admin/sites/${site.id}`} className="hover:underline">
                          {site.name}
                        </Link>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-zinc-600">{site.code}</td>
                      <td className="px-4 py-3 text-zinc-600">{site.location ?? "—"}</td>
                      <td className="px-4 py-3">
                        <StatusTag label={SITE_STATUS_LABELS[site.status] ?? site.status} tone={siteStatusTone(site.status)} />
                      </td>
                      <td className="px-4 py-3 text-right text-zinc-600">{site.cameraCount}</td>
                      <td className="px-4 py-3 text-right text-zinc-600">{site.openIssueCount}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="mt-10">
          <h2 className="text-sm font-semibold text-zinc-900">Client Users</h2>
          <div className="mt-3 overflow-x-auto rounded-lg border border-zinc-200 bg-white">
            <table className="min-w-full divide-y divide-zinc-200 text-sm">
              <thead>
                <tr className="text-left text-xs font-medium uppercase tracking-wide text-zinc-500">
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {clientUsers.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-6 text-center text-sm text-zinc-500">
                      No client users yet.
                    </td>
                  </tr>
                ) : (
                  clientUsers.map((user) => (
                    <tr key={user.id} className="hover:bg-zinc-50">
                      <td className="px-4 py-3 font-medium text-zinc-900">{user.name}</td>
                      <td className="px-4 py-3">
                        <StatusTag label={CLIENT_USER_STATUS_LABELS[user.status]} tone={clientUserStatusTone(user.status)} />
                      </td>
                      <td className="px-4 py-3 text-zinc-600">{formatDate(user.createdAt)}</td>
                      <td className="px-4 py-3">
                        <ClientUserStatusControl clientUserId={user.id} organizationId={organization.id} status={user.status} />
                      </td>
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
