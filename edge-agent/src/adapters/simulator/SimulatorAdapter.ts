import type { RecorderAdapter } from "../RecorderAdapter.js";
import type {
  CameraDescriptor,
  CameraHealthResult,
  RecorderHealth,
  RetentionInfo,
  StorageHealth,
} from "../../types/index.js";
import { getSimulatedCameras, simulatedRecorder } from "./state.js";

const SIMULATED_LATENCY_MS = 10;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Deterministic development stand-in for a real vendor adapter. Returns data
 * shaped from adapters/simulator/state.ts — no real hardware involved.
 */
export class SimulatorAdapter implements RecorderAdapter {
  async testConnection(): Promise<boolean> {
    await delay(SIMULATED_LATENCY_MS);
    return simulatedRecorder.online;
  }

  async getRecorderHealth(): Promise<RecorderHealth> {
    await delay(SIMULATED_LATENCY_MS);
    return {
      connected: simulatedRecorder.online,
      responseTimeMs: simulatedRecorder.responseTimeMs,
      firmwareVersion: simulatedRecorder.firmwareVersion,
      raw: { simulated: true },
    };
  }

  async getCameras(): Promise<CameraDescriptor[]> {
    await delay(SIMULATED_LATENCY_MS);
    return getSimulatedCameras().map((camera) => ({
      channel: camera.channel,
      name: camera.name,
      cameraType: camera.cameraType,
    }));
  }

  async getCameraHealth(channel: number): Promise<CameraHealthResult> {
    await delay(SIMULATED_LATENCY_MS);
    const camera = getSimulatedCameras().find((c) => c.channel === channel);
    if (!camera) {
      throw new Error(`Simulator has no camera on channel ${channel}`);
    }

    return {
      channel: camera.channel,
      connectivityStatus: camera.online ? "ONLINE" : "OFFLINE",
      recordingStatus: camera.recordingEnabled ? "ENABLED" : "DISABLED",
      hasVideoSignal: camera.online && camera.hasVideoSignal,
      responseTimeMs: camera.online ? camera.responseTimeMs : 0,
      checkedAt: new Date().toISOString(),
      raw: { simulated: true },
    };
  }

  async getStorageHealth(): Promise<StorageHealth> {
    await delay(SIMULATED_LATENCY_MS);
    return { ...simulatedRecorder.storage, raw: { simulated: true } };
  }

  async getRetention(): Promise<RetentionInfo[]> {
    await delay(SIMULATED_LATENCY_MS);
    return getSimulatedCameras().map((camera) => ({
      channel: camera.channel,
      retentionDays: camera.retentionDays,
    }));
  }

  async restartCamera(channel: number): Promise<boolean> {
    await delay(SIMULATED_LATENCY_MS);
    return getSimulatedCameras().some((c) => c.channel === channel);
  }
}
