"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createTechnician, type CreateTechnicianError } from "@/features/admin/technicians/actions";

const ERROR_MESSAGES: Record<CreateTechnicianError, string> = {
  UNAUTHENTICATED: "Your session has expired. Please log in again.",
  NAME_REQUIRED: "Name is required.",
  EMPLOYEE_CODE_REQUIRED: "Employee code is required.",
  EMAIL_REQUIRED: "Login email is required.",
  EMAIL_INVALID: "Enter a valid email address.",
  DUPLICATE_EMPLOYEE_CODE: "That employee code is already used by another technician.",
  DUPLICATE_EMAIL: "That email address is already associated with an existing account.",
  EMAIL_RATE_LIMITED:
    "This project's email sending limit was reached (it uses Supabase's default, rate-limited mailer — no custom SMTP is configured). Wait a few minutes and try again, or configure SMTP in the Supabase dashboard under Authentication → Settings → SMTP Settings.",
  AUTH_PROVISIONING_FAILED: "Couldn't create the login for this technician. Please try again.",
  TECHNICIAN_INSERT_FAILED: "Couldn't save the technician record. Please try again.",
};

const fieldClasses =
  "mt-1 block w-full rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 shadow-sm focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500";
const labelClasses = "block text-sm font-medium text-zinc-700";

export function TechnicianCreateForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [employeeCode, setEmployeeCode] = useState("");
  const [specialization, setSpecialization] = useState("");
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    const result = await createTechnician({ name, employeeCode, specialization, email });
    setIsSubmitting(false);

    if (!result.ok) {
      setError(ERROR_MESSAGES[result.error] ?? "Something went wrong. Please try again.");
      return;
    }

    router.push(`/admin/technicians/${result.technicianId}?invited=${encodeURIComponent(result.invitedEmail)}`);
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div>
        <label htmlFor="new-technician-name" className={labelClasses}>
          Full name
        </label>
        <input
          id="new-technician-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
          className={fieldClasses}
        />
      </div>

      <div>
        <label htmlFor="new-technician-employee-code" className={labelClasses}>
          Employee code
        </label>
        <input
          id="new-technician-employee-code"
          value={employeeCode}
          onChange={(event) => setEmployeeCode(event.target.value)}
          required
          className={fieldClasses}
        />
      </div>

      <div>
        <label htmlFor="new-technician-specialization" className={labelClasses}>
          Specialization
        </label>
        <input
          id="new-technician-specialization"
          value={specialization}
          onChange={(event) => setSpecialization(event.target.value)}
          className={fieldClasses}
        />
      </div>

      <div>
        <label htmlFor="new-technician-email" className={labelClasses}>
          Login email
        </label>
        <input
          id="new-technician-email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
          className={fieldClasses}
        />
        <p className="mt-1 text-xs text-zinc-500">
          We&apos;ll email this address an invitation to set up their own password. No password is created or shown
          here.
        </p>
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
          disabled={isSubmitting || name.trim() === "" || employeeCode.trim() === "" || email.trim() === ""}
          className="flex-1 rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? "Creating..." : "Create technician"}
        </button>
      </div>
    </form>
  );
}
