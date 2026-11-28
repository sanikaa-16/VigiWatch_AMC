"use client";

import { useState, useTransition } from "react";
import { requestServiceForIncident } from "@/features/service/actions";

interface ServiceRequestButtonProps {
  incidentId: string;
  initiallyRequested: boolean;
}

export function ServiceRequestButton({ incidentId, initiallyRequested }: ServiceRequestButtonProps) {
  const [isRequested, setIsRequested] = useState(initiallyRequested);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleClick() {
    setError(null);
    startTransition(async () => {
      const result = await requestServiceForIncident(incidentId);
      if (!result.ok) {
        setError("Couldn't submit the request. Please try again.");
        return;
      }
      setIsRequested(true);
    });
  }

  if (isRequested) {
    return <span className="shrink-0 text-sm font-medium text-zinc-500">Service requested</span>;
  }

  return (
    <div className="flex shrink-0 flex-col items-end gap-1">
      <button
        type="button"
        onClick={handleClick}
        disabled={isPending}
        className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-900 transition-colors hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending ? "Submitting..." : "Get this fixed"}
      </button>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
