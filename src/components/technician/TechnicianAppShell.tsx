import type { ReactNode } from "react";
import { TechnicianSidebar } from "./TechnicianSidebar";
import { TechnicianUserMenu } from "./TechnicianUserMenu";

interface TechnicianAppShellProps {
  technicianName: string;
  children: ReactNode;
}

/** The technician application shell: My Jobs / Sites / Activity nav + compact top bar. No client org admin here. */
export function TechnicianAppShell({ technicianName, children }: TechnicianAppShellProps) {
  return (
    <div className="min-h-screen bg-zinc-50">
      <TechnicianSidebar />
      <div className="md:pl-60">
        <header className="flex items-center justify-end border-b border-zinc-200 bg-white px-6 py-3">
          <TechnicianUserMenu name={technicianName} />
        </header>
        <main>{children}</main>
      </div>
    </div>
  );
}
