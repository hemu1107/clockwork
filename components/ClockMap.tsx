"use client";
import { PHASE_NAMES, type Phase, type Stock } from "@/lib/types";
import { cn } from "./ui";

const PHASES: Phase[] = [1, 2, 3, 4];

/**
 * Every company placed by business phase (rows, best at top) against market phase (columns).
 * Cells above the diagonal are where the business is ahead of the price: the agent's hunting ground.
 */
export default function ClockMap({ stocks, held, onPick, compact = false }: {
  stocks: Stock[]; held: Set<string>; onPick: (ticker: string) => void; compact?: boolean;
}) {
  const at = (v: Phase, p: Phase) => stocks.filter((s) => s.valueClock.phase === v && s.priceClock.phase === p);
  let order = 0;
  return (
    <div className="grid grid-cols-[auto_1fr] gap-x-3">
      <div className="flex items-center">
        <span className="rotate-180 text-label font-medium text-muted [writing-mode:vertical-rl]">Business ↑</span>
      </div>
      <div>
        <div role="grid" aria-label="Companies by business phase and market phase" className="grid grid-cols-[72px_repeat(4,1fr)] gap-1.5">
          {[...PHASES].reverse().map((v) => (
            <div role="row" key={v} className="contents">
              <div role="rowheader" className="flex items-center justify-end pr-2 text-right text-caption leading-tight text-muted">{PHASE_NAMES[v]}</div>
              {PHASES.map((p) => {
                const zone = v > p ? "ahead" : v === p ? "step" : "behind";
                const names = at(v, p);
                return (
                  <div role="gridcell" key={p}
                    aria-label={`Business ${PHASE_NAMES[v]}, market ${PHASE_NAMES[p]}: ${names.map((s) => s.ticker).join(", ") || "none"}`}
                    className={cn("relative flex flex-wrap content-start gap-1 rounded-lg border p-1.5",
                      compact ? "min-h-[58px]" : "min-h-[84px]",
                      zone === "ahead" && "border-accent/20 bg-accent-soft/70",
                      zone === "step" && "border-line bg-card",
                      zone === "behind" && "border-transparent bg-black/[0.025]")}>
                    {names.map((s) => (
                      <button key={s.ticker} type="button" onClick={() => onPick(s.ticker)} title={`${s.name}: business ${s.valueClock.phaseName}, market ${s.priceClock.phaseName}`}
                        className={cn("map-chip num inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-label font-semibold transition hover:-translate-y-px",
                          zone === "ahead" ? "bg-accent text-white shadow-[0_4px_12px_-4px_rgba(47,79,224,.6)] hover:bg-accent-hover" : "border border-line bg-card text-ink/80 hover:border-line-strong")}
                        style={{ animationDelay: `${(order++) * 35}ms` }}>
                        {held.has(s.ticker) && <span aria-label="held" className={cn("h-1.5 w-1.5 rounded-full", zone === "ahead" ? "bg-white" : "bg-brass")} />}
                        {s.ticker}
                      </button>
                    ))}
                  </div>
                );
              })}
            </div>
          ))}
          <div />
          {PHASES.map((p) => <div key={p} className="pt-1 text-center text-caption text-muted">{PHASE_NAMES[p]}</div>)}
        </div>
        <div className="mt-1 flex items-center justify-between gap-4 pl-[78px]">
          <span className="text-label font-medium text-muted">Market →</span>
          <span className="flex items-center gap-3 text-caption text-muted">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-accent" /> Business ahead of price</span>
            <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-brass" /> Held</span>
          </span>
        </div>
      </div>
    </div>
  );
}
