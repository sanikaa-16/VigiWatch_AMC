/** Formats an ISO timestamp as a short, human relative time (e.g. "32 minutes ago"). */
export function formatRelativeTime(iso: string): string {
  const then = new Date(iso).getTime();
  const diffMs = Math.max(0, Date.now() - then);
  const minutes = Math.round(diffMs / 60_000);

  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;

  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;

  const days = Math.round(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}

/** Formats an ISO timestamp as a short, absolute date (e.g. "14 Sep 2026"). */
export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

/** Formats an ISO timestamp as a 24-hour time (e.g. "14:30"). */
export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

/** Formats a scheduled window as "14 Sep 2026, 10:00–12:00". */
export function formatScheduledWindow(startIso: string, endIso: string | null): string {
  const datePart = formatDate(startIso);
  const startPart = formatTime(startIso);
  if (!endIso) return `${datePart}, ${startPart}`;
  return `${datePart}, ${startPart}–${formatTime(endIso)}`;
}

/** Time-of-day greeting ("Good morning" / "Good afternoon" / "Good evening"). */
export function getGreeting(now: Date = new Date()): string {
  const hour = now.getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}
