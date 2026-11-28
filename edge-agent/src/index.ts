/**
 * VigiWatch Edge Agent entry point — continuous monitoring mode.
 *
 * This process runs locally inside a customer's network. It discovers and
 * talks to CCTV/DVR/NVR hardware via vendor-specific adapters, normalizes
 * health data through the health engine, and writes results to Supabase.
 *
 * For a single manual health-check cycle, use `npm run check` instead.
 */
import { loadConfig } from "./config/env.js";
import { startScheduler } from "./scheduler.js";
import { logger } from "./utils/logger.js";

function main(): void {
  const config = loadConfig();
  logger.info("agent.startup", {
    edgeDeviceId: config.edgeDeviceId,
    checkIntervalMinutes: config.checkIntervalMinutes,
  });
  startScheduler(config.checkIntervalMinutes);
}

main();
