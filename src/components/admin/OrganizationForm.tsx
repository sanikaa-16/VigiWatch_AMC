"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  createOrganization,
  updateOrganization,
  type OrganizationInput,
  type OrganizationMutationError,
} from "@/features/admin/organizations/actions";
import type { OrganizationStatus } from "@/features/admin/organizations/types";
import { ORGANIZATION_STATUS_LABELS } from "@/features/admin/organizations/labels";

const ERROR_MESSAGES: Record<OrganizationMutationError, string> = {
  UNAUTHENTICATED: "Your session has expired. Please log in again.",
  NAME_REQUIRED: "Organisation name is required.",
  CODE_REQUIRED: "Organisation code is required.",
  DUPLICATE_CODE: "That organisation code is already in use. Choose a different one.",
  NOT_FOUND: "This organisation no longer exists.",
};

const STATUS_OPTIONS: OrganizationStatus[] = ["ACTIVE", "INACTIVE"];

interface OrganizationFormProps {
  mode: "create" | "edit";
  organizationId?: string;
  initialValues?: OrganizationInput;
}

const fieldClasses =
  "mt-1 block w-full rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 shadow-sm focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500";

export function OrganizationForm({ mode, organizationId, initialValues }: OrganizationFormProps) {
  const router = useRouter();
  const [name, setName] = useState(initialValues?.name ?? "");
  const [code, setCode] = useState(initialValues?.code ?? "");
  const [industry, setIndustry] = useState(initialValues?.industry ?? "");
  const [status, setStatus] = useState<OrganizationStatus>(initialValues?.status ?? "ACTIVE");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    const input: OrganizationInput = { name, code, industry, status };

    if (mode === "create") {
      const result = await createOrganization(input);
      setIsSubmitting(false);
      if (!result.ok) {
        setError(ERROR_MESSAGES[result.error] ?? "Something went wrong. Please try again.");
        return;
      }
      router.push(`/admin/organisations/${result.organizationId}`);
      router.refresh();
      return;
    }

    const result = await updateOrganization(organizationId as string, input);
    setIsSubmitting(false);
    if (!result.ok) {
      setError(ERROR_MESSAGES[result.error] ?? "Something went wrong. Please try again.");
      return;
    }
    router.push(`/admin/organisations/${organizationId}`);
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div>
        <label htmlFor="org-name" className="block text-sm font-medium text-zinc-700">
          Organisation name
        </label>
        <input
          id="org-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
          className={fieldClasses}
        />
      </div>

      <div>
        <label htmlFor="org-code" className="block text-sm font-medium text-zinc-700">
          Organisation code
        </label>
        <input id="org-code" value={code} onChange={(event) => setCode(event.target.value)} required className={fieldClasses} />
        <p className="mt-1 text-xs text-zinc-500">
          Customers enter this code during signup to join this organisation. Changing it will break links that
          reference the old code.
        </p>
      </div>

      <div>
        <label htmlFor="org-industry" className="block text-sm font-medium text-zinc-700">
          Industry
        </label>
        <input
          id="org-industry"
          value={industry}
          onChange={(event) => setIndustry(event.target.value)}
          className={fieldClasses}
        />
      </div>

      <div>
        <label htmlFor="org-status" className="block text-sm font-medium text-zinc-700">
          Status
        </label>
        <select
          id="org-status"
          value={status}
          onChange={(event) => setStatus(event.target.value as OrganizationStatus)}
          className={fieldClasses}
        >
          {STATUS_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {ORGANIZATION_STATUS_LABELS[option]}
            </option>
          ))}
        </select>
        {mode === "edit" && status === "INACTIVE" && (
          <p className="mt-1 text-xs text-amber-700">
            Existing client users stay linked to this organisation. Note: this does not automatically sign out
            client users already signed in.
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
          disabled={isSubmitting || name.trim() === "" || code.trim() === ""}
          className="flex-1 rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? "Saving..." : mode === "create" ? "Create organisation" : "Save changes"}
        </button>
      </div>
    </form>
  );
}
