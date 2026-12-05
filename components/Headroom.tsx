"use client";
import type { PortfolioView } from "@/lib/api";
import type { Mandate } from "@/lib/types";
import { cn } from "./ui";

type Meter = { label: string; detail: string; value: number; limit: number };

// Tracks run 8% past the limit so a breach is visible rather than clipped at 100%.
const OVERSHOOT = 1.08;

export function headroomMeters(m: Mandate, p: PortfolioView): Meter[] {
  const largest = [...p.holdings].sort((a, b) => b.weightPct - a.weightPct)[0];
  const deepest = [...p.holdings].sort((a, b) => b.drawdownPct - a.drawdownPct)[0];
  const [topSector, topSectorPct] = Object.entries(p.sectorExposure).sort((a, b) => b[1] - a[1])[0] ?? ["", 0];
  return [
    { label: "Largest position", detail: largest?.ticker ?? "", value: largest?.weightPct ?? 0, limit: m.maxPositionPct },
    { label: "Largest sector", detail: topSector, value: topSectorPct, limit: m.maxSectorPct },
    { label: "Deepest drawdown", detail: deepest?.ticker ?? "", value: deepest?.drawdownPct ?? 0, limit: m.reviewDrawdownPct },
  ];
}

export function HeadroomMeter({ m }: { m: Meter }) {
  const ratio = m.limit ? Math.min(OVERSHOOT, m.value / m.limit) : 0;
  const tone = ratio >= 1 ? "bg-block" : ratio >= 0.85 ? "bg-need" : "bg-accent";
  const room = Math.max(0, m.limit - m.value);
  const fmt = (v: number) => v.toFixed(v % 1 ? 1 : 0);
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-small">
        <span className="min-w-0 truncate">
          {m.label}{m.detail && <span className="ml-1.5 text-muted">{m.detail}</span>}
        </span>
        <span className="num shrink-0 text-muted"><b className="font-semibold text-ink">{fmt(m.value)}%</b> of {m.limit}%</span>
      </div>
      <div role="meter" aria-label={m.label} aria-valuemin={0} aria-valuemax={m.limit} aria-valuenow={m.value}
        className="relative mt-2 h-1.5 rounded-full bg-black/[0.06]">
        <div className={cn("grow absolute inset-y-0 left-0 rounded-full", tone)} style={{ width: `${Math.max(1.5, (ratio / OVERSHOOT) * 100)}%` }} />
        <span aria-hidden className="absolute -top-1 h-3.5 w-px bg-ink/40" style={{ left: `${100 / OVERSHOOT}%` }} />
      </div>
      <p className={cn("mt-1.5 text-caption", ratio >= 0.85 ? "text-need" : "text-muted")}>
        {ratio >= 1 ? "At or past the limit" : `${fmt(room)} point${room === 1 ? "" : "s"} of room`}
      </p>
    </div>
  );
}
