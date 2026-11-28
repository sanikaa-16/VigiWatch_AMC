"use client";

import { useState } from "react";
import Link from "next/link";
import { requestServiceForIncident } from "@/features/service/actions";
import { CheckCircleIcon, WrenchIcon } from "@/components/client/icons";

interface ExistingRequest {
  id: string;
  statusLabel: string;
}

interface RequestServiceCardProps {
  incidentId: string;
  siteName: string;
  equipmentName: string;
  equipmentLocation: string | null;
  issueLabel: string;
  /** Set when the page already knows a request exists (getServiceRequestByIncidentId) — skips straight to the "already requested" state. */
  initialServiceRequest: ExistingRequest | null;
}

type View =
  | { name: "idle" }
  | { name: "confirming" }
  | { name: "submitting" }
  | { name: "success"; requestId: string }
  | { name: "already"; requestId: string; statusLabel?: string }
  | { name: "error"; message: string };

const buttonBase =
  "rounded-lg px-4 py-2.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary disabled:cursor-not-allowed disabled:opacity-60";

/**
 * The Service section of the client issue detail page. Reuses the existing
 * requestServiceForIncident action unchanged in behaviour — this component
 * only adds the confirm-step UI around it. Duplicate prevention is entirely
 * the existing action's job (it already checks for an existing request
 * before inserting); this component just renders whichever outcome it
 * reports rather than re-implementing that check.
 */
export function RequestServiceCard({
  incidentId,
  siteName,
  equipmentName,
  equipmentLocation,
  issueLabel,
  initialServiceRequest,
}: RequestServiceCardProps) {
  const [view, setView] = useState<View>(
    initialServiceRequest
      ? { name: "already", requestId: initialServiceRequest.id, statusLabel: initialServiceRequest.statusLabel }
      : { name: "idle" }
  );

  async function handleConfirm() {
    setView({ name: "submitting" });
    const result = await requestServiceForIncident(incidentId);

    if (!result.ok) {
      setView({
        name: "error",
        message:
          result.error === "INCIDENT_NOT_FOUND"
            ? "We couldn't find this issue. It may no longer be available."
            : "Your session has expired. Please log in again.",
      });
      return;
    }

    if (result.status === "already_requested") {
      setView({ name: "already", requestId: result.requestId });
    } else {
      setView({ name: "success", requestId: result.requestId });
    }
  }

  const meta = [equipmentName, equipmentLocation].filter(Boolean).join(" · ");

  if (view.name === "already") {
    return (
      <section className="rounded-2xl border border-app-border bg-app-surface px-6 py-6">
        <h2 className="text-[15px] font-semibold text-app-text-primary">Service already requested</h2>
        <p className="mt-1 text-sm text-app-text-secondary">
          A service request has already been raised for this issue.
        </p>
        {view.statusLabel && (
          <div className="mt-4">
            <p className="text-xs text-app-text-muted">Status</p>
            <p className="mt-0.5 text-sm font-semibold text-app-text-primary">{view.statusLabel}</p>
          </div>
        )}
        <Link
          href={`/service/${view.requestId}`}
          className={`${buttonBase} mt-5 inline-flex items-center bg-brand-primary text-white hover:bg-brand-primary-hover`}
        >
          View service request
        </Link>
      </section>
    );
  }

  if (view.name === "success") {
    return (
      <section className="rounded-2xl border border-app-border bg-app-surface px-6 py-6">
        <div className="flex items-center gap-2 text-status-healthy">
          <CheckCircleIcon className="h-5 w-5" />
          <h2 className="text-[15px] font-semibold text-app-text-primary">Service request submitted</h2>
        </div>
        <p className="mt-1 text-sm text-app-text-secondary">We&apos;ve notified the service team.</p>

        <div className="mt-4 rounded-lg bg-app-surface-secondary px-4 py-3">
          <p className="text-sm font-semibold text-app-text-primary">{siteName}</p>
          {meta && <p className="text-sm text-app-text-muted">{meta}</p>}
          <p className="mt-2 text-xs text-app-text-muted">Status</p>
          <p className="text-sm font-medium text-app-text-primary">Request received</p>
        </div>

        <Link
          href={`/service/${view.requestId}`}
          className={`${buttonBase} mt-5 inline-flex items-center bg-brand-primary text-white hover:bg-brand-primary-hover`}
        >
          View service request
        </Link>
      </section>
    );
  }

  if (view.name === "confirming" || view.name === "submitting") {
    return (
      <section className="rounded-2xl border border-app-border bg-app-surface px-6 py-6">
        <h2 className="text-[15px] font-semibold text-app-text-primary">Request service</h2>

        <div className="mt-4 rounded-lg bg-app-surface-secondary px-4 py-3">
          <p className="text-sm font-semibold text-app-text-primary">{siteName}</p>
          {meta && <p className="text-sm text-app-text-muted">{meta}</p>}
          <p className="mt-2 text-xs text-app-text-muted">Issue</p>
          <p className="text-sm font-medium text-app-text-primary">{issueLabel}</p>
        </div>

        <p className="mt-4 text-sm text-app-text-secondary">
          We&apos;ll create a service request for our service team to investigate this issue.
        </p>

        <div className="mt-5 flex gap-3">
          <button
            type="button"
            onClick={() => setView({ name: "idle" })}
            disabled={view.name === "submitting"}
            className={`${buttonBase} flex-1 border border-app-border bg-app-surface text-app-text-secondary hover:bg-app-surface-secondary`}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={view.name === "submitting"}
            className={`${buttonBase} flex-1 bg-brand-primary text-white hover:bg-brand-primary-hover`}
          >
            {view.name === "submitting" ? "Submitting..." : "Request service"}
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-app-border bg-app-surface px-6 py-6">
      <div className="flex items-center gap-2 text-brand-primary">
        <WrenchIcon className="h-4.5 w-4.5" />
        <h2 className="text-[15px] font-semibold text-app-text-primary">Need help?</h2>
      </div>
      <p className="mt-2 text-sm text-app-text-secondary">
        Our service team can investigate this issue and restore {equipmentName.toLowerCase()}.
      </p>

      {view.name === "error" && <p className="mt-3 text-sm text-status-critical">{view.message}</p>}

      <button
        type="button"
        onClick={() => setView({ name: "confirming" })}
        className={`${buttonBase} mt-5 bg-brand-primary text-white hover:bg-brand-primary-hover`}
      >
        Request service
      </button>
    </section>
  );
}
