"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { joinOrganization, lookupOrganizationByCode, type OnboardingError } from "@/features/onboarding/actions";

type Step =
  | { name: "enter-code" }
  | { name: "confirm"; code: string; organizationName: string };

const ERROR_MESSAGES: Record<OnboardingError, string> = {
  UNAUTHENTICATED: "Your session has expired. Please log in again.",
  ALREADY_ASSIGNED: "Your account is already part of an organisation.",
  INVALID_CODE: "That organisation code isn't valid. Check it and try again.",
  ORGANIZATION_INACTIVE: "This organisation is not currently active.",
};

function errorMessage(error: OnboardingError): string {
  return ERROR_MESSAGES[error] ?? "Something went wrong. Please try again.";
}

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>({ name: "enter-code" });
  const [code, setCode] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLookup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    const result = await lookupOrganizationByCode(code);
    setIsSubmitting(false);

    if (!result.ok) {
      setError(errorMessage(result.error));
      return;
    }

    setStep({ name: "confirm", code, organizationName: result.organization.name });
  }

  async function handleConfirm() {
    if (step.name !== "confirm") return;
    setError(null);
    setIsSubmitting(true);

    const result = await joinOrganization(step.code);
    setIsSubmitting(false);

    if (!result.ok) {
      setError(errorMessage(result.error));
      setStep({ name: "enter-code" });
      return;
    }

    router.replace("/overview");
    router.refresh();
  }

  function handleBack() {
    setError(null);
    setStep({ name: "enter-code" });
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 px-4">
      <div className="w-full max-w-sm rounded-lg border border-zinc-200 bg-white p-8 shadow-sm">
        <h1 className="text-xl font-semibold text-zinc-900">Join your organisation</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Enter the organisation code your administrator gave you.
        </p>

        {step.name === "enter-code" ? (
          <form onSubmit={handleLookup} className="mt-6 space-y-4" noValidate>
            <div>
              <label htmlFor="orgCode" className="block text-sm font-medium text-zinc-700">
                Organisation Code
              </label>
              <input
                id="orgCode"
                name="orgCode"
                type="text"
                autoComplete="off"
                required
                value={code}
                onChange={(event) => setCode(event.target.value)}
                className="mt-1 block w-full rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 shadow-sm focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500"
              />
            </div>

            {error && (
              <p role="alert" className="text-sm text-red-600">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmitting || code.trim() === ""}
              className="flex w-full items-center justify-center rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? "Checking..." : "Continue"}
            </button>
          </form>
        ) : (
          <div className="mt-6 space-y-4">
            <div>
              <p className="text-sm text-zinc-500">You&apos;re joining</p>
              <p className="mt-1 text-lg font-medium text-zinc-900">{step.organizationName}</p>
            </div>

            {error && (
              <p role="alert" className="text-sm text-red-600">
                {error}
              </p>
            )}

            <div className="flex gap-3">
              <button
                type="button"
                onClick={handleBack}
                className="flex-1 rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50"
              >
                Back
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                disabled={isSubmitting}
                className="flex-1 rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? "Joining..." : "Join Organisation"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
