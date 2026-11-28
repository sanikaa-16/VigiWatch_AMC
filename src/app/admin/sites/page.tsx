import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentAdmin } from "@/lib/auth/currentAdmin";
import { getOrganizationOptions, getSites } from "@/features/admin/sites/queries";
import { SITE_STATUS_LABELS, siteStatusTone } from "@/features/admin/sites/labels";
import type { SiteStatus } from "@/features/admin/sites/types";
import { AdminAppShell } from "@/components/admin/AdminAppShell";
import { StatusTag } from "@/components/admin/StatusTag";
import { formatDate } from "@/lib/utils/time";

const STATUS_FILTER_OPTIONS: SiteStatus[] = ["ACTIVE", "INACTIVE"];

function parseStatus(value: string | string[] | undefined): SiteStatus | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw === "ACTIVE" || raw === "INACTIVE" ? raw : undefined;
}

function parseString(value: string | string[] | undefined): string {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw ?? "";
}

export default async function AdminSitesPage(props: PageProps<"/admin/sites">) {
  const admin = await getCurrentAdmin();
  if (admin.status === "unauthenticated" || admin.status === "not_admin") {
    redirect("/admin/login");
  }

  const searchParams = await props.searchParams;
  const search = parseString(searchParams.q);
  const organizationId = parseString(searchParams.organizationId) || undefined;
  const status = parseStatus(searchParams.status);

  const [sites, organizationOptions] = await Promise.all([
    getSites({ search, organizationId, status }),
    getOrganizationOptions(),
  ]);

  const hasFilters = Boolean(search) || Boolean(organizationId) || Boolean(status);

  return (
    <AdminAppShell adminEmail={admin.email ?? "Admin"}>
      <div className="mx-auto max-w-6xl px-6 py-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold text-zinc-900">Sites</h1>
            <p className="mt-1 text-sm text-zinc-500">All sites across every organisation.</p>
          </div>
          <Link
            href="/admin/sites/new"
            className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800"
          >
            Create Site
          </Link>
        </div>

        <form method="GET" className="mt-6 flex flex-wrap items-end gap-3">
          <div>
            <label htmlFor="q" className="block text-xs font-medium text-zinc-500">
              Search
            </label>
            <input
              id="q"
              name="q"
              type="text"
              defaultValue={search}
              placeholder="Name, code or organisation"
              className="mt-1 w-56 rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 shadow-sm focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500"
            />
          </div>
          <div>
            <label htmlFor="organizationId" className="block text-xs font-medium text-zinc-500">
              Organisation
            </label>
            <select
              id="organizationId"
              name="organizationId"
              defaultValue={organizationId ?? ""}
              className="mt-1 w-52 rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 shadow-sm focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500"
            >
              <option value="">All organisations</option>
              {organizationOptions.map((org) => (
                <option key={org.id} value={org.id}>
                  {org.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="status" className="block text-xs font-medium text-zinc-500">
              Status
            </label>
            <select
              id="status"
              name="status"
              defaultValue={status ?? ""}
              className="mt-1 w-40 rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 shadow-sm focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500"
            >
              <option value="">All statuses</option>
              {STATUS_FILTER_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {SITE_STATUS_LABELS[option]}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50"
          >
            Apply
          </button>
          {hasFilters && (
            <Link href="/admin/sites" className="text-sm text-zinc-500 underline-offset-2 hover:underline">
              Clear filters
            </Link>
          )}
        </form>

        <div className="mt-6 overflow-x-auto rounded-lg border border-zinc-200 bg-white">
          <table className="min-w-full divide-y divide-zinc-200 text-sm">
            <thead>
              <tr className="text-left text-xs font-medium uppercase tracking-wide text-zinc-500">
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Organisation</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Cameras</th>
                <th className="px-4 py-3 text-right">Open incidents</th>
                <th className="px-4 py-3 text-right">Technicians</th>
                <th className="px-4 py-3">Created</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {sites.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-8 text-center text-sm text-zinc-500">
                    No sites match these filters.
                  </td>
                </tr>
              ) : (
                sites.map((site) => (
                  <tr key={site.id} className="hover:bg-zinc-50">
                    <td className="px-4 py-3 font-medium text-zinc-900">{site.name}</td>
                    <td className="px-4 py-3 font-mono text-xs text-zinc-600">{site.code}</td>
                    <td className="px-4 py-3 text-zinc-600">{site.organizationName}</td>
                    <td className="px-4 py-3 text-zinc-600">{site.location ?? "—"}</td>
                    <td className="px-4 py-3">
                      <StatusTag label={SITE_STATUS_LABELS[site.status]} tone={siteStatusTone(site.status)} />
                    </td>
                    <td className="px-4 py-3 text-right text-zinc-600">{site.cameraCount}</td>
                    <td className="px-4 py-3 text-right text-zinc-600">{site.openIncidentCount}</td>
                    <td className="px-4 py-3 text-right text-zinc-600">{site.technicianCount}</td>
                    <td className="px-4 py-3 text-zinc-600">{formatDate(site.createdAt)}</td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/admin/sites/${site.id}`}
                        className="text-sm font-medium text-zinc-700 hover:text-zinc-900"
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminAppShell>
  );
}
