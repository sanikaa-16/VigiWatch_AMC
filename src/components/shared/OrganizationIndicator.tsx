"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

interface OrganizationIndicatorProps {
  /** Organisation name, or null if the current user has no organisation yet. */
  organizationName: string | null;
  /** Authenticated user's email, shown compactly alongside the organisation. */
  userEmail?: string | null;
}

/**
 * Informational-only organisation + user indicator for the top-right of the
 * app shell, plus sign-out. "Add Organisation" only appears when the user
 * has no organisation — there is no organisation-switching UI for assigned
 * users.
 */
export function OrganizationIndicator({ organizationName, userEmail }: OrganizationIndicatorProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  async function handleSignOut() {
    setIsSigningOut(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  return (
    <div className="relative flex items-center gap-3">
      {userEmail && (
        <>
          <span className="hidden text-sm text-app-text-secondary sm:inline" title={userEmail}>
            {userEmail}
          </span>
          <span className="hidden h-5 w-px bg-app-border sm:inline" aria-hidden="true" />
        </>
      )}
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        className="flex items-center gap-2 rounded-lg border border-app-border bg-app-surface px-2.5 py-1.5 text-sm font-medium text-app-text-primary transition-colors duration-150 hover:bg-app-surface-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
      >
        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-primary text-[10px] font-semibold text-white">
          {(organizationName ?? "?").slice(0, 1).toUpperCase()}
        </span>
        {organizationName ?? "No organisation"}
        <span aria-hidden="true" className="text-app-text-muted">
          ▾
        </span>
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full z-10 mt-1.5 w-48 rounded-lg border border-app-border bg-app-surface py-1 shadow-[0_4px_12px_rgba(15,23,42,0.08)]">
          {!organizationName && (
            <Link
              href="/onboarding"
              className="block px-3 py-2 text-sm text-app-text-secondary hover:bg-app-surface-secondary"
              onClick={() => setIsOpen(false)}
            >
              Add Organisation
            </Link>
          )}
          <button
            type="button"
            onClick={handleSignOut}
            disabled={isSigningOut}
            className="block w-full px-3 py-2 text-left text-sm text-app-text-secondary hover:bg-app-surface-secondary disabled:opacity-60"
          >
            {isSigningOut ? "Signing out..." : "Log out"}
          </button>
        </div>
      )}
    </div>
  );
}
