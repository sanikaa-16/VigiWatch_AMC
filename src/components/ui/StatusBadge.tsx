export type Status = "HEALTHY" | "NEEDS_ATTENTION" | "CRITICAL";

const STATUS_STYLES: Record<Status, { label: string; dot: string; text: string }> = {
  HEALTHY: { label: "Healthy", dot: "bg-emerald-600", text: "text-emerald-700" },
  NEEDS_ATTENTION: { label: "Needs attention", dot: "bg-amber-600", text: "text-amber-700" },
  CRITICAL: { label: "Critical", dot: "bg-red-600", text: "text-red-700" },
};

/** Restrained status indicator — reused everywhere status is shown, so colors stay consistent. */
export function StatusBadge({ status }: { status: Status }) {
  const style = STATUS_STYLES[status];
  return (
    <span className={`inline-flex items-center gap-1.5 text-sm font-medium ${style.text}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} aria-hidden="true" />
      {style.label}
    </span>
  );
}
