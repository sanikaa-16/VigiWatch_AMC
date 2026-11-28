"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { assignTechnicianToSite, type AssignTechnicianError } from "@/features/admin/sites/actions";
import type { AssignableSite } from "@/features/admin/technicians/types";

const ERROR_MESSAGES: Record<AssignTechnicianError, string> = {
  UNAUTHENTICATED: "Your session has expired. Please log in again.",
  TECHNICIAN_NOT_FOUND: "This technician no longer exists.",
  TECHNICIAN_NOT_ACTIVE: "Only active technicians can be assigned to a site.",
  ALREADY_ASSIGNED: "This technician is already assigned to that site.",
};

interface AssignSiteFormProps {
  technicianId: string;
  assignableSites: AssignableSite[];
}

/** Inline "assign to a site" picker for the technician detail page — reuses assignTechnicianToSite from Admin Sites. */
export function AssignSiteForm({ technicianId, assignableSites }: AssignSiteFormProps) {
  const router = useRouter();
  const [siteId, setSiteId] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (assignableSites.length === 0) {
    return <p className="text-sm text-zinc-500">No unassigned sites available right now.</p>;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!siteId) return;
    setError(null);
    setIsSubmitting(true);

    const result = await assignTechnicianToSite(siteId, technicianId);
    setIsSubmitting(false);

    if (!result.ok) {
      setError(ERROR_MESSAGES[result.error] ?? "Couldn't assign this site. Please try again.");
      return;
    }
    setSiteId("");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-wrap items-end gap-3">
      <div>
        <label htmlFor="assign-site" className="block text-xs font-medium text-zinc-500">
          Assign to a site
        </label>
        <select
          id="assign-site"
          value={siteId}
          onChange={(event) => setSiteId(event.target.value)}
          className="mt-1 w-72 rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 shadow-sm focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500"
        >
          <option value="">Select a site…</option>
          {assignableSites.map((site) => (
            <option key={site.id} value={site.id}>
              {site.organizationName} — {site.name} ({site.code})
            </option>
          ))}
        </select>
      </div>
      <button
        type="submit"
        disabled={isSubmitting || !siteId}
        className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isSubmitting ? "Assigning..." : "Assign"}
      </button>
      {error && <span className="text-sm text-red-600">{error}</span>}
    </form>
  );
}
