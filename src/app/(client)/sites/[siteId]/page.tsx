import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/currentUser";
import { getCameras } from "@/features/monitoring/queries";
import { computeHealthSummary } from "@/features/monitoring/summary";
import { getOpenIncidents } from "@/features/incidents/queries";
import { getSiteById } from "@/features/sites/queries";
import { AppShell } from "@/components/client/AppShell";
import { HealthSummary } from "@/components/client/HealthSummary";
import { NeedsAttentionList } from "@/components/client/NeedsAttentionList";
import { CameraList } from "@/components/client/CameraList";

export default async function SiteDetailPage(props: PageProps<"/sites/[siteId]">) {
  const currentUser = await getCurrentUser();

  if (currentUser.status === "unauthenticated") {
    redirect("/login");
  }
  if (currentUser.status === "unassigned") {
    redirect("/onboarding");
  }
  if (currentUser.status === "inactive") {
    redirect("/login");
  }

  const { siteId } = await props.params;

  const [site, cameras, openIncidents] = await Promise.all([
    getSiteById(siteId),
    getCameras(),
    getOpenIncidents(),
  ]);

  // getSiteById is RLS-scoped: a null result here means either the site
  // doesn't exist at all, or it belongs to another organisation. Both cases
  // must look identical to the client — never confirm that a given ID
  // belongs to someone else's organisation.
  if (!site) {
    notFound();
  }

  const siteCameras = cameras.filter((camera) => camera.site_id === site.id);
  const siteIncidents = openIncidents.filter((incident) => incident.siteId === site.id);
  const healthSummary = computeHealthSummary(siteCameras, siteIncidents);
  const location = [site.city, site.state].filter(Boolean).join(", ") || null;

  return (
    <AppShell organizationName={currentUser.organizationName} userEmail={currentUser.email}>
      <div className="mx-auto max-w-3xl px-6 py-10">
        <div>
          <h1 className="text-xl font-semibold text-zinc-900">{site.name}</h1>
          {location && <p className="mt-1 text-sm text-zinc-500">{location}</p>}
        </div>

        <div className="mt-8">
          <HealthSummary summary={healthSummary} />
        </div>

        <div className="mt-10">
          <NeedsAttentionList incidents={siteIncidents} />
        </div>

        <div className="mt-10">
          <h2 className="text-sm font-semibold text-zinc-900">Cameras</h2>
          <div className="mt-3">
            <CameraList cameras={siteCameras} />
          </div>
        </div>
      </div>
    </AppShell>
  );
}
