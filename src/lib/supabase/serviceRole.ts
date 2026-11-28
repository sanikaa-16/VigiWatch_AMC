import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let cachedClient: SupabaseClient | null = null;

/**
 * Full-privilege server-only Supabase client (bypasses RLS). Use only for
 * narrowly-scoped, trusted server operations — resolving the current user's
 * organisation membership, validating an organisation code, and assigning
 * membership during onboarding. Never import this into a Client Component;
 * the `server-only` import makes doing so a build-time error.
 */
export function getServiceRoleClient(): SupabaseClient {
  if (cachedClient) return cachedClient;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  }

  cachedClient = createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  return cachedClient;
}
