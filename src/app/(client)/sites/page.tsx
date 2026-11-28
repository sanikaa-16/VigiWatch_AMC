import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/currentUser";
import { getCameras } from "@/features/monitoring/queries";
import { getOpenIncidents } from "@/features/incidents/queries";
import { getSites } from "@/features/sites/queries";
import { computeSiteSummaries } from "@/features/sites/summary";
import { AppShell } from "@/components/client/AppShell";
import { SitesList } from "@/components/client/SitesList";

export default async function SitesPage() {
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

  const [cameras, openIncidents, sites] = await Promise.all([
    getCameras(),
    getOpenIncidents(),
    getSites(),
  ]);

  const siteSummaries = computeSiteSummaries(sites, cameras, openIncidents);

  return (
    <AppShell organizationName={currentUser.organizationName} userEmail={currentUser.email}>
      <div className="mx-auto max-w-3xl px-6 py-10">
        <div>
          <h1 className="text-xl font-semibold text-zinc-900">Sites</h1>
          <p className="mt-1 text-sm text-zinc-500">
            {sites.length} site{sites.length === 1 ? "" : "s"} in your organisation.
          </p>
        </div>

        <div className="mt-6">
          <SitesList sites={siteSummaries} />
        </div>
      </div>
    </AppShell>
  );
}
