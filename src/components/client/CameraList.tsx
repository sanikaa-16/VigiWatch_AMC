import { formatRelativeTime } from "@/lib/utils/time";
import { CONNECTIVITY_STATUS_LABELS, MIN_RETENTION_DAYS, RECORDING_STATUS_LABELS } from "@/features/monitoring/labels";
import type { CameraRow } from "@/features/monitoring/types";

export function CameraList({ cameras }: { cameras: CameraRow[] }) {
  return (
    <ul className="divide-y divide-zinc-200 rounded-lg border border-zinc-200 bg-white">
      {cameras.map((camera) => {
        const isLowRetention = camera.retention_days < MIN_RETENTION_DAYS;

        return (
          <li key={camera.id} className="px-5 py-4">
            <p className="text-sm font-medium text-zinc-900">{camera.name}</p>
            {camera.location && <p className="text-sm text-zinc-500">{camera.location}</p>}
            <p className="mt-1 text-xs text-zinc-500">
              {CONNECTIVITY_STATUS_LABELS[camera.connectivity_status]}
              {" · "}
              {RECORDING_STATUS_LABELS[camera.recording_status]}
              {" · "}
              {isLowRetention ? (
                <span className="text-amber-700">
                  Retention: {camera.retention_days} day{camera.retention_days === 1 ? "" : "s"} — below requirement
                </span>
              ) : (
                <>
                  Retention: {camera.retention_days} day{camera.retention_days === 1 ? "" : "s"}
                </>
              )}
              {" · "}
              {camera.last_seen_at ? `Last seen ${formatRelativeTime(camera.last_seen_at)}` : "Not yet checked"}
            </p>
          </li>
        );
      })}
    </ul>
  );
}
