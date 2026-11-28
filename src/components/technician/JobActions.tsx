"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { completeJob, startJob, type ChecklistItemInput } from "@/features/technician/actions";
import type { WorkOrderStatus } from "@/features/technician/types";

const DEFAULT_CHECKLIST_LABELS = [
  "Camera connectivity restored",
  "Recording verified",
  "Footage reviewed on-site",
  "Site left tidy",
];

interface JobActionsProps {
  workOrderId: string;
  status: WorkOrderStatus;
}

export function JobActions({ workOrderId, status }: JobActionsProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [showCompletionForm, setShowCompletionForm] = useState(false);
  const [notes, setNotes] = useState("");
  const [checklist, setChecklist] = useState<ChecklistItemInput[]>(
    DEFAULT_CHECKLIST_LABELS.map((label) => ({ label, checked: false }))
  );

  function handleStart() {
    setError(null);
    startTransition(async () => {
      const result = await startJob(workOrderId);
      if (!result.ok) {
        setError("Couldn't start the job. Please try again.");
        return;
      }
      router.refresh();
    });
  }

  function handleComplete() {
    setError(null);
    if (notes.trim().length === 0) {
      setError("Resolution notes are required to complete a job.");
      return;
    }
    startTransition(async () => {
      const result = await completeJob(workOrderId, notes, checklist);
      if (!result.ok) {
        setError(
          result.error === "NOTES_REQUIRED"
            ? "Resolution notes are required to complete a job."
            : "Couldn't complete the job. Please try again."
        );
        return;
      }
      router.refresh();
    });
  }

  function toggleChecklistItem(index: number) {
    setChecklist((items) =>
      items.map((item, i) => (i === index ? { ...item, checked: !item.checked } : item))
    );
  }

  if (status === "COMPLETED") {
    return <p className="text-sm font-medium text-zinc-500">This job is completed.</p>;
  }

  if (status === "CANCELLED") {
    return <p className="text-sm font-medium text-zinc-500">This job was cancelled.</p>;
  }

  if (status === "ASSIGNED" || status === "SCHEDULED") {
    return (
      <div className="space-y-2">
        <button
          type="button"
          onClick={handleStart}
          disabled={isPending}
          className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending ? "Starting..." : "Start Job"}
        </button>
        {error && <p className="text-sm text-red-600">{error}</p>}
      </div>
    );
  }

  // status === "IN_PROGRESS"
  if (!showCompletionForm) {
    return (
      <div className="space-y-2">
        <button
          type="button"
          onClick={() => setShowCompletionForm(true)}
          className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800"
        >
          Complete Job
        </button>
        {error && <p className="text-sm text-red-600">{error}</p>}
      </div>
    );
  }

  return (
    <div className="space-y-4 rounded-lg border border-zinc-200 bg-white p-4">
      <div>
        <label htmlFor="resolution-notes" className="block text-sm font-medium text-zinc-700">
          Resolution notes
        </label>
        <textarea
          id="resolution-notes"
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          rows={4}
          className="mt-1 block w-full rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 shadow-sm focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500"
          placeholder="Describe what was done to resolve this job..."
        />
      </div>

      <div>
        <p className="text-sm font-medium text-zinc-700">Checklist (optional)</p>
        <div className="mt-2 space-y-2">
          {checklist.map((item, index) => (
            <label key={item.label} className="flex items-center gap-2 text-sm text-zinc-700">
              <input
                type="checkbox"
                checked={item.checked}
                onChange={() => toggleChecklistItem(index)}
                className="h-4 w-4 rounded border-zinc-300"
              />
              {item.label}
            </label>
          ))}
        </div>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="flex gap-3">
        <button
          type="button"
          onClick={() => setShowCompletionForm(false)}
          className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={handleComplete}
          disabled={isPending}
          className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending ? "Submitting..." : "Submit and Complete"}
        </button>
      </div>
    </div>
  );
}
