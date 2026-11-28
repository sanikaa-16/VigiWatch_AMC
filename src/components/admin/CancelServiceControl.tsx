"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { cancelService } from "@/features/admin/service/actions";

export function CancelServiceControl({ serviceRequestId }: { serviceRequestId: string }) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  async function handleConfirm() {
    setError(null);
    setIsSubmitting(true);
    const result = await cancelService(serviceRequestId);
    setIsSubmitting(false);

    if (!result.ok) {
      setError(result.error === "REQUEST_COMPLETED" ? "This request is already completed and can't be cancelled." : "Couldn't cancel this request.");
      return;
    }
    setConfirming(false);
    router.refresh();
  }

  if (!confirming) {
    return (
      <div>
        {error && <p className="mb-2 text-sm text-red-600">{error}</p>}
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className="rounded-md border border-red-200 px-4 py-2 text-sm font-medium text-red-700 transition-colors hover:bg-red-50"
        >
          Cancel Service
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3">
      <p className="text-sm text-red-900">Cancel this service request? This can&apos;t be undone.</p>
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={() => setConfirming(false)}
          className="rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50"
        >
          Keep it
        </button>
        <button
          type="button"
          onClick={handleConfirm}
          disabled={isSubmitting}
          className="rounded-md bg-red-600 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? "Cancelling..." : "Yes, cancel"}
        </button>
      </div>
    </div>
  );
}
