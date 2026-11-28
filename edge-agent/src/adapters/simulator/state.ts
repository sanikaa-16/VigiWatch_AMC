import type { CameraType } from "../../types/index.js";

export interface SimulatedCameraFixture {
  channel: number;
  name: string;
  cameraType: CameraType;
  online: boolean;
  hasVideoSignal: boolean;
  recordingEnabled: boolean;
  retentionDays: number;
  responseTimeMs: number;
}

/**
 * Edit this fixture directly to exercise different health-engine code paths
 * during development — e.g. flip a camera's `online` flag, or add/remove
 * entries. Each row below is deliberately set up to trigger one of the four
 * supported incident types (plus one healthy camera) on a fresh run.
 */
export const simulatedRecorder = {
  online: true,
  responseTimeMs: 42,
  firmwareVersion: "SIM-1.0.0",
  storage: {
    totalGb: 4000,
    usedGb: 1680,
    usedPercent: 42,
    healthy: true,
  },
};

const DEFAULT_CAMERAS: SimulatedCameraFixture[] = [
  {
    channel: 1,
    name: "Front Entrance",
    cameraType: "IP",
    online: true,
    hasVideoSignal: true,
    recordingEnabled: true,
    retentionDays: 30,
    responseTimeMs: 38,
  },
  {
    channel: 2,
    name: "Loading Dock",
    cameraType: "IP",
    online: true,
    hasVideoSignal: true,
    recordingEnabled: false, // -> RECORDING_DISABLED
    retentionDays: 30,
    responseTimeMs: 45,
  },
  {
    channel: 3,
    name: "Warehouse Floor",
    cameraType: "IP",
    online: false, // -> CAMERA_OFFLINE
    hasVideoSignal: false,
    recordingEnabled: true,
    retentionDays: 30,
    responseTimeMs: 0,
  },
  {
    channel: 4,
    name: "Parking Lot",
    cameraType: "ANALOG",
    online: true,
    hasVideoSignal: true,
    recordingEnabled: true,
    retentionDays: 3, // -> LOW_RETENTION
    responseTimeMs: 52,
  },
  {
    channel: 5,
    name: "Server Room",
    cameraType: "IP",
    online: true,
    hasVideoSignal: false, // -> NO_VIDEO_SIGNAL
    recordingEnabled: true,
    retentionDays: 30,
    responseTimeMs: 40,
  },
];

/**
 * Returns the active camera fixture set. Set SIMULATOR_FORCE_ALL_ONLINE=true
 * to quickly test the "all healthy" / incident-recovery path without editing
 * the fixture above.
 */
export function getSimulatedCameras(): SimulatedCameraFixture[] {
  if (process.env.SIMULATOR_FORCE_ALL_ONLINE === "true") {
    return DEFAULT_CAMERAS.map((camera) => ({
      ...camera,
      online: true,
      hasVideoSignal: true,
      recordingEnabled: true,
      retentionDays: Math.max(camera.retentionDays, 30),
    }));
  }

  return DEFAULT_CAMERAS;
}
