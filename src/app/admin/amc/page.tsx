import { redirect } from "next/navigation";
import { getCurrentAdmin } from "@/lib/auth/currentAdmin";
import { AdminAppShell } from "@/components/admin/AdminAppShell";

export default async function AdminAmcPage() {
  const admin = await getCurrentAdmin();

  if (admin.status === "unauthenticated" || admin.status === "not_admin") {
    redirect("/admin/login");
  }

  return (
    <AdminAppShell adminEmail={admin.email ?? "Admin"}>
      <div className="mx-auto max-w-3xl px-6 py-10">
        <h1 className="text-xl font-semibold text-zinc-900">AMC Contracts</h1>
        <p className="mt-2 text-sm text-zinc-500">Contract and SLA management is coming soon.</p>
      </div>
    </AdminAppShell>
  );
}
