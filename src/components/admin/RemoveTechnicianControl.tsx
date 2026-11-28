"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { removeTechnicianFromSite } from "@/features/admin/sites/actions";

interface RemoveTechnicianControlProps {
  siteId: string;
  technicianId: string;
}

/** Removes one technician's assignment from a site (soft: flips technician_sites.status to INACTIVE). */
export function RemoveTechnicianControl({ siteId, technicianId }: RemoveTechnicianControlProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    setError(null);
    setIsSubmitting(true);
    const result = await removeTechnicianFromSite(siteId, technicianId);
    setIsSubmitting(false);

    if (!result.ok) {
      setError("Couldn't remove this assignment.");
      return;
    }
    router.refresh();
  }

  return (
    <div className="flex items-center justify-end gap-2">
      {error && <span className="text-xs text-red-600">{error}</span>}
      <button
        type="button"
        onClick={handleClick}
        disabled={isSubmitting}
        className="rounded-md border border-zinc-300 px-2.5 py-1 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isSubmitting ? "Removing..." : "Remove"}
      </button>
    </div>
  );
}
