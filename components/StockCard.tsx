"use client";
import type { Gap, Stock } from "@/lib/types";
import ClockDial from "./ClockDial";
import { Card, cn } from "./ui";

export function GapBadge({ gap, compact }: { gap: Gap; compact?: boolean }) {
  if (gap === "value_ahead")
    return <span className="whitespace-nowrap rounded-full bg-accent px-2 py-0.5 text-micro font-medium text-white">{compact ? "Value ahead" : "Value ahead of price"}</span>;
  if (gap === "price_ahead")
    return <span className="whitespace-nowrap rounded-full bg-black/5 px-2 py-0.5 text-meta text-muted">{compact ? "Price ahead" : "Price ahead of value"}</span>;
  return <span className="whitespace-nowrap rounded-full bg-black/5 px-2 py-0.5 text-meta text-muted">In step</span>;
}

export default function StockCard({ s, held, onClick }: { s: Stock; held: boolean; onClick: () => void }) {
  return (
    <Card onClick={onClick} className={cn("fade-in p-4", s.gap === "value_ahead" && "ring-1 ring-accent/30")}>
      {/* Spans only: the card renders as a <button>, which may contain phrasing content only. */}
      <span className="flex items-start justify-between gap-3">
        <span className="min-w-0">
          <span className="flex items-center gap-2">
            <span className="num text-lead font-medium">{s.ticker}</span>
            {held && <span className="rounded border border-line px-1.5 text-micro text-muted">Held</span>}
          </span>
          <span className="block truncate text-small text-muted">{s.name}</span>
          <span className="mt-2 flex items-baseline gap-2">
            <span className="num text-base">${s.price.toFixed(2)}</span>
            <span className={cn("num text-xs", s.change1d >= 0 ? "text-act" : "text-block")}>
              {s.change1d >= 0 ? "+" : ""}{s.change1d.toFixed(2)}%
            </span>
          </span>
        </span>
        <ClockDial value={s.valueClock.phase} price={s.priceClock.phase} />
      </span>
      <span className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-3 text-label">
        <span className="whitespace-nowrap text-muted">
          Business <b className="font-medium text-accent">{s.valueClock.phaseName}</b>, market <b className="font-medium text-ink/70">{s.priceClock.phaseName}</b>
        </span>
        <GapBadge gap={s.gap} compact />
      </span>
    </Card>
  );
}
