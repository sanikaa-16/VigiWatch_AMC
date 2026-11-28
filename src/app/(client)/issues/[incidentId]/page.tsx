import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/currentUser";
import { getIncidentById } from "@/features/incidents/queries";
import { getServiceRequestByIncidentId } from "@/features/service/queries";
import { formatDate, formatRelativeTime } from "@/lib/utils/time";
import { AppShell } from "@/components/client/AppShell";
import { RequestServiceCard } from "@/components/client/issues/RequestServiceCard";
import { CheckCircleIcon } from "@/components/client/icons";

export default async function IssueDetailPage(props: PageProps<"/issues/[incidentId]">) {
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

  const { incidentId } = await props.params;

  const incident = await getIncidentById(incidentId);

  // getIncidentById is RLS-scoped: a null result here means either the
  // incident doesn't exist at all, or it belongs to another organisation.
  // Both cases must look identical to the client — never confirm that a
  // given ID belongs to someone else's organisation (same pattern as the
  // existing /sites/[siteId] and /service/[requestId] pages).
  if (!incident) {
    notFound();
  }

  const serviceRequest = incident.hasServiceRequest ? await getServiceRequestByIncidentId(incidentId) : null;
  const isResolved = !incident.isOpen;
  const isCritical = incident.isOpen && incident.severity === "CRITICAL";

  const meta = [incident.equipmentName, incident.equipmentLocation].filter(Boolean).join(" · ");

  return (
    <AppShell organizationName={currentUser.organizationName} userEmail={currentUser.email}>
      <div className="mx-auto max-w-[820px] px-6 py-8 sm:py-10">
        <Link
          href="/overview"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-app-text-secondary hover:text-brand-primary"
        >
          ← Back to Overview
        </Link>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <h1 className="text-[26px] leading-tight font-bold tracking-tight text-app-text-primary">
            {incident.siteName}
          </h1>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
              isResolved
                ? "bg-status-healthy-bg text-status-healthy"
                : isCritical
                  ? "bg-status-critical-bg text-status-critical"
                  : "bg-status-warning-bg text-status-warning"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isResolved ? "bg-status-healthy" : isCritical ? "bg-status-critical" : "bg-status-warning"
              }`}
              aria-hidden="true"
            />
            {isResolved ? "Resolved" : "Needs attention"}
          </span>
        </div>

        <p className="mt-1 text-lg font-semibold text-app-text-primary">{incident.issueLabel}</p>
        {meta && <p className="mt-0.5 text-sm text-app-text-muted">{meta}</p>}

        <div className="mt-6 rounded-2xl border border-app-border bg-app-surface px-6 py-6">
          <p className="text-xs font-semibold tracking-wide text-app-text-muted uppercase">What&apos;s happening</p>
          <p className="mt-2 text-sm leading-relaxed text-app-text-secondary">{incident.issueDescription}</p>

          <div className="mt-6 border-t border-app-border-subtle pt-5">
            <p className="text-xs font-semibold tracking-wide text-app-text-muted uppercase">Detected</p>
            <p className="mt-1.5 text-sm text-app-text-primary">
              {formatDate(incident.detectedAt)} · {formatRelativeTime(incident.detectedAt)}
            </p>
          </div>

          {isResolved && (
            <div className="mt-6 border-t border-app-border-subtle pt-5">
              <p className="text-xs font-semibold tracking-wide text-app-text-muted uppercase">Resolved</p>
              <p className="mt-1.5 text-sm text-app-text-primary">
                {incident.resolvedAt ? `${formatDate(incident.resolvedAt)} · ${formatRelativeTime(incident.resolvedAt)}` : "This issue was resolved by the service team."}
              </p>
              {incident.resolution && <p className="mt-1.5 text-sm text-app-text-secondary">{incident.resolution}</p>}
            </div>
          )}

          {incident.camera && (
            <div className="mt-6 border-t border-app-border-subtle pt-5">
              <p className="text-xs font-semibold tracking-wide text-app-text-muted uppercase">System status</p>
              <dl className="mt-2 grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-3">
                <div className="flex items-center justify-between sm:block">
                  <dt className="text-sm text-app-text-secondary">Camera</dt>
                  <dd className="text-sm font-medium text-app-text-primary sm:mt-0.5">{incident.camera.connectivityLabel}</dd>
                </div>
                <div className="flex items-center justify-between sm:block">
                  <dt className="text-sm text-app-text-secondary">Recording</dt>
                  <dd className="text-sm font-medium text-app-text-primary sm:mt-0.5">{incident.camera.recordingLabel}</dd>
                </div>
                <div className="flex items-center justify-between sm:block">
                  <dt className="text-sm text-app-text-secondary">Last check</dt>
                  <dd className="text-sm font-medium text-app-text-primary sm:mt-0.5">
                    {incident.camera.lastCheckedAt ? formatRelativeTime(incident.camera.lastCheckedAt) : "Not yet checked"}
                  </dd>
                </div>
              </dl>
            </div>
          )}
        </div>

        <div className="mt-6">
          {isResolved ? (
            <section className="rounded-2xl border border-app-border bg-app-surface px-6 py-6">
              <div className="flex items-center gap-2 text-status-healthy">
                <CheckCircleIcon className="h-5 w-5" />
                <h2 className="text-[15px] font-semibold text-app-text-primary">Resolved</h2>
              </div>
              <p className="mt-1 text-sm text-app-text-secondary">This issue was resolved by the service team.</p>
              {serviceRequest && (
                <Link
                  href={`/service/${serviceRequest.id}`}
                  className="mt-5 inline-flex items-center rounded-lg bg-brand-primary px-4 py-2.5 text-sm font-medium text-white transition-colors duration-150 hover:bg-brand-primary-hover"
                >
                  View service request
                </Link>
              )}
            </section>
          ) : (
            <RequestServiceCard
              incidentId={incident.id}
              siteName={incident.siteName}
              equipmentName={incident.equipmentName}
              equipmentLocation={incident.equipmentLocation}
              issueLabel={incident.issueLabel}
              initialServiceRequest={serviceRequest ? { id: serviceRequest.id, statusLabel: serviceRequest.statusLabel } : null}
            />
          )}
        </div>
      </div>
    </AppShell>
  );
}
