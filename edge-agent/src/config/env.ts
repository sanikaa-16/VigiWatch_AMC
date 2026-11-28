import { config as loadDotenv } from "dotenv";

loadDotenv();

export interface EdgeAgentConfig {
  supabaseUrl: string;
  supabaseServiceRoleKey: string;
  edgeDeviceId: string;
  checkIntervalMinutes: number;
}

const DEFAULT_CHECK_INTERVAL_MINUTES = 15;

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value || value.trim() === "") {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function parseCheckIntervalMinutes(raw: string | undefined): number {
  if (!raw) return DEFAULT_CHECK_INTERVAL_MINUTES;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new Error(
      `CHECK_INTERVAL_MINUTES must be a positive number, got "${raw}"`
    );
  }
  return parsed;
}

let cachedConfig: EdgeAgentConfig | null = null;

/** Loads and validates required environment variables. Never logs their values. */
export function loadConfig(): EdgeAgentConfig {
  if (cachedConfig) return cachedConfig;

  cachedConfig = {
    supabaseUrl: requireEnv("SUPABASE_URL"),
    supabaseServiceRoleKey: requireEnv("SUPABASE_SERVICE_ROLE_KEY"),
    edgeDeviceId: requireEnv("EDGE_DEVICE_ID"),
    checkIntervalMinutes: parseCheckIntervalMinutes(
      process.env.CHECK_INTERVAL_MINUTES
    ),
  };

  return cachedConfig;
}
