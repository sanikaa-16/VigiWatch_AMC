"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { BuildingIcon, FileIcon, HelpCircleIcon, HomeIcon, LogOutIcon, WrenchIcon } from "./icons";

const NAV_ITEMS = [
  { label: "Overview", href: "/overview", enabled: true, icon: HomeIcon },
  { label: "Sites", href: "/sites", enabled: true, icon: BuildingIcon },
  { label: "Service", href: "/service", enabled: true, icon: WrenchIcon },
  { label: "Certificates", href: "/certificates", enabled: false, icon: FileIcon },
] as const;

/** Sidebar navigation. Off-canvas on mobile (toggled by the button below), fixed on desktop. */
export function Sidebar() {
  const pathname = usePathname();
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
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="fixed left-4 top-4 z-30 rounded-lg border border-app-border bg-app-surface p-2 text-app-text-secondary shadow-[0_1px_2px_rgba(15,23,42,0.04)] md:hidden"
        aria-label="Open navigation"
      >
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
          <path d="M2 4.5h14M2 9h14M2 13.5h14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </button>

      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/30 md:hidden"
          onClick={() => setIsOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-60 shrink-0 flex-col border-r border-app-border bg-app-surface transition-transform duration-200 md:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-start justify-between gap-2 border-b border-app-border-subtle px-5 py-5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-primary text-sm font-bold text-white">
              V
            </span>
            <div className="leading-tight">
              <p className="text-[15px] font-bold tracking-tight text-app-text-primary">VigiWatch</p>
              <p className="text-[11px] text-app-text-muted">By Vigilant Technologies</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            className="text-app-text-muted md:hidden"
            aria-label="Close navigation"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
              <path d="M1 1l12 12M13 1L1 13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <nav className="flex flex-1 flex-col gap-1 px-3 py-5">
          {NAV_ITEMS.map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return item.enabled ? (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setIsOpen(false)}
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary ${
                  isActive
                    ? "bg-brand-primary-light text-brand-primary"
                    : "text-app-text-secondary hover:bg-app-bg hover:text-app-text-primary"
                }`}
              >
                <Icon className="h-4.5 w-4.5 shrink-0" />
                {item.label}
              </Link>
            ) : (
              <span
                key={item.href}
                className="flex cursor-default select-none items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-app-text-tertiary"
              >
                <Icon className="h-4.5 w-4.5 shrink-0" />
                {item.label}
              </span>
            );
          })}
        </nav>

        <div className="flex flex-col gap-1 border-t border-app-border-subtle px-3 py-4">
          <span className="flex cursor-default select-none items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-app-text-secondary">
            <HelpCircleIcon className="h-4.5 w-4.5 shrink-0" />
            Help &amp; Support
          </span>
          <button
            type="button"
            onClick={handleSignOut}
            disabled={isSigningOut}
            className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-app-text-secondary transition-colors duration-150 hover:bg-app-bg hover:text-app-text-primary disabled:opacity-60"
          >
            <LogOutIcon className="h-4.5 w-4.5 shrink-0" />
            {isSigningOut ? "Signing out..." : "Log out"}
          </button>
        </div>
      </aside>
    </>
  );
}
