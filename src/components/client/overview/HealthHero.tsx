import type { ReactNode } from "react";
import { BuildingIcon, CameraIcon, CameraOffIcon, CheckCircleIcon, ShieldIcon } from "@/components/client/icons";
import { HealthRing } from "./HealthRing";
import { STATUS_BG_CLASSES, STATUS_CAPTIONS, STATUS_DOT_CLASSES, STATUS_LABELS, STATUS_TEXT_CLASSES } from "./statusStyles";
import type { HealthSummary } from "@/features/monitoring/types";

interface StatItemProps {
  icon: ReactNode;
  value: number;
  label: string;
  toneClassName?: string;
}

function StatItem({ icon, value, label, toneClassName = "text-app-text-primary" }: StatItemProps) {
  return (
    <div className="flex items-center gap-2">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-app-surface-secondary text-app-text-muted">
        {icon}
      </span>
      <div>
        <p className={`text-base font-semibold leading-none ${toneClassName}`}>{value}</p>
        <p className="mt-1 text-xs text-app-text-muted">{label}</p>
      </div>
    </div>
  );
}

interface HealthHeroProps {
  summary: HealthSummary;
  siteCount: number;
  offlineCameras: number;
}

/**
 * The Overview page's hero section — real getCameras()/getOpenIncidents()/
 * getSites() data (computeHealthSummary() plus two simple derived counts,
 * see the page component), no new query. Deliberately not the shared
 * components/client/HealthSummary (that component also renders on
 * /sites/[siteId] and /technician/sites/[siteId], out of scope for this
 * redesign), so this is a new, Overview-only presentation of the same data.
 */
export function HealthHero({ summary, siteCount, offlineCameras }: HealthHeroProps) {
  const { totalCameras, operationalCameras, overallStatus } = summary;
  const percentage = totalCameras > 0 ? Math.round((operationalCameras / totalCameras) * 100) : 100;

  return (
    <section className="rounded-2xl border border-app-border border-l-[3px] border-l-brand-primary bg-app-surface px-6 py-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] sm:px-8 sm:py-7">
      <div className="flex items-center gap-2 text-brand-primary">
        <ShieldIcon className="h-4 w-4" />
        <span className="text-xs font-semibold tracking-wide uppercase">CCTV Health</span>
      </div>

      <div className="mt-5 flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:gap-10">
          <div>
            <p className="text-[40px] leading-none font-bold tracking-tight text-app-text-primary sm:text-[44px]">
              {operationalCameras}
              <span className="text-brand-primary"> / {totalCameras}</span>
            </p>
            <p className="mt-2 text-sm text-app-text-secondary">cameras operational</p>
          </div>

          <HealthRing percentage={percentage} status={overallStatus} />

          <div className="grid grid-cols-2 gap-x-6 gap-y-4 sm:flex sm:flex-wrap sm:gap-x-7">
            <StatItem icon={<BuildingIcon className="h-4 w-4" />} value={siteCount} label="Sites" />
            <StatItem icon={<CameraIcon className="h-4 w-4" />} value={totalCameras} label="Total cameras" />
            <StatItem
              icon={<CheckCircleIcon className="h-4 w-4" />}
              value={operationalCameras}
              label="Operational"
              toneClassName="text-status-healthy"
            />
            <StatItem
              icon={<CameraOffIcon className="h-4 w-4" />}
              value={offlineCameras}
              label="Offline"
              toneClassName={offlineCameras > 0 ? "text-status-critical" : "text-app-text-primary"}
            />
          </div>
        </div>

        <div className="flex shrink-0 flex-col items-start gap-1.5 lg:items-end">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${STATUS_BG_CLASSES[overallStatus]} ${STATUS_TEXT_CLASSES[overallStatus]}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT_CLASSES[overallStatus]}`} aria-hidden="true" />
            {STATUS_LABELS[overallStatus]}
          </span>
          <p className="text-xs text-app-text-muted">{STATUS_CAPTIONS[overallStatus]}</p>
        </div>
      </div>
    </section>
  );
}
