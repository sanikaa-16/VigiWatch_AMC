import { redirect } from "next/navigation";
import { getCurrentAdmin } from "@/lib/auth/currentAdmin";
import { AdminAppShell } from "@/components/admin/AdminAppShell";
import { OrganizationForm } from "@/components/admin/OrganizationForm";

export default async function NewOrganisationPage() {
  const admin = await getCurrentAdmin();
  if (admin.status === "unauthenticated" || admin.status === "not_admin") {
    redirect("/admin/login");
  }

  return (
    <AdminAppShell adminEmail={admin.email ?? "Admin"}>
      <div className="mx-auto max-w-xl px-6 py-10">
        <h1 className="text-xl font-semibold text-zinc-900">Create Organisation</h1>
        <p className="mt-1 text-sm text-zinc-500">Sites and client users are added to it afterwards.</p>

        <div className="mt-6">
          <OrganizationForm mode="create" />
        </div>
      </div>
    </AdminAppShell>
  );
}
