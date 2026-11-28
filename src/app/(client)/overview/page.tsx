import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/currentUser";
import { getCameras } from "@/features/monitoring/queries";
import { computeHealthSummary } from "@/features/monitoring/summary";
import { getOpenIncidents } from "@/features/incidents/queries";
import { getSites } from "@/features/sites/queries";
import { computeSiteSummaries } from "@/features/sites/summary";
import { getServiceRequests } from "@/features/service/queries";
import { getGreeting } from "@/lib/utils/time";
import { AppShell } from "@/components/client/AppShell";
import { SiteSummaryList } from "@/components/client/SiteSummaryList";
import { HealthHero } from "@/components/client/overview/HealthHero";
import { NeedsAttentionPanel } from "@/components/client/overview/NeedsAttentionPanel";
import { ServiceActivityPanel } from "@/components/client/overview/ServiceActivityPanel";
import { STATUS_HEADLINES } from "@/components/client/overview/statusStyles";
import { BrandFlourish } from "@/components/client/overview/BrandFlourish";

const RECENT_SERVICE_ACTIVITY_LIMIT = 4;

export default async function OverviewPage() {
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

  const [cameras, openIncidents, sites, serviceRequests] = await Promise.all([
    getCameras(),
    getOpenIncidents(),
    getSites(),
    getServiceRequests(),
  ]);

  const healthSummary = computeHealthSummary(cameras, openIncidents);
  const siteSummaries = computeSiteSummaries(sites, cameras, openIncidents);

  // Presentation-only derivations from already-fetched data — no new query.
  // cameras already carries connectivity_status, so "Offline" is real data,
  // not invented; it's simply a different cut of the same CameraRow[] than
  // computeHealthSummary()'s "needing attention" figure.
  const offlineCameras = cameras.filter((camera) => camera.connectivity_status === "OFFLINE").length;

  const recentServiceActivity = [...serviceRequests]
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, RECENT_SERVICE_ACTIVITY_LIMIT);

  return (
    <AppShell organizationName={currentUser.organizationName} userEmail={currentUser.email}>
      <div className="mx-auto max-w-[1220px] px-6 py-8 sm:py-10">
        <div className="relative overflow-hidden">
          <BrandFlourish />
          <div className="relative flex flex-wrap items-start justify-between gap-6">
            <div>
              <p className="text-xs font-semibold tracking-wide text-app-text-muted uppercase">{getGreeting()}</p>
              <h1 className="mt-1.5 text-[32px] leading-[1.2] font-bold tracking-tight text-app-text-primary sm:text-[36px]">
                {STATUS_HEADLINES[healthSummary.overallStatus]}
              </h1>
              <p className="mt-1.5 text-[15px] leading-relaxed text-app-text-secondary">
                Here&apos;s the current status of your CCTV infrastructure.
              </p>
            </div>
            <div className="hidden pt-1 text-right sm:block">
              <p className="text-lg leading-snug font-semibold text-app-text-primary">
                Always Watching
                <br />
                What Matters
              </p>
              <span className="mt-2 inline-block h-1 w-10 rounded-full bg-brand-primary" aria-hidden="true" />
            </div>
          </div>
        </div>

        <div className="mt-8">
          <HealthHero summary={healthSummary} siteCount={sites.length} offlineCameras={offlineCameras} />
        </div>

        <div className="mt-10">
          <NeedsAttentionPanel incidents={openIncidents} />
        </div>

        <div className="mt-10">
          <SiteSummaryList sites={siteSummaries} />
        </div>

        <div className="mt-10">
          <ServiceActivityPanel requests={recentServiceActivity} />
        </div>
      </div>
    </AppShell>
  );
}
