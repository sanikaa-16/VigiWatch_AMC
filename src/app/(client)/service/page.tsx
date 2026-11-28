import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/currentUser";
import { getServiceRequests } from "@/features/service/queries";
import { isActiveStatus } from "@/features/service/labels";
import { AppShell } from "@/components/client/AppShell";
import { ServiceRequestList } from "@/components/client/ServiceRequestList";

export default async function ServicePage() {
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

  const requests = await getServiceRequests();
  const active = requests.filter((request) => isActiveStatus(request.status));
  const completed = requests.filter((request) => request.status === "COMPLETED");
  // CANCELLED requests are intentionally excluded from both sections.

  return (
    <AppShell organizationName={currentUser.organizationName} userEmail={currentUser.email}>
      <div className="mx-auto max-w-3xl px-6 py-10">
        <div>
          <h1 className="text-xl font-semibold text-zinc-900">Service</h1>
          <p className="mt-1 text-sm text-zinc-500">Your organisation&apos;s service requests.</p>
        </div>

        <div className="mt-8">
          <h2 className="text-sm font-semibold text-zinc-900">Active</h2>
          <div className="mt-3">
            <ServiceRequestList requests={active} emptyMessage="No active service requests" />
          </div>
        </div>

        <div className="mt-10">
          <h2 className="text-sm font-semibold text-zinc-900">Completed</h2>
          <div className="mt-3">
            <ServiceRequestList requests={completed} emptyMessage="No completed service requests yet" />
          </div>
        </div>
      </div>
    </AppShell>
  );
}
