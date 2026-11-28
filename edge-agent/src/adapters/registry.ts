import type { RecorderAdapter } from "./RecorderAdapter.js";
import { SimulatorAdapter } from "./simulator/index.js";

/**
 * Resolves a recorder's `driver_type` column to a concrete adapter.
 * Only "simulator" is implemented in this development slice — real vendor
 * adapters (hikvision/dahua/uniview/onvif) are scaffolded but not wired up.
 */
export function getAdapter(driverType: string): RecorderAdapter {
  switch (driverType.toLowerCase()) {
    case "simulator":
      return new SimulatorAdapter();
    default:
      throw new Error(
        `No adapter implemented for driver_type "${driverType}". ` +
          `Only "simulator" is implemented in this development slice.`
      );
  }
}
