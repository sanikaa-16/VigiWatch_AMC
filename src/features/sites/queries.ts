import { createClient } from "@/lib/supabase/server";
import type { SiteRow } from "./types";

/** All sites visible to the current session, RLS-scoped to their organisation. */
export async function getSites(): Promise<SiteRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("sites")
    .select("id, name, city, state")
    .order("name", { ascending: true });

  if (error) throw error;
  return (data ?? []) as SiteRow[];
}

/**
 * A single site by id, RLS-scoped. Returns null both when the site doesn't
 * exist and when it belongs to another organisation — RLS makes these
 * indistinguishable on purpose, and callers must not try to tell them apart
 * (see the security note in src/app/(client)/sites/[siteId]/page.tsx).
 */
export async function getSiteById(siteId: string): Promise<SiteRow | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("sites")
    .select("id, name, city, state")
    .eq("id", siteId)
    .maybeSingle();

  if (error) throw error;
  return data as SiteRow | null;
}
