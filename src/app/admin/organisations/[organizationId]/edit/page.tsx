import { notFound, redirect } from "next/navigation";
import { getCurrentAdmin } from "@/lib/auth/currentAdmin";
import { getOrganizationById } from "@/features/admin/organizations/queries";
import { AdminAppShell } from "@/components/admin/AdminAppShell";
import { OrganizationForm } from "@/components/admin/OrganizationForm";

export default async function EditOrganisationPage(props: PageProps<"/admin/organisations/[organizationId]/edit">) {
  const admin = await getCurrentAdmin();
  if (admin.status === "unauthenticated" || admin.status === "not_admin") {
    redirect("/admin/login");
  }

  const { organizationId } = await props.params;
  const organization = await getOrganizationById(organizationId);
  if (!organization) {
    notFound();
  }

  return (
    <AdminAppShell adminEmail={admin.email ?? "Admin"}>
      <div className="mx-auto max-w-xl px-6 py-10">
        <h1 className="text-xl font-semibold text-zinc-900">Edit Organisation</h1>
        <p className="mt-1 text-sm text-zinc-500">{organization.name}</p>

        <div className="mt-6">
          <OrganizationForm
            mode="edit"
            organizationId={organization.id}
            initialValues={{
              name: organization.name,
              code: organization.code,
              industry: organization.industry ?? "",
              status: organization.status,
            }}
          />
        </div>
      </div>
    </AdminAppShell>
  );
}
