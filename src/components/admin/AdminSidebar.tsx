"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const NAV_ITEMS = [
  { label: "Dashboard", href: "/admin" },
  { label: "Organisations", href: "/admin/organisations" },
  { label: "Sites", href: "/admin/sites" },
  { label: "Technicians", href: "/admin/technicians" },
  { label: "Service", href: "/admin/service" },
  { label: "AMC Contracts", href: "/admin/amc" },
  { label: "Certificates", href: "/admin/certificates" },
] as const;

function isNavItemActive(pathname: string, href: string): boolean {
  // "/admin" itself (Dashboard) must not prefix-match every other admin route.
  if (href === "/admin") return pathname === "/admin";
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Admin sidebar navigation. Off-canvas on mobile, fixed on desktop — same pattern as the other shells. */
export function AdminSidebar() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="fixed left-4 top-4 z-30 rounded-md border border-zinc-200 bg-white p-2 text-zinc-600 shadow-sm md:hidden"
        aria-label="Open navigation"
      >
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
          <path d="M2 4.5h14M2 9h14M2 13.5h14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </button>

      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-zinc-900/30 md:hidden"
          onClick={() => setIsOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-60 shrink-0 flex-col justify-between border-r border-zinc-200 bg-white transition-transform duration-150 md:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div>
          <div className="flex items-center justify-between px-5 py-5">
            <span className="text-sm font-semibold tracking-tight text-zinc-900">VigiWatch Admin</span>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="text-zinc-400 md:hidden"
              aria-label="Close navigation"
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                <path d="M1 1l12 12M13 1L1 13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </button>
          </div>

          <nav className="flex flex-col gap-0.5 px-3">
            {NAV_ITEMS.map((item) => {
              const isActive = isNavItemActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setIsOpen(false)}
                  className={`rounded-md px-3 py-2 text-sm font-medium ${
                    isActive
                      ? "bg-zinc-100 text-zinc-900"
                      : "text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="px-3 pb-5">
          <span className="block cursor-default select-none rounded-md px-3 py-2 text-sm font-medium text-zinc-400">
            Settings
          </span>
        </div>
      </aside>
    </>
  );
}
