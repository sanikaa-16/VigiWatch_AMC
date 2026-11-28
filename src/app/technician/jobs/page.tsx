import { redirect } from "next/navigation";
import { getCurrentTechnician } from "@/lib/auth/currentTechnician";
import { getMyJobs } from "@/features/technician/queries";
import { isActiveJobStatus } from "@/features/technician/labels";
import { TechnicianAppShell } from "@/components/technician/TechnicianAppShell";
import { JobList } from "@/components/technician/JobList";

export default async function TechnicianJobsPage() {
  const technician = await getCurrentTechnician();

  if (technician.status === "unauthenticated" || technician.status === "not_technician") {
    redirect("/technician/login");
  }

  const jobs = await getMyJobs();
  const active = jobs.filter((job) => isActiveJobStatus(job.status));
  const completed = jobs.filter((job) => job.status === "COMPLETED");
  // CANCELLED jobs are intentionally excluded from both sections.

  return (
    <TechnicianAppShell technicianName={technician.name}>
      <div className="mx-auto max-w-3xl px-6 py-10">
        <div>
          <h1 className="text-xl font-semibold text-zinc-900">My Jobs</h1>
          <p className="mt-1 text-sm text-zinc-500">Work orders assigned to you.</p>
        </div>

        <div className="mt-8">
          <h2 className="text-sm font-semibold text-zinc-900">Active</h2>
          <div className="mt-3">
            <JobList jobs={active} emptyMessage="No active jobs" />
          </div>
        </div>

        <div className="mt-10">
          <h2 className="text-sm font-semibold text-zinc-900">Completed</h2>
          <div className="mt-3">
            <JobList jobs={completed} emptyMessage="No completed jobs yet" />
          </div>
        </div>
      </div>
    </TechnicianAppShell>
  );
}
