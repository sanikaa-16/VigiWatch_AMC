import { runHealthCheckCycle } from "./commands/runHealthCheck.js";
import { logger } from "./utils/logger.js";

/** Runs a health-check cycle immediately, then repeats every intervalMinutes. */
export function startScheduler(intervalMinutes: number): void {
  const intervalMs = intervalMinutes * 60_000;
  logger.info("scheduler.started", { intervalMinutes });

  const tick = (): void => {
    void runHealthCheckCycle();
  };

  tick();
  setInterval(tick, intervalMs);
}
