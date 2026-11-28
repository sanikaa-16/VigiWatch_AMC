"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { scheduleService, type ScheduleServiceError } from "@/features/admin/service/actions";
import type { EligibleTechnician } from "@/features/admin/service/types";

function errorMessage(error: ScheduleServiceError, conflictTechnicianName?: string): string {
  switch (error) {
    case "UNAUTHENTICATED":
      return "Your session has expired. Please log in again.";
    case "REQUEST_NOT_FOUND":
      return "This service request no longer exists.";
    case "REQUEST_COMPLETED":
      return "This request is already completed and can't be scheduled.";
    case "REQUEST_CANCELLED":
      return "This request was cancelled and can't be scheduled.";
    case "TECHNICIAN_REQUIRED":
      return "Choose a technician.";
    case "TECHNICIAN_NOT_FOUND":
      return "That technician no longer exists.";
    case "TECHNICIAN_NOT_ACTIVE":
      return "Only active technicians can be scheduled.";
    case "TECHNICIAN_NOT_ASSIGNED_TO_SITE":
      return "That technician isn't currently assigned to this site.";
    case "INVALID_TIME_RANGE":
      return "Enter a valid date and an end time after the start time.";
    case "WORK_IN_PROGRESS":
      return "This job is already in progress and can't be rescheduled.";
    case "DUPLICATE_WORK_ORDER":
      return "A work order was just created for this request by someone else. Refresh and try again.";
    case "SCHEDULE_CONFLICT":
      return `${conflictTechnicianName ?? "This technician"} already has a scheduled visit during this time.`;
    default:
      return "Something went wrong. Please try again.";
  }
}

interface ScheduleServiceFormProps {
  serviceRequestId: string;
  eligibleTechnicians: EligibleTechnician[];
  mode: "schedule" | "reschedule";
  initialTechnicianId?: string;
}

const fieldClasses =
  "mt-1 block w-full rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 shadow-sm focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500";
const labelClasses = "block text-sm font-medium text-zinc-700";

export function ScheduleServiceForm({ serviceRequestId, eligibleTechnicians, mode, initialTechnicianId }: ScheduleServiceFormProps) {
  const router = useRouter();
  const [technicianId, setTechnicianId] = useState(initialTechnicianId ?? "");
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (eligibleTechnicians.length === 0) {
    return (
      <p className="text-sm text-zinc-500">
        No active technicians are currently assigned to this site. Assign one from the site&apos;s detail page
        first.
      </p>
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!technicianId || !date || !startTime || !endTime) return;
    setError(null);
    setIsSubmitting(true);

    const result = await scheduleService(serviceRequestId, { technicianId, date, startTime, endTime });
    setIsSubmitting(false);

    if (!result.ok) {
      setError(errorMessage(result.error, result.conflictTechnicianName));
      return;
    }
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="schedule-technician" className={labelClasses}>
          Select technician
        </label>
        <select
          id="schedule-technician"
          value={technicianId}
          onChange={(event) => setTechnicianId(event.target.value)}
          required
          className={fieldClasses}
        >
          <option value="">Select a technician…</option>
          {eligibleTechnicians.map((technician) => (
            <option key={technician.id} value={technician.id}>
              {technician.name} ({technician.employeeCode})
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="schedule-date" className={labelClasses}>
            Date
          </label>
          <input
            id="schedule-date"
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
            required
            className={fieldClasses}
          />
        </div>
        <div>
          <label htmlFor="schedule-start" className={labelClasses}>
            Start time
          </label>
          <input
            id="schedule-start"
            type="time"
            value={startTime}
            onChange={(event) => setStartTime(event.target.value)}
            required
            className={fieldClasses}
          />
        </div>
        <div>
          <label htmlFor="schedule-end" className={labelClasses}>
            End time
          </label>
          <input
            id="schedule-end"
            type="time"
            value={endTime}
            onChange={(event) => setEndTime(event.target.value)}
            required
            className={fieldClasses}
          />
        </div>
      </div>

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={isSubmitting || !technicianId || !date || !startTime || !endTime}
        className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isSubmitting ? "Confirming..." : mode === "reschedule" ? "Confirm Reschedule" : "Confirm Schedule"}
      </button>
    </form>
  );
}
