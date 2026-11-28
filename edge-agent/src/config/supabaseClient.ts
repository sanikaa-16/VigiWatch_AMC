import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { loadConfig } from "./env.js";

let cachedClient: SupabaseClient | null = null;

/**
 * The edge agent is trusted infrastructure running inside the customer's
 * network, so it authenticates with the Supabase service-role key. This
 * client must never be reachable from browser/client code.
 */
export function getSupabaseClient(): SupabaseClient {
  if (cachedClient) return cachedClient;

  const config = loadConfig();
  cachedClient = createClient(config.supabaseUrl, config.supabaseServiceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  return cachedClient;
}
