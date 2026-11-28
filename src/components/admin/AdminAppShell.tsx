import type { ReactNode } from "react";
import { AdminSidebar } from "./AdminSidebar";
import { AdminUserMenu } from "./AdminUserMenu";

interface AdminAppShellProps {
  adminEmail: string;
  children: ReactNode;
}

/** The admin application shell: Dashboard + section nav + compact top bar. */
export function AdminAppShell({ adminEmail, children }: AdminAppShellProps) {
  return (
    <div className="min-h-screen bg-zinc-50">
      <AdminSidebar />
      <div className="md:pl-60">
        <header className="flex items-center justify-end border-b border-zinc-200 bg-white px-6 py-3">
          <AdminUserMenu email={adminEmail} />
        </header>
        <main>{children}</main>
      </div>
    </div>
  );
}
