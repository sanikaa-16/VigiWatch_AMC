import { redirect } from "next/navigation";
import { getCurrentTechnician } from "@/lib/auth/currentTechnician";
import { getRecentActivity } from "@/features/technician/queries";
import { formatRelativeTime } from "@/lib/utils/time";
import { TechnicianAppShell } from "@/components/technician/TechnicianAppShell";

export default async function TechnicianActivityPage() {
  const technician = await getCurrentTechnician();

  if (technician.status === "unauthenticated" || technician.status === "not_technician") {
    redirect("/technician/login");
  }

  const activity = await getRecentActivity();

  return (
    <TechnicianAppShell technicianName={technician.name}>
      <div className="mx-auto max-w-3xl px-6 py-10">
        <div>
          <h1 className="text-xl font-semibold text-zinc-900">Activity</h1>
          <p className="mt-1 text-sm text-zinc-500">Recent activity at your assigned sites.</p>
        </div>

        <div className="mt-6">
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
    </TechnicianAppShell>
  );
}
