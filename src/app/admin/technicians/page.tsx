import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentAdmin } from "@/lib/auth/currentAdmin";
import { getSpecializationOptions, getTechnicians } from "@/features/admin/technicians/queries";
import { TECHNICIAN_STATUS_LABELS, technicianStatusTone } from "@/features/admin/technicians/labels";
import type { TechnicianStatus } from "@/features/admin/technicians/types";
import { AdminAppShell } from "@/components/admin/AdminAppShell";
import { StatusTag } from "@/components/admin/StatusTag";
import { formatDate } from "@/lib/utils/time";

const STATUS_FILTER_OPTIONS: TechnicianStatus[] = ["ACTIVE", "INACTIVE", "SUSPENDED"];

function parseStatus(value: string | string[] | undefined): TechnicianStatus | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw === "ACTIVE" || raw === "INACTIVE" || raw === "SUSPENDED" ? raw : undefined;
}

function parseString(value: string | string[] | undefined): string {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw ?? "";
}

export default async function AdminTechniciansPage(props: PageProps<"/admin/technicians">) {
  const admin = await getCurrentAdmin();
  if (admin.status === "unauthenticated" || admin.status === "not_admin") {
    redirect("/admin/login");
  }

  const searchParams = await props.searchParams;
  const search = parseString(searchParams.q);
  const status = parseStatus(searchParams.status);
  const specialization = parseString(searchParams.specialization) || undefined;

  const [technicians, specializationOptions] = await Promise.all([
    getTechnicians({ search, status, specialization }),
    getSpecializationOptions(),
  ]);

  const hasFilters = Boolean(search) || Boolean(status) || Boolean(specialization);

  return (
    <AdminAppShell adminEmail={admin.email ?? "Admin"}>
      <div className="mx-auto max-w-6xl px-6 py-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold text-zinc-900">Technicians</h1>
            <p className="mt-1 text-sm text-zinc-500">The field workforce across every organisation.</p>
          </div>
          <Link
            href="/admin/technicians/new"
            className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800"
          >
            Create Technician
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
              placeholder="Name or employee code"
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
                  {TECHNICIAN_STATUS_LABELS[option]}
                </option>
              ))}
            </select>
          </div>
          {specializationOptions.length > 0 && (
            <div>
              <label htmlFor="specialization" className="block text-xs font-medium text-zinc-500">
                Specialization
              </label>
              <select
                id="specialization"
                name="specialization"
                defaultValue={specialization ?? ""}
                className="mt-1 w-52 rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 shadow-sm focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500"
              >
                <option value="">All specializations</option>
                {specializationOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>
          )}
          <button
            type="submit"
            className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50"
          >
            Apply
          </button>
          {hasFilters && (
            <Link href="/admin/technicians" className="text-sm text-zinc-500 underline-offset-2 hover:underline">
              Clear filters
            </Link>
          )}
        </form>

        <div className="mt-6 overflow-x-auto rounded-lg border border-zinc-200 bg-white">
          <table className="min-w-full divide-y divide-zinc-200 text-sm">
            <thead>
              <tr className="text-left text-xs font-medium uppercase tracking-wide text-zinc-500">
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Employee code</th>
                <th className="px-4 py-3">Specialization</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Sites</th>
                <th className="px-4 py-3 text-right">Active work orders</th>
                <th className="px-4 py-3 text-right">Completed</th>
                <th className="px-4 py-3">Created</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {technicians.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-sm text-zinc-500">
                    No technicians match these filters.
                  </td>
                </tr>
              ) : (
                technicians.map((technician) => (
                  <tr key={technician.id} className="hover:bg-zinc-50">
                    <td className="px-4 py-3 font-medium text-zinc-900">{technician.name}</td>
                    <td className="px-4 py-3 font-mono text-xs text-zinc-600">{technician.employeeCode}</td>
                    <td className="px-4 py-3 text-zinc-600">{technician.specialization ?? "—"}</td>
                    <td className="px-4 py-3">
                      <StatusTag
                        label={TECHNICIAN_STATUS_LABELS[technician.status]}
                        tone={technicianStatusTone(technician.status)}
                      />
                    </td>
                    <td className="px-4 py-3 text-right text-zinc-600">{technician.assignedSiteCount}</td>
                    <td className="px-4 py-3 text-right text-zinc-600">{technician.activeWorkOrderCount}</td>
                    <td className="px-4 py-3 text-right text-zinc-600">{technician.completedWorkOrderCount}</td>
                    <td className="px-4 py-3 text-zinc-600">{formatDate(technician.createdAt)}</td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/admin/technicians/${technician.id}`}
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
