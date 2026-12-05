"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight } from "lucide-react";
import { api } from "@/lib/api";
import { useLive } from "@/lib/hooks/useLive";
import StockSheet from "@/components/StockSheet";
import { Card, cn } from "@/components/ui";
import CountUp from "@/components/CountUp";

export default function PortfolioPage() {
  const { data: p } = useLive(api.portfolio);
  const { data: m } = useLive(api.mandate);
  const { data: stocks } = useLive(api.stocks);
  const [open, setOpen] = useState<string | null>(null);
  const names = useMemo(() => Object.fromEntries((stocks ?? []).map((s) => [s.ticker, s.name])), [stocks]);

  const kpis = useMemo(() => {
    if (!p) return null;
    const core = p.holdings.filter((h) => h.bucket === "core").reduce((a, h) => a + h.weightPct, 0);
    const sat = p.holdings.filter((h) => h.bucket === "satellite").reduce((a, h) => a + h.weightPct, 0);
    const pnl = p.holdings.reduce((a, h) => a + h.weightPct * (h.price / h.costBasis - 1), 0);
    return { core, sat, pnl };
  }, [p]);

  return (
    <div className="mx-auto max-w-[1180px] space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Model portfolio</h2>
          <p className="mt-0.5 text-sm text-muted">Paper positions managed under your Investment Policy.</p>
        </div>
        <Link href="/policy" className="flex items-center gap-1 text-[13px] text-accent hover:underline">Investment Policy <ArrowRight size={13} /></Link>
      </div>

      {p && kpis && m && (
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line md:grid-cols-5">
          <Kpi label="Positions" value={String(p.holdings.length)} />
          <Kpi label="Core" value={`${kpis.core}%`} sub={`target ${m.coreAllocationPct[0]}–${m.coreAllocationPct[1]}%`} />
          <Kpi label="Satellite" value={`${kpis.sat}%`} sub={`target ${m.satelliteAllocationPct[0]}–${m.satelliteAllocationPct[1]}%`} />
          <Kpi label="Cash" value={`${p.cashPct}%`} />
          <Kpi label="Contribution since entry" value={`${kpis.pnl >= 0 ? "+" : ""}${kpis.pnl.toFixed(2)}%`} tone={kpis.pnl >= 0 ? "pos" : "neg"} />
        </div>
      )}

      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <h3 className="text-sm font-semibold">Holdings</h3>
          {m && <div className="flex items-center gap-4 text-[11.5px] text-muted">
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-need" /> Review line −{m.reviewDrawdownPct}%</span>
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-block" /> Auto-exit −{m.autoExitDrawdownPct}%</span>
          </div>}
        </div>
        <table className="w-full text-sm">
          <thead className="border-b border-line bg-paper/60 text-left text-xs text-muted">
            <tr>
              {["Company", "Bucket", "Weight", "Cost", "Price", "Return", "Drawdown from peak"].map((h, i) => (
                <th key={h} className={cn("px-5 py-2.5 font-medium", i >= 3 && i <= 5 && "text-right")}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {p?.holdings.map((h) => {
              const ret = (h.price / h.costBasis - 1) * 100;
              return (
                <tr key={h.ticker} onClick={() => setOpen(h.ticker)} className="cursor-pointer border-b border-line last:border-0 hover:bg-paper">
                  <td className="px-5 py-3"><span className="num mr-2 font-medium">{h.ticker}</span><span className="text-ink/75">{names[h.ticker]}</span></td>
                  <td className="px-5 py-3"><span className={cn("rounded px-1.5 py-0.5 text-[11px] font-medium capitalize", h.bucket === "core" ? "bg-accent-soft text-accent" : "bg-black/5 text-ink/70")}>{h.bucket}</span></td>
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
            {p && p.holdings.length === 0 && <tr><td colSpan={7} className="px-5 py-8 text-center text-muted">No positions. Approve a proposal to open one.</td></tr>}
          </tbody>
        </table>
      </Card>

      <Card className="p-5">
        <h3 className="mb-4 text-sm font-semibold">Sector exposure</h3>
        <div className="space-y-4">
          {p && m && Object.entries(p.sectorExposure).sort((a, b) => b[1] - a[1]).map(([sector, pct]) => (
            <div key={sector}>
              <div className="mb-1.5 flex justify-between text-[13px]"><span>{sector}</span><span className="num text-muted">{pct}% <span className="text-muted/60">/ {m.maxSectorPct}%</span></span></div>
              <div className="relative h-2 rounded-full bg-black/[0.06]">
                <div className={cn("h-2 rounded-full", pct > m.maxSectorPct ? "bg-block" : pct > m.maxSectorPct * 0.9 ? "bg-need" : "bg-accent")} style={{ width: `${Math.min(100, pct)}%` }} />
                <div className="absolute -top-1 h-4 w-px bg-ink/50" style={{ left: `${m.maxSectorPct}%` }} />
              </div>
            </div>
          ))}
        </div>
      </Card>

      <StockSheet ticker={open} onClose={() => setOpen(null)} />
    </div>
  );
}

function Kpi({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: "pos" | "neg" }) {
  return (
    <div className="bg-card px-5 py-4">
      <div className="text-xs text-muted">{label}</div>
      <div className={cn("num mt-1 text-[20px]", tone === "pos" && "text-act", tone === "neg" && "text-block")}><CountUp value={value} /></div>
      {sub && <div className="text-[11px] text-muted">{sub}</div>}
    </div>
  );
}

function DrawdownBar({ dd, review, exit }: { dd: number; review: number; exit: number }) {
  const scale = exit * 1.25;
  return (
    <div className="flex items-center gap-2.5">
      <div className="relative h-1.5 w-28 rounded-full bg-black/[0.06]">
        <div className={cn("h-1.5 rounded-full", dd >= exit ? "bg-block" : dd >= review ? "bg-need" : "bg-ink/25")} style={{ width: `${Math.min(100, (dd / scale) * 100)}%` }} />
        <div className="absolute -top-0.5 h-2.5 w-px bg-need" style={{ left: `${(review / scale) * 100}%` }} />
        <div className="absolute -top-0.5 h-2.5 w-px bg-block" style={{ left: `${(exit / scale) * 100}%` }} />
      </div>
      <span className={cn("num text-[13px]", dd >= exit ? "text-block" : dd >= review ? "text-need" : "text-muted")}>{dd > 0 ? `−${dd.toFixed(1)}%` : "0.0%"}</span>
    </div>
  );
}
