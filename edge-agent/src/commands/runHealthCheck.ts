import { runHealthCheck } from "../health/healthEngine.js";
import { logger, serializeError } from "../utils/logger.js";

/**
 * Runs one health-check cycle and never throws — used by both the one-shot
 * `npm run check` command and the continuous scheduler. Returns whether the
 * cycle completed without a fatal (setup-level) error.
 */
export async function runHealthCheckCycle(): Promise<boolean> {
  const startedAt = Date.now();
  try {
    const summary = await runHealthCheck();
    logger.info("health_check.cycle_completed", {
      durationMs: Date.now() - startedAt,
      ...summary,
    });
    return true;
  } catch (error) {
    logger.error("health_check.cycle_failed", {
      durationMs: Date.now() - startedAt,
      error: serializeError(error),
    });
    return false;
  }
}
