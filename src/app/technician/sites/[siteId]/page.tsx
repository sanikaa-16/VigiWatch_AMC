import { notFound, redirect } from "next/navigation";
import { getCurrentTechnician } from "@/lib/auth/currentTechnician";
import { getCameras } from "@/features/monitoring/queries";
import { computeHealthSummary } from "@/features/monitoring/summary";
import { getOpenIncidents } from "@/features/incidents/queries";
import { getSiteById } from "@/features/sites/queries";
import { TechnicianAppShell } from "@/components/technician/TechnicianAppShell";
import { HealthSummary } from "@/components/client/HealthSummary";
import { CameraList } from "@/components/client/CameraList";
import { IssuesList } from "@/components/technician/IssuesList";

export default async function TechnicianSiteDetailPage(props: PageProps<"/technician/sites/[siteId]">) {
  const technician = await getCurrentTechnician();

  if (technician.status === "unauthenticated" || technician.status === "not_technician") {
    redirect("/technician/login");
  }

  const { siteId } = await props.params;

  const [site, cameras, openIncidents] = await Promise.all([
    getSiteById(siteId),
    getCameras(),
    getOpenIncidents(),
  ]);

  // getSiteById is RLS-scoped (sites_technician_read): a null result here
  // means either the site doesn't exist, or the technician isn't assigned to
  // it — both must look identical, never confirm which.
  if (!site) {
    notFound();
  }

  const siteCameras = cameras.filter((camera) => camera.site_id === site.id);
  const siteIncidents = openIncidents.filter((incident) => incident.siteId === site.id);
  const healthSummary = computeHealthSummary(siteCameras, siteIncidents);
  const location = [site.city, site.state].filter(Boolean).join(", ") || null;

  return (
    <TechnicianAppShell technicianName={technician.name}>
      <div className="mx-auto max-w-3xl px-6 py-10">
        <div>
          <h1 className="text-xl font-semibold text-zinc-900">{site.name}</h1>
          {location && <p className="mt-1 text-sm text-zinc-500">{location}</p>}
        </div>

        <div className="mt-8">
          <HealthSummary summary={healthSummary} />
        </div>

        <div className="mt-10">
          <h2 className="text-sm font-semibold text-zinc-900">Open issues</h2>
          <div className="mt-3">
            <IssuesList incidents={siteIncidents} />
          </div>
        </div>

        <div className="mt-10">
          <h2 className="text-sm font-semibold text-zinc-900">Cameras</h2>
          <div className="mt-3">
            <CameraList cameras={siteCameras} />
          </div>
        </div>
      </div>
    </TechnicianAppShell>
  );
}
