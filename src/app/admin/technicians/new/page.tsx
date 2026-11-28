import { redirect } from "next/navigation";
import { getCurrentAdmin } from "@/lib/auth/currentAdmin";
import { AdminAppShell } from "@/components/admin/AdminAppShell";
import { TechnicianCreateForm } from "@/components/admin/TechnicianCreateForm";

export default async function NewTechnicianPage() {
  const admin = await getCurrentAdmin();
  if (admin.status === "unauthenticated" || admin.status === "not_admin") {
    redirect("/admin/login");
  }

  return (
    <AdminAppShell adminEmail={admin.email ?? "Admin"}>
      <div className="mx-auto max-w-xl px-6 py-10">
        <h1 className="text-xl font-semibold text-zinc-900">Create Technician</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Creates their login and sends an email invitation to set up a password. Site assignments are added
          afterwards.
        </p>

        <div className="mt-6">
          <TechnicianCreateForm />
        </div>
      </div>
    </AdminAppShell>
  );
}
