import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentAdmin } from "@/lib/auth/currentAdmin";
import {
  getServiceDashboardSummary,
  getServiceRequestsAdmin,
  getTechnicianOptions,
} from "@/features/admin/service/queries";
import { getOrganizationOptions } from "@/features/admin/sites/queries";
import { ADMIN_STATUS_FILTER_LABELS, serviceRequestStatusTone } from "@/features/admin/service/labels";
import { WORK_ORDER_PRIORITY_LABELS } from "@/features/technician/labels";
import type { ServiceRequestStatus } from "@/features/service/types";
import type { WorkOrderPriority } from "@/features/technician/types";
import { AdminAppShell } from "@/components/admin/AdminAppShell";
import { StatusTag } from "@/components/admin/StatusTag";
import { formatRelativeTime, formatScheduledWindow } from "@/lib/utils/time";

const STATUS_FILTER_OPTIONS: ServiceRequestStatus[] = ["REQUESTED", "SCHEDULED", "IN_PROGRESS", "COMPLETED", "CANCELLED"];
const PRIORITY_FILTER_OPTIONS: WorkOrderPriority[] = ["CRITICAL", "HIGH", "MEDIUM", "LOW"];

function parseString(value: string | string[] | undefined): string {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw ?? "";
}

function parseStatus(value: string | string[] | undefined): ServiceRequestStatus | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  return (STATUS_FILTER_OPTIONS as string[]).includes(raw ?? "") ? (raw as ServiceRequestStatus) : undefined;
}

function parsePriority(value: string | string[] | undefined): WorkOrderPriority | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  return (PRIORITY_FILTER_OPTIONS as string[]).includes(raw ?? "") ? (raw as WorkOrderPriority) : undefined;
}

function SummaryStat({ label, value, emphasis }: { label: string; value: number; emphasis?: boolean }) {
  return (
    <div className="rounded-md border border-zinc-200 px-3 py-2.5">
      <p className="text-xs text-zinc-500">{label}</p>
      <p className={`mt-0.5 text-lg font-semibold ${emphasis ? "text-amber-700" : "text-zinc-900"}`}>{value}</p>
    </div>
  );
}

export default async function AdminServicePage(props: PageProps<"/admin/service">) {
  const admin = await getCurrentAdmin();
  if (admin.status === "unauthenticated" || admin.status === "not_admin") {
    redirect("/admin/login");
  }

  const searchParams = await props.searchParams;
  const search = parseString(searchParams.q);
  const organizationId = parseString(searchParams.organizationId) || undefined;
  const status = parseStatus(searchParams.status);
  const priority = parsePriority(searchParams.priority);
  const technicianId = parseString(searchParams.technicianId) || undefined;
  const date = parseString(searchParams.date) || undefined;

  const [summary, requests, organizationOptions, technicianOptions] = await Promise.all([
    getServiceDashboardSummary(),
    getServiceRequestsAdmin({ search, organizationId, status, priority, technicianId, date }),
    getOrganizationOptions(),
    getTechnicianOptions(),
  ]);

  const hasFilters = Boolean(search || organizationId || status || priority || technicianId || date);

  return (
    <AdminAppShell adminEmail={admin.email ?? "Admin"}>
      <div className="mx-auto max-w-6xl px-6 py-10">
        <div>
          <h1 className="text-xl font-semibold text-zinc-900">Service</h1>
          <p className="mt-1 text-sm text-zinc-500">Service requests and scheduling across every organisation.</p>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <SummaryStat label="Needs scheduling" value={summary.needsScheduling} emphasis={summary.needsScheduling > 0} />
          <SummaryStat label="Scheduled today" value={summary.scheduledToday} />
          <SummaryStat label="Upcoming visits" value={summary.upcoming} />
          <SummaryStat label="In progress" value={summary.inProgress} />
          <SummaryStat label="Completed today" value={summary.completedToday} />
          <SummaryStat label="Open requests" value={summary.openRequests} />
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
              placeholder="Organisation, site or description"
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
              className="mt-1 w-44 rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 shadow-sm focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500"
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
              className="mt-1 w-44 rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 shadow-sm focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500"
            >
              <option value="">All statuses</option>
              {STATUS_FILTER_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {ADMIN_STATUS_FILTER_LABELS[option]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="priority" className="block text-xs font-medium text-zinc-500">
              Priority
            </label>
            <select
              id="priority"
              name="priority"
              defaultValue={priority ?? ""}
              className="mt-1 w-36 rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 shadow-sm focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500"
            >
              <option value="">All priorities</option>
              {PRIORITY_FILTER_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {WORK_ORDER_PRIORITY_LABELS[option]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="technicianId" className="block text-xs font-medium text-zinc-500">
              Technician
            </label>
            <select
              id="technicianId"
              name="technicianId"
              defaultValue={technicianId ?? ""}
              className="mt-1 w-44 rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 shadow-sm focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500"
            >
              <option value="">All technicians</option>
              {technicianOptions.map((technician) => (
                <option key={technician.id} value={technician.id}>
                  {technician.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="date" className="block text-xs font-medium text-zinc-500">
              Scheduled date
            </label>
            <input
              id="date"
              name="date"
              type="date"
              defaultValue={date ?? ""}
              className="mt-1 rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 shadow-sm focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500"
            />
          </div>
          <button
            type="submit"
            className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50"
          >
            Apply
          </button>
          {hasFilters && (
            <Link href="/admin/service" className="text-sm text-zinc-500 underline-offset-2 hover:underline">
              Clear filters
            </Link>
          )}
        </form>

        <div className="mt-6 overflow-x-auto rounded-lg border border-zinc-200 bg-white">
          <table className="min-w-full divide-y divide-zinc-200 text-sm">
            <thead>
              <tr className="text-left text-xs font-medium uppercase tracking-wide text-zinc-500">
                <th className="px-4 py-3">Organisation</th>
                <th className="px-4 py-3">Site</th>
                <th className="px-4 py-3">Request</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Technician</th>
                <th className="px-4 py-3">Scheduled</th>
                <th className="px-4 py-3">Updated</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {requests.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-sm text-zinc-500">
                    No service requests match these filters.
                  </td>
                </tr>
              ) : (
                requests.map((request) => (
                  <tr key={request.id} className="hover:bg-zinc-50">
                    <td className="px-4 py-3 text-zinc-600">{request.organizationName}</td>
                    <td className="px-4 py-3 text-zinc-600">{request.siteName}</td>
                    <td className="max-w-xs px-4 py-3 font-medium text-zinc-900">
                      <span className="line-clamp-2">{request.description}</span>
                    </td>
                    <td className="px-4 py-3 text-zinc-600">{request.priorityLabel ?? "—"}</td>
                    <td className="px-4 py-3">
                      <StatusTag label={request.statusLabel} tone={serviceRequestStatusTone(request.status)} />
                    </td>
                    <td className="px-4 py-3 text-zinc-600">{request.technicianName ?? "Unassigned"}</td>
                    <td className="px-4 py-3 text-zinc-600">
                      {request.scheduledStart ? formatScheduledWindow(request.scheduledStart, request.scheduledEnd) : "—"}
                    </td>
                    <td className="px-4 py-3 text-zinc-600">{formatRelativeTime(request.updatedAt)}</td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/admin/service/${request.id}`}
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
