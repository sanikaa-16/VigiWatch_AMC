/**
 * One-shot development command: runs a single health-check cycle and exits.
 * Usage: npm run check
 */
import { runHealthCheckCycle } from "./runHealthCheck.js";

const ok = await runHealthCheckCycle();
process.exit(ok ? 0 : 1);
