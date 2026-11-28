import { redirect } from "next/navigation";
import { getCurrentAdmin } from "@/lib/auth/currentAdmin";
import { getDashboardSummary, getRecentActivity } from "@/features/admin/queries";
import { formatRelativeTime } from "@/lib/utils/time";
import { AdminAppShell } from "@/components/admin/AdminAppShell";
import { DashboardSection } from "@/components/admin/DashboardSection";

export default async function AdminDashboardPage() {
  const admin = await getCurrentAdmin();

  if (admin.status === "unauthenticated" || admin.status === "not_admin") {
    redirect("/admin/login");
  }

  const [summary, activity] = await Promise.all([getDashboardSummary(), getRecentActivity()]);

  return (
    <AdminAppShell adminEmail={admin.email ?? "Admin"}>
      <div className="mx-auto max-w-3xl px-6 py-10">
        <div>
          <h1 className="text-xl font-semibold text-zinc-900">Dashboard</h1>
          <p className="mt-1 text-sm text-zinc-500">Platform-wide operational overview.</p>
        </div>

        <div className="mt-8 space-y-3">
          <DashboardSection
            title="Organisations"
            href="/admin/organisations"
            metrics={[{ label: "active", value: summary.activeOrganizations }]}
          />
          <DashboardSection
            title="Sites"
            href="/admin/sites"
            metrics={[{ label: "active", value: summary.activeSites }]}
          />
          <DashboardSection
            title="Service"
            href="/admin/service"
            metrics={[
              { label: "open requests", value: summary.openServiceRequests },
              { label: "active work orders", value: summary.activeWorkOrders },
              { label: "scheduled", value: summary.scheduledWorkOrders },
              {
                label: "open incidents",
                value: summary.openIncidents,
                emphasis: summary.openIncidents > 0,
              },
            ]}
          />
          <DashboardSection
            title="AMC Contracts"
            href="/admin/amc"
            metrics={[
              { label: "active", value: summary.activeContracts },
              {
                label: "need attention",
                value: summary.contractsNeedingAttention,
                emphasis: summary.contractsNeedingAttention > 0,
              },
            ]}
          />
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
