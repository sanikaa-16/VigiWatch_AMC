import "server-only";
import { createClient } from "@/lib/supabase/server";

export type CurrentTechnician =
  | { status: "unauthenticated" }
  | { status: "not_technician" }
  | { status: "active"; authUserId: string; technicianId: string; name: string };

/**
 * The technician-side equivalent of getCurrentUser(). Uses the RLS-scoped
 * session client only — technicians_self_read (`auth_user_id = auth.uid()`)
 * already permits a technician to read their own row, so no service-role
 * client is needed here. The ACTIVE-status check is an application-level
 * gate layered on top of that row visibility, not an RLS concern.
 */
export async function getCurrentTechnician(): Promise<CurrentTechnician> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { status: "unauthenticated" };
  }

  const { data, error } = await supabase
    .from("technicians")
    .select("id, name, status")
    .eq("auth_user_id", user.id)
    .maybeSingle();

  if (error) throw error;
  if (!data || data.status !== "ACTIVE") {
    return { status: "not_technician" };
  }

  return { status: "active", authUserId: user.id, technicianId: data.id, name: data.name };
}
