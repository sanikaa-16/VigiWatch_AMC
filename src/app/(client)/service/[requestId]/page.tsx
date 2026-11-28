import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/currentUser";
import { getServiceRequestById } from "@/features/service/queries";
import { formatDate, formatRelativeTime, formatScheduledWindow } from "@/lib/utils/time";
import { AppShell } from "@/components/client/AppShell";

export default async function ServiceRequestDetailPage(props: PageProps<"/service/[requestId]">) {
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

  const { requestId } = await props.params;

  const request = await getServiceRequestById(requestId);

  // getServiceRequestById is RLS-scoped: a null result here means either the
  // request doesn't exist at all, or it belongs to another organisation.
  // Both cases must look identical to the client — never confirm that a
  // given ID belongs to someone else's organisation.
  if (!request) {
    notFound();
  }

  return (
    <AppShell organizationName={currentUser.organizationName} userEmail={currentUser.email}>
      <div className="mx-auto max-w-3xl px-6 py-10">
        <div>
          <p className="text-sm text-zinc-500">{request.siteName}</p>
          <h1 className="mt-1 text-xl font-semibold text-zinc-900">{request.description}</h1>
        </div>

        <div className="mt-8 rounded-lg border border-zinc-200 bg-white px-6 py-6">
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-xs text-zinc-500">Status</dt>
              <dd className="mt-1 text-sm font-medium text-zinc-900">{request.statusLabel}</dd>
            </div>
            <div>
              <dt className="text-xs text-zinc-500">Technician</dt>
              <dd className="mt-1 text-sm font-medium text-zinc-900">
                {request.technician ? request.technician.name : "Not yet assigned"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-zinc-500">Requested</dt>
              <dd className="mt-1 text-sm text-zinc-900">{formatDate(request.createdAt)}</dd>
            </div>
            {request.scheduledStart && (
              <div>
                <dt className="text-xs text-zinc-500">Scheduled</dt>
                <dd className="mt-1 text-sm text-zinc-900">
                  {formatScheduledWindow(request.scheduledStart, request.scheduledEnd)}
                </dd>
              </div>
            )}
            <div>
              <dt className="text-xs text-zinc-500">Last updated</dt>
              <dd className="mt-1 text-sm text-zinc-900">{formatRelativeTime(request.updatedAt)}</dd>
            </div>
          </dl>
        </div>
      </div>
    </AppShell>
  );
}
