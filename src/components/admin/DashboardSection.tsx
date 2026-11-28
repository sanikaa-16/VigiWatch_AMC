import Link from "next/link";

interface Metric {
  label: string;
  value: number;
  emphasis?: boolean;
}

interface DashboardSectionProps {
  title: string;
  href: string;
  metrics: Metric[];
}

/** One compact, clickable row per operational area — deliberately not an oversized stat card. */
export function DashboardSection({ title, href, metrics }: DashboardSectionProps) {
  return (
    <Link
      href={href}
      className="flex items-center justify-between gap-4 rounded-lg border border-zinc-200 bg-white px-5 py-4 hover:bg-zinc-50"
    >
      <p className="text-sm font-medium text-zinc-900">{title}</p>
      <div className="flex flex-wrap items-baseline justify-end gap-x-5 gap-y-1">
        {metrics.map((metric) => (
          <div key={metric.label} className="flex items-baseline gap-1.5">
            <span
              className={`text-base font-semibold ${metric.emphasis ? "text-amber-700" : "text-zinc-900"}`}
            >
              {metric.value}
            </span>
            <span className="text-xs text-zinc-500">{metric.label}</span>
          </div>
        ))}
      </div>
    </Link>
  );
}
