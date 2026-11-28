"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { setClientUserStatus } from "@/features/admin/organizations/actions";
import type { ClientUserStatus } from "@/features/admin/organizations/types";

interface ClientUserStatusControlProps {
  clientUserId: string;
  organizationId: string;
  status: ClientUserStatus;
}

/** Inline activate/deactivate toggle for one client user row. */
export function ClientUserStatusControl({ clientUserId, organizationId, status }: ClientUserStatusControlProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const nextStatus: ClientUserStatus = status === "ACTIVE" ? "DISABLED" : "ACTIVE";
  const actionLabel = status === "ACTIVE" ? "Deactivate" : "Activate";

  async function handleClick() {
    setError(null);
    setIsSubmitting(true);
    const result = await setClientUserStatus(clientUserId, organizationId, nextStatus);
    setIsSubmitting(false);

    if (!result.ok) {
      setError("Couldn't update this user. Please try again.");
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
        {isSubmitting ? "Saving..." : actionLabel}
      </button>
    </div>
  );
}
