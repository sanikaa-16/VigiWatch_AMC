import type { ReactNode } from "react";
import { Sidebar } from "./Sidebar";
import { OrganizationIndicator } from "@/components/shared/OrganizationIndicator";

interface AppShellProps {
  organizationName: string;
  userEmail: string | null;
  children: ReactNode;
}

/** The VigiWatch client application shell: sidebar navigation + compact top bar. */
export function AppShell({ organizationName, userEmail, children }: AppShellProps) {
  return (
    <div className="min-h-screen bg-app-bg">
      <Sidebar />
      <div className="md:pl-60">
        <header className="flex h-14 items-center justify-end border-b border-app-border bg-app-surface px-6">
          <OrganizationIndicator organizationName={organizationName} userEmail={userEmail} />
        </header>
        <main>{children}</main>
      </div>
    </div>
  );
}
