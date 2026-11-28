import { notFound, redirect } from "next/navigation";
import { getCurrentAdmin } from "@/lib/auth/currentAdmin";
import { getSiteDetail } from "@/features/admin/sites/queries";
import { AdminAppShell } from "@/components/admin/AdminAppShell";
import { SiteForm } from "@/components/admin/SiteForm";

export default async function EditSitePage(props: PageProps<"/admin/sites/[siteId]/edit">) {
  const admin = await getCurrentAdmin();
  if (admin.status === "unauthenticated" || admin.status === "not_admin") {
    redirect("/admin/login");
  }

  const { siteId } = await props.params;
  const site = await getSiteDetail(siteId);
  if (!site) {
    notFound();
  }

  return (
    <AdminAppShell adminEmail={admin.email ?? "Admin"}>
      <div className="mx-auto max-w-xl px-6 py-10">
        <h1 className="text-xl font-semibold text-zinc-900">Edit Site</h1>
        <p className="mt-1 text-sm text-zinc-500">{site.name}</p>

        <div className="mt-6">
          <SiteForm
            mode="edit"
            siteId={site.id}
            organizationName={site.organizationName}
            initialValues={{
              name: site.name,
              code: site.code,
              addressLine1: site.addressLine1 ?? "",
              addressLine2: site.addressLine2 ?? "",
              city: site.city ?? "",
              state: site.state ?? "",
              postalCode: site.postalCode ?? "",
              country: site.country,
              timezone: site.timezone,
              status: site.status,
            }}
          />
        </div>
      </div>
    </AdminAppShell>
  );
}
