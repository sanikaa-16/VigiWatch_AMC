import { redirect } from "next/navigation";
import { getCurrentTechnician } from "@/lib/auth/currentTechnician";
import { getCameras } from "@/features/monitoring/queries";
import { getOpenIncidents } from "@/features/incidents/queries";
import { getSites } from "@/features/sites/queries";
import { computeSiteSummaries } from "@/features/sites/summary";
import { TechnicianAppShell } from "@/components/technician/TechnicianAppShell";
import { TechnicianSitesList } from "@/components/technician/TechnicianSitesList";

export default async function TechnicianSitesPage() {
  const technician = await getCurrentTechnician();

  if (technician.status === "unauthenticated" || technician.status === "not_technician") {
    redirect("/technician/login");
  }

  // These queries have no role-specific filtering of their own — RLS
  // (sites_technician_read / cameras_technician_read / incidents_technician_read)
  // is what scopes them to this technician's assigned sites.
  const [cameras, openIncidents, sites] = await Promise.all([
    getCameras(),
    getOpenIncidents(),
    getSites(),
  ]);

  const siteSummaries = computeSiteSummaries(sites, cameras, openIncidents);

  return (
    <TechnicianAppShell technicianName={technician.name}>
      <div className="mx-auto max-w-3xl px-6 py-10">
        <div>
          <h1 className="text-xl font-semibold text-zinc-900">Sites</h1>
          <p className="mt-1 text-sm text-zinc-500">Sites you&apos;re assigned to.</p>
        </div>

        <div className="mt-6">
          <TechnicianSitesList sites={siteSummaries} />
        </div>
      </div>
    </TechnicianAppShell>
  );
}
