"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { api } from "@/lib/api";
import { useLive } from "@/lib/hooks/useLive";
import StockSheet from "@/components/StockSheet";
import type { Proposal } from "@/lib/types";
import { Card, ErrorState, Spinner, cn, fmtTime } from "@/components/ui";
import CountUp from "@/components/CountUp";

export default function PortfolioPage() {
  const { data: p, error, reload } = useLive(api.portfolio);
  const { data: m } = useLive(api.mandate);
  const { data: stocks } = useLive(api.stocks);
  const { data: proposals } = useLive(api.proposals);
  const [open, setOpen] = useState<string | null>(null);
  const names = useMemo(() => Object.fromEntries((stocks ?? []).map((s) => [s.ticker, s.name])), [stocks]);

  if (!p) return error ? <ErrorState message={error} onRetry={reload} /> : <Spinner />;
  const bucketWeight = (b: "core" | "satellite") => p.holdings.filter((h) => h.bucket === b).reduce((a, h) => a + h.weightPct, 0);
  // Weight-adjusted return of current holdings, in portfolio percentage points.
  const pnl = p.holdings.reduce((a, h) => a + h.weightPct * (h.price / h.costBasis - 1), 0);

  return (
    <div className="stagger mx-auto max-w-[1180px] space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <h2 className="display text-title leading-tight">Model portfolio</h2>
          <p className="mt-0.5 text-sm text-muted">Paper positions managed under your Investment Policy.</p>
        </div>
        <Link href="/policy" className="text-small text-accent hover:underline">Investment Policy</Link>
      </div>

      {m && (
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line md:grid-cols-5">
          <Kpi label="Positions" value={String(p.holdings.length)} />
          <Kpi label="Core" value={`${bucketWeight("core")}%`} sub={`target ${m.coreAllocationPct[0]}–${m.coreAllocationPct[1]}%`} />
          <Kpi label="Satellite" value={`${bucketWeight("satellite")}%`} sub={`target ${m.satelliteAllocationPct[0]}–${m.satelliteAllocationPct[1]}%`} />
          <Kpi label="Cash" value={`${p.cashPct}%`} />
          <Kpi label="Contribution since entry" value={`${pnl >= 0 ? "+" : ""}${pnl.toFixed(2)}%`} tone={pnl >= 0 ? "pos" : "neg"} />
        </div>
      )}

      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <h3 className="text-sm font-semibold">Holdings</h3>
          {m && <div className="flex items-center gap-4 text-caption text-muted">
            <span className="flex items-center gap-1.5"><span aria-hidden className="h-2 w-2 rounded-sm bg-need" /> Review line −{m.reviewDrawdownPct}%</span>
            <span className="flex items-center gap-1.5"><span aria-hidden className="h-2 w-2 rounded-sm bg-block" /> Auto-exit −{m.autoExitDrawdownPct}%</span>
          </div>}
        </div>
        <table className="w-full text-sm">
          <thead className="border-b border-line bg-paper/60 text-left text-xs text-muted">
            <tr>
              {["Company", "Bucket", "Weight", "Cost", "Price", "Return", "Drawdown from peak"].map((h, i) => (
                <th key={h} scope="col" className={cn("px-5 py-2.5 font-medium", i >= 3 && i <= 5 && "text-right")}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {p.holdings.map((h) => {
              const ret = (h.price / h.costBasis - 1) * 100;
              return (
                <tr key={h.ticker} onClick={() => setOpen(h.ticker)} className="cursor-pointer border-b border-line last:border-0 hover:bg-paper">
                  <td className="px-5 py-3">
                    <button type="button" onClick={(e) => { e.stopPropagation(); setOpen(h.ticker); }} className="text-left">
                      <span className="num mr-2 font-medium">{h.ticker}</span><span className="text-ink/75">{names[h.ticker]}</span>
                    </button>
                  </td>
                  <td className="px-5 py-3"><span className={cn("rounded px-1.5 py-0.5 text-micro font-medium capitalize", h.bucket === "core" ? "bg-accent-soft text-accent" : "bg-black/5 text-ink/70")}>{h.bucket}</span></td>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2.5">
                      <span className="num w-10">{h.weightPct}%</span>
                      {m && <div className="h-1.5 w-20 rounded-full bg-black/[0.06]"><div className={cn("h-1.5 rounded-full", h.weightPct > m.maxPositionPct ? "bg-block" : "bg-accent")} style={{ width: `${Math.min(100, (h.weightPct / m.maxPositionPct) * 100)}%` }} /></div>}
                    </div>
                  </td>
                  <td className="num px-5 py-3 text-right text-muted">{h.costBasis.toFixed(2)}</td>
                  <td className="num px-5 py-3 text-right">{h.price.toFixed(2)}</td>
                  <td className={cn("num px-5 py-3 text-right", ret >= 0 ? "text-act" : "text-block")}>{ret >= 0 ? "+" : ""}{ret.toFixed(1)}%</td>
                  <td className="px-5 py-3">{m && <DrawdownBar dd={h.drawdownPct} review={m.reviewDrawdownPct} exit={m.autoExitDrawdownPct} />}</td>
                </tr>
              );
            })}
            {p.holdings.length === 0 && <tr><td colSpan={7} className="px-5 py-8 text-center text-muted">No positions. Approve a proposal to open one.</td></tr>}
          </tbody>
        </table>
      </Card>

      <Card className="p-5">
        <h3 className="mb-4 text-sm font-semibold">Sector exposure</h3>
        <div className="space-y-4">
          {m && Object.entries(p.sectorExposure).sort((a, b) => b[1] - a[1]).map(([sector, pct]) => (
            <div key={sector}>
              <div className="mb-1.5 flex justify-between text-small"><span>{sector}</span><span className="num text-muted">{pct}% <span className="text-muted/60">/ {m.maxSectorPct}%</span></span></div>
              <div className="relative h-2 rounded-full bg-black/[0.06]">
                <div className={cn("h-2 rounded-full", pct > m.maxSectorPct ? "bg-block" : pct > m.maxSectorPct * 0.9 ? "bg-need" : "bg-accent")} style={{ width: `${Math.min(100, pct)}%` }} />
                <div aria-hidden className="absolute -top-1 h-4 w-px bg-ink/50" style={{ left: `${m.maxSectorPct}%` }} />
              </div>
            </div>
          ))}
        </div>
      </Card>

      <KillSignalsOnFile proposals={proposals ?? []} held={new Set(p.holdings.map((h) => h.ticker))} names={names} />

      <StockSheet ticker={open} onClose={() => setOpen(null)} />
    </div>
  );
}

function Kpi({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: "pos" | "neg" }) {
  return (
    <div className="bg-card px-5 py-4">
      <div className="text-xs text-muted">{label}</div>
      <div className={cn("display num mt-1.5 text-heading leading-none", tone === "pos" && "text-act", tone === "neg" && "text-block")}><CountUp value={value} /></div>
      {sub && <div className="text-micro text-muted">{sub}</div>}
    </div>
  );
}

function DrawdownBar({ dd, review, exit }: { dd: number; review: number; exit: number }) {
  // Scale past the exit line so both markers sit inside the track.
  const scale = exit * 1.25;
  return (
    <div className="flex items-center gap-2.5">
      <div className="relative h-1.5 w-28 rounded-full bg-black/[0.06]">
        <div className={cn("h-1.5 rounded-full", dd >= exit ? "bg-block" : dd >= review ? "bg-need" : "bg-ink/25")} style={{ width: `${Math.min(100, (dd / scale) * 100)}%` }} />
        <div aria-hidden className="absolute -top-0.5 h-2.5 w-px bg-need" style={{ left: `${(review / scale) * 100}%` }} />
        <div aria-hidden className="absolute -top-0.5 h-2.5 w-px bg-block" style={{ left: `${(exit / scale) * 100}%` }} />
      </div>
      <span className={cn("num text-small", dd >= exit ? "text-block" : dd >= review ? "text-need" : "text-muted")}>{dd > 0 ? `−${dd.toFixed(1)}%` : "0.0%"}</span>
    </div>
  );
}

/** The conditions the PM signed against for each open position, so the reason to exit is written down before it is needed. */
function KillSignalsOnFile({ proposals, held, names }: { proposals: Proposal[]; held: Set<string>; names: Record<string, string> }) {
  const signed = proposals.filter((x) => x.status === "approved" && x.action !== "review" && held.has(x.ticker));
  return (
    <Card className="p-5">
      <div className="mb-1 flex items-baseline justify-between gap-4">
        <h3 className="text-sm font-semibold">Kill signals on file</h3>
        <span className="text-caption text-muted">Drawdown rules run automatically; these are reviewed with you</span>
      </div>
      {signed.length === 0 ? (
        <p className="mt-3 text-sm text-muted">Positions you approve will show the conditions that would prove their thesis wrong, with your signature.</p>
      ) : (
        <ul className="mt-3 divide-y divide-line">
          {signed.map((x) => (
            <li key={x.id} className="grid gap-3 py-4 md:grid-cols-[180px_1fr]">
              <div>
                <p className="num font-semibold">{x.ticker} <span className="font-normal text-muted">{names[x.ticker]}</span></p>
                <p className="mt-1 text-caption text-muted">Signed by <span className="sign text-small text-ink">{x.decidedBy}</span>{x.decidedAt && `, ${fmtTime(x.decidedAt)}`}</p>
              </div>
              <ol className="space-y-1.5">
                {x.killSignals.map((k, i) => (
                  <li key={k} className="flex gap-2.5 text-small">
                    <span className="num grid h-5 w-5 shrink-0 place-items-center rounded-full bg-paper text-micro text-muted">{i + 1}</span>{k}
                  </li>
                ))}
              </ol>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
