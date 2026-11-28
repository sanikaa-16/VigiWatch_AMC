import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentAdmin } from "@/lib/auth/currentAdmin";
import { getOrganizations } from "@/features/admin/organizations/queries";
import { ORGANIZATION_STATUS_LABELS, organizationStatusTone } from "@/features/admin/organizations/labels";
import type { OrganizationStatus } from "@/features/admin/organizations/types";
import { AdminAppShell } from "@/components/admin/AdminAppShell";
import { StatusTag } from "@/components/admin/StatusTag";
import { formatDate } from "@/lib/utils/time";

const STATUS_FILTER_OPTIONS: OrganizationStatus[] = ["ACTIVE", "INACTIVE"];

function parseStatus(value: string | string[] | undefined): OrganizationStatus | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw === "ACTIVE" || raw === "INACTIVE" ? raw : undefined;
}

function parseSearch(value: string | string[] | undefined): string {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw ?? "";
}

export default async function AdminOrganisationsPage(props: PageProps<"/admin/organisations">) {
  const admin = await getCurrentAdmin();
  if (admin.status === "unauthenticated" || admin.status === "not_admin") {
    redirect("/admin/login");
  }

  const searchParams = await props.searchParams;
  const search = parseSearch(searchParams.q);
  const status = parseStatus(searchParams.status);

  const organizations = await getOrganizations({ search, status });
  const hasFilters = Boolean(search) || Boolean(status);

  return (
    <AdminAppShell adminEmail={admin.email ?? "Admin"}>
      <div className="mx-auto max-w-5xl px-6 py-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold text-zinc-900">Organisations</h1>
            <p className="mt-1 text-sm text-zinc-500">Customer organisations using VigiWatch.</p>
          </div>
          <Link
            href="/admin/organisations/new"
            className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800"
          >
            Create Organisation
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
              placeholder="Name or code"
              className="mt-1 w-56 rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 shadow-sm focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500"
            />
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
                  {ORGANIZATION_STATUS_LABELS[option]}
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
            <Link href="/admin/organisations" className="text-sm text-zinc-500 underline-offset-2 hover:underline">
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
                <th className="px-4 py-3">Industry</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Sites</th>
                <th className="px-4 py-3 text-right">Client users</th>
                <th className="px-4 py-3">Created</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {organizations.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-sm text-zinc-500">
                    No organisations match these filters.
                  </td>
                </tr>
              ) : (
                organizations.map((org) => (
                  <tr key={org.id} className="hover:bg-zinc-50">
                    <td className="px-4 py-3 font-medium text-zinc-900">{org.name}</td>
                    <td className="px-4 py-3 font-mono text-xs text-zinc-600">{org.code}</td>
                    <td className="px-4 py-3 text-zinc-600">{org.industry ?? "—"}</td>
                    <td className="px-4 py-3">
                      <StatusTag label={ORGANIZATION_STATUS_LABELS[org.status]} tone={organizationStatusTone(org.status)} />
                    </td>
                    <td className="px-4 py-3 text-right text-zinc-600">{org.siteCount}</td>
                    <td className="px-4 py-3 text-right text-zinc-600">{org.clientUserCount}</td>
                    <td className="px-4 py-3 text-zinc-600">{formatDate(org.createdAt)}</td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/admin/organisations/${org.id}`}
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
