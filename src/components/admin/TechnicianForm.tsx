"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  updateTechnician,
  type TechnicianMutationError,
  type UpdateTechnicianInput,
} from "@/features/admin/technicians/actions";
import type { TechnicianStatus } from "@/features/admin/technicians/types";
import { TECHNICIAN_STATUS_LABELS } from "@/features/admin/technicians/labels";

const ERROR_MESSAGES: Record<TechnicianMutationError, string> = {
  UNAUTHENTICATED: "Your session has expired. Please log in again.",
  NAME_REQUIRED: "Name is required.",
  EMPLOYEE_CODE_REQUIRED: "Employee code is required.",
  DUPLICATE_EMPLOYEE_CODE: "That employee code is already used by another technician.",
  NOT_FOUND: "This technician no longer exists.",
};

const STATUS_OPTIONS: TechnicianStatus[] = ["ACTIVE", "INACTIVE", "SUSPENDED"];

const fieldClasses =
  "mt-1 block w-full rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 shadow-sm focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500";
const labelClasses = "block text-sm font-medium text-zinc-700";

interface TechnicianFormProps {
  technicianId: string;
  initialValues: UpdateTechnicianInput;
}

export function TechnicianForm({ technicianId, initialValues }: TechnicianFormProps) {
  const router = useRouter();
  const [name, setName] = useState(initialValues.name);
  const [employeeCode, setEmployeeCode] = useState(initialValues.employeeCode);
  const [specialization, setSpecialization] = useState(initialValues.specialization);
  const [status, setStatus] = useState<TechnicianStatus>(initialValues.status);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    const result = await updateTechnician(technicianId, { name, employeeCode, specialization, status });
    setIsSubmitting(false);

    if (!result.ok) {
      setError(ERROR_MESSAGES[result.error] ?? "Something went wrong. Please try again.");
      return;
    }
    router.push(`/admin/technicians/${technicianId}`);
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div>
        <label htmlFor="technician-name" className={labelClasses}>
          Name
        </label>
        <input
          id="technician-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
          className={fieldClasses}
        />
      </div>

      <div>
        <label htmlFor="technician-employee-code" className={labelClasses}>
          Employee code
        </label>
        <input
          id="technician-employee-code"
          value={employeeCode}
          onChange={(event) => setEmployeeCode(event.target.value)}
          required
          className={fieldClasses}
        />
      </div>

      <div>
        <label htmlFor="technician-specialization" className={labelClasses}>
          Specialization
        </label>
        <input
          id="technician-specialization"
          value={specialization}
          onChange={(event) => setSpecialization(event.target.value)}
          className={fieldClasses}
        />
      </div>

      <div>
        <label htmlFor="technician-status" className={labelClasses}>
          Status
        </label>
        <select
          id="technician-status"
          value={status}
          onChange={(event) => setStatus(event.target.value as TechnicianStatus)}
          className={fieldClasses}
        >
          {STATUS_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {TECHNICIAN_STATUS_LABELS[option]}
            </option>
          ))}
        </select>
        {status !== "ACTIVE" && (
          <p className="mt-1 text-xs text-amber-700">
            Only ACTIVE technicians can receive new site assignments. Existing assignments and work orders are not
            affected by this change.
          </p>
        )}
      </div>

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}

      <div className="flex gap-3 pt-2">
        <button
          type="button"
          onClick={() => router.back()}
          className="flex-1 rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting || name.trim() === "" || employeeCode.trim() === ""}
          className="flex-1 rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? "Saving..." : "Save changes"}
        </button>
      </div>
    </form>
  );
}
