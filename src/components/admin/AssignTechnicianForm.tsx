"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { assignTechnicianToSite, type AssignTechnicianError } from "@/features/admin/sites/actions";
import type { AssignableTechnician } from "@/features/admin/sites/types";

const ERROR_MESSAGES: Record<AssignTechnicianError, string> = {
  UNAUTHENTICATED: "Your session has expired. Please log in again.",
  TECHNICIAN_NOT_FOUND: "That technician no longer exists.",
  TECHNICIAN_NOT_ACTIVE: "Only active technicians can be assigned.",
  ALREADY_ASSIGNED: "That technician is already assigned to this site.",
};

interface AssignTechnicianFormProps {
  siteId: string;
  assignableTechnicians: AssignableTechnician[];
}

/** Inline "assign a technician" picker for the site detail page. */
export function AssignTechnicianForm({ siteId, assignableTechnicians }: AssignTechnicianFormProps) {
  const router = useRouter();
  const [technicianId, setTechnicianId] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (assignableTechnicians.length === 0) {
    return <p className="text-sm text-zinc-500">No active, unassigned technicians available right now.</p>;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!technicianId) return;
    setError(null);
    setIsSubmitting(true);

    const result = await assignTechnicianToSite(siteId, technicianId);
    setIsSubmitting(false);

    if (!result.ok) {
      setError(ERROR_MESSAGES[result.error] ?? "Couldn't assign this technician. Please try again.");
      return;
    }
    setTechnicianId("");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-wrap items-end gap-3">
      <div>
        <label htmlFor="assign-technician" className="block text-xs font-medium text-zinc-500">
          Assign a technician
        </label>
        <select
          id="assign-technician"
          value={technicianId}
          onChange={(event) => setTechnicianId(event.target.value)}
          className="mt-1 w-64 rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 shadow-sm focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500"
        >
          <option value="">Select a technician…</option>
          {assignableTechnicians.map((technician) => (
            <option key={technician.id} value={technician.id}>
              {technician.name} ({technician.employeeCode})
            </option>
          ))}
        </select>
      </div>
      <button
        type="submit"
        disabled={isSubmitting || !technicianId}
        className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isSubmitting ? "Assigning..." : "Assign"}
      </button>
      {error && <span className="text-sm text-red-600">{error}</span>}
    </form>
  );
}
