import { redirect } from "next/navigation";
import { getCurrentAdmin } from "@/lib/auth/currentAdmin";
import { getOrganizationOptions } from "@/features/admin/sites/queries";
import { AdminAppShell } from "@/components/admin/AdminAppShell";
import { SiteForm } from "@/components/admin/SiteForm";

export default async function NewSitePage() {
  const admin = await getCurrentAdmin();
  if (admin.status === "unauthenticated" || admin.status === "not_admin") {
    redirect("/admin/login");
  }

  const organizationOptions = await getOrganizationOptions();

  return (
    <AdminAppShell adminEmail={admin.email ?? "Admin"}>
      <div className="mx-auto max-w-xl px-6 py-10">
        <h1 className="text-xl font-semibold text-zinc-900">Create Site</h1>
        <p className="mt-1 text-sm text-zinc-500">Cameras and technician assignments are added afterwards.</p>

        <div className="mt-6">
          <SiteForm mode="create" organizationOptions={organizationOptions} />
        </div>
      </div>
    </AdminAppShell>
  );
}
