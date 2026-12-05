"use client";
import type { Gap, Stock } from "@/lib/types";
import ClockDial from "./ClockDial";
import { Card, cn } from "./ui";

export function GapBadge({ gap, compact }: { gap: Gap; compact?: boolean }) {
  if (gap === "value_ahead")
    return <span className="whitespace-nowrap rounded-full bg-accent px-2 py-0.5 text-[11px] font-medium text-white">{compact ? "Value ahead" : "Value ahead of price"}</span>;
  if (gap === "price_ahead")
    return <span className="whitespace-nowrap rounded-full bg-black/5 px-2 py-0.5 text-[11px] font-medium text-muted">{compact ? "Price ahead" : "Price ahead of value"}</span>;
  return <span className="whitespace-nowrap rounded-full bg-black/5 px-2 py-0.5 text-[11px] font-medium text-muted">In step</span>;
}

export default function StockCard({ s, held, onClick }: { s: Stock; held: boolean; onClick: () => void }) {
  return (
    <Card onClick={onClick} className={cn("fade-in p-4", s.gap === "value_ahead" && "ring-1 ring-accent/30")}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="num text-[15px] font-medium">{s.ticker}</span>
            {held && <span className="rounded border border-line px-1.5 text-[10px] text-muted">HELD</span>}
          </div>
          <p className="truncate text-[13px] text-muted">{s.name}</p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="num text-base">${s.price.toFixed(2)}</span>
            <span className={cn("num text-xs", s.change1d >= 0 ? "text-act" : "text-block")}>
              {s.change1d >= 0 ? "+" : ""}{s.change1d.toFixed(2)}%
            </span>
          </div>
        </div>
        <ClockDial value={s.valueClock.phase} price={s.priceClock.phase} />
      </div>
      <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-3 text-[12px]">
        <span className="whitespace-nowrap text-muted">
          Value <b className="font-medium text-accent">P{s.valueClock.phase}</b> · Price <b className="font-medium text-ink/70">P{s.priceClock.phase}</b>
        </span>
        <GapBadge gap={s.gap} compact />
      </div>
    </Card>
  );
}
