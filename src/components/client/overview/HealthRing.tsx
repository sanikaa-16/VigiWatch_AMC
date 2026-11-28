import type { OverallStatus } from "@/features/monitoring/types";

const RING_STROKE_CLASSES: Record<OverallStatus, string> = {
  HEALTHY: "stroke-status-healthy",
  NEEDS_ATTENTION: "stroke-status-warning",
  CRITICAL: "stroke-status-critical",
};

const RING_TEXT_CLASSES: Record<OverallStatus, string> = {
  HEALTHY: "text-status-healthy",
  NEEDS_ATTENTION: "text-status-warning",
  CRITICAL: "text-status-critical",
};

interface HealthRingProps {
  percentage: number;
  status: OverallStatus;
  size?: number;
}

/** Compact circular health indicator — subtle, not a "gaming dashboard" gauge. */
export function HealthRing({ percentage, status, size = 104 }: HealthRingProps) {
  const stroke = 8;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, percentage));
  const offset = circumference * (1 - clamped / 100);

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" strokeWidth={stroke} className="stroke-app-surface-secondary" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className={`transition-[stroke-dashoffset] duration-500 ${RING_STROKE_CLASSES[status]}`}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={`text-xl font-bold leading-none ${RING_TEXT_CLASSES[status]}`}>{clamped}%</span>
        <span className="mt-1 text-center text-[10px] font-medium leading-tight text-app-text-muted">
          System
          <br />
          health
        </span>
      </div>
    </div>
  );
}
