"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  createSite,
  updateSite,
  type CreateSiteInput,
  type SiteMutationError,
  type UpdateSiteInput,
} from "@/features/admin/sites/actions";
import type { OrganizationOption, SiteStatus } from "@/features/admin/sites/types";
import { SITE_STATUS_LABELS } from "@/features/admin/sites/labels";

const ERROR_MESSAGES: Record<SiteMutationError, string> = {
  UNAUTHENTICATED: "Your session has expired. Please log in again.",
  ORGANIZATION_REQUIRED: "Choose an organisation.",
  NAME_REQUIRED: "Site name is required.",
  CODE_REQUIRED: "Site code is required.",
  DUPLICATE_CODE: "That site code is already used by another site in this organisation.",
  NOT_FOUND: "This site no longer exists.",
};

const STATUS_OPTIONS: SiteStatus[] = ["ACTIVE", "INACTIVE"];

interface SiteFormValues {
  organizationId: string;
  name: string;
  code: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  timezone: string;
  status: SiteStatus;
}

const DEFAULT_VALUES: SiteFormValues = {
  organizationId: "",
  name: "",
  code: "",
  addressLine1: "",
  addressLine2: "",
  city: "",
  state: "",
  postalCode: "",
  country: "India",
  timezone: "Asia/Kolkata",
  status: "ACTIVE",
};

interface SiteFormProps {
  mode: "create" | "edit";
  siteId?: string;
  organizationOptions?: OrganizationOption[];
  organizationName?: string;
  initialValues?: Partial<SiteFormValues>;
}

const fieldClasses =
  "mt-1 block w-full rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 shadow-sm focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500";
const labelClasses = "block text-sm font-medium text-zinc-700";

export function SiteForm({ mode, siteId, organizationOptions = [], organizationName, initialValues }: SiteFormProps) {
  const router = useRouter();
  const [values, setValues] = useState<SiteFormValues>({ ...DEFAULT_VALUES, ...initialValues });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function setField<K extends keyof SiteFormValues>(key: K, value: SiteFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    if (mode === "create") {
      const input: CreateSiteInput = { ...values };
      const result = await createSite(input);
      setIsSubmitting(false);
      if (!result.ok) {
        setError(ERROR_MESSAGES[result.error] ?? "Something went wrong. Please try again.");
        return;
      }
      router.push(`/admin/sites/${result.siteId}`);
      router.refresh();
      return;
    }

    const { organizationId: _organizationId, ...updateValues } = values;
    void _organizationId;
    const input: UpdateSiteInput = updateValues;
    const result = await updateSite(siteId as string, input);
    setIsSubmitting(false);
    if (!result.ok) {
      setError(ERROR_MESSAGES[result.error] ?? "Something went wrong. Please try again.");
      return;
    }
    router.push(`/admin/sites/${siteId}`);
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div>
        <label className={labelClasses}>Organisation</label>
        {mode === "create" ? (
          <select
            value={values.organizationId}
            onChange={(event) => setField("organizationId", event.target.value)}
            required
            className={fieldClasses}
          >
            <option value="">Select an organisation…</option>
            {organizationOptions.map((org) => (
              <option key={org.id} value={org.id}>
                {org.name}
                {org.status !== "ACTIVE" ? " (Inactive)" : ""}
              </option>
            ))}
          </select>
        ) : (
          <>
            <p className="mt-1 rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-700">
              {organizationName}
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              Moving a site to a different organisation isn&apos;t supported yet — it would change who can see this
              site&apos;s entire history. Not implemented in this release.
            </p>
          </>
        )}
      </div>

      <div>
        <label htmlFor="site-name" className={labelClasses}>
          Site name
        </label>
        <input
          id="site-name"
          value={values.name}
          onChange={(event) => setField("name", event.target.value)}
          required
          className={fieldClasses}
        />
      </div>

      <div>
        <label htmlFor="site-code" className={labelClasses}>
          Site code
        </label>
        <input
          id="site-code"
          value={values.code}
          onChange={(event) => setField("code", event.target.value)}
          required
          className={fieldClasses}
        />
        <p className="mt-1 text-xs text-zinc-500">Must be unique within the organisation.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="site-address-1" className={labelClasses}>
            Address line 1
          </label>
          <input
            id="site-address-1"
            value={values.addressLine1}
            onChange={(event) => setField("addressLine1", event.target.value)}
            className={fieldClasses}
          />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="site-address-2" className={labelClasses}>
            Address line 2
          </label>
          <input
            id="site-address-2"
            value={values.addressLine2}
            onChange={(event) => setField("addressLine2", event.target.value)}
            className={fieldClasses}
          />
        </div>
        <div>
          <label htmlFor="site-city" className={labelClasses}>
            City
          </label>
          <input
            id="site-city"
            value={values.city}
            onChange={(event) => setField("city", event.target.value)}
            className={fieldClasses}
          />
        </div>
        <div>
          <label htmlFor="site-state" className={labelClasses}>
            State
          </label>
          <input
            id="site-state"
            value={values.state}
            onChange={(event) => setField("state", event.target.value)}
            className={fieldClasses}
          />
        </div>
        <div>
          <label htmlFor="site-postal" className={labelClasses}>
            Postal code
          </label>
          <input
            id="site-postal"
            value={values.postalCode}
            onChange={(event) => setField("postalCode", event.target.value)}
            className={fieldClasses}
          />
        </div>
        <div>
          <label htmlFor="site-country" className={labelClasses}>
            Country
          </label>
          <input
            id="site-country"
            value={values.country}
            onChange={(event) => setField("country", event.target.value)}
            className={fieldClasses}
          />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="site-timezone" className={labelClasses}>
            Timezone
          </label>
          <input
            id="site-timezone"
            value={values.timezone}
            onChange={(event) => setField("timezone", event.target.value)}
            className={fieldClasses}
          />
        </div>
      </div>

      <div>
        <label htmlFor="site-status" className={labelClasses}>
          Status
        </label>
        <select
          id="site-status"
          value={values.status}
          onChange={(event) => setField("status", event.target.value as SiteStatus)}
          className={fieldClasses}
        >
          {STATUS_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {SITE_STATUS_LABELS[option]}
            </option>
          ))}
        </select>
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
          disabled={
            isSubmitting ||
            values.name.trim() === "" ||
            values.code.trim() === "" ||
            (mode === "create" && values.organizationId === "")
          }
          className="flex-1 rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? "Saving..." : mode === "create" ? "Create site" : "Save changes"}
        </button>
      </div>
    </form>
  );
}
