import { notFound, redirect } from "next/navigation";
import { getCurrentAdmin } from "@/lib/auth/currentAdmin";
import { getTechnicianDetail } from "@/features/admin/technicians/queries";
import { AdminAppShell } from "@/components/admin/AdminAppShell";
import { TechnicianForm } from "@/components/admin/TechnicianForm";

export default async function EditTechnicianPage(props: PageProps<"/admin/technicians/[technicianId]/edit">) {
  const admin = await getCurrentAdmin();
  if (admin.status === "unauthenticated" || admin.status === "not_admin") {
    redirect("/admin/login");
  }

  const { technicianId } = await props.params;
  const technician = await getTechnicianDetail(technicianId);
  if (!technician) {
    notFound();
  }

  return (
    <AdminAppShell adminEmail={admin.email ?? "Admin"}>
      <div className="mx-auto max-w-xl px-6 py-10">
        <h1 className="text-xl font-semibold text-zinc-900">Edit Technician</h1>
        <p className="mt-1 text-sm text-zinc-500">{technician.name}</p>

        <div className="mt-6">
          <TechnicianForm
            technicianId={technician.id}
            initialValues={{
              name: technician.name,
              employeeCode: technician.employeeCode,
              specialization: technician.specialization ?? "",
              status: technician.status,
            }}
          />
        </div>
      </div>
    </AdminAppShell>
  );
}
