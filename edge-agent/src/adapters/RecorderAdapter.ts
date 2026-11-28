import type {
  CameraDescriptor,
  CameraHealthResult,
  RecorderHealth,
  RetentionInfo,
  StorageHealth,
} from "../types/index.js";

/**
 * Vendor-neutral contract every recorder integration must implement.
 * Vendor-specific request/parsing logic lives entirely inside the adapter's
 * own implementation — the health engine only ever talks to this interface.
 */
export interface RecorderAdapter {
  testConnection(): Promise<boolean>;
  getRecorderHealth(): Promise<RecorderHealth>;
  getCameras(): Promise<CameraDescriptor[]>;
  getCameraHealth(channel: number): Promise<CameraHealthResult>;
  getStorageHealth(): Promise<StorageHealth>;
  getRetention(): Promise<RetentionInfo[]>;
  restartCamera(channel: number): Promise<boolean>;
}
