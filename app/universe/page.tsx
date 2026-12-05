"use client";
import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, LayoutGrid, List, Loader2, Search } from "lucide-react";
import { api } from "@/lib/api";
import { useLive } from "@/lib/hooks/useLive";
import type { Phase, Stock } from "@/lib/types";
import { PHASE_NAMES } from "@/lib/types";
import ClockDial, { DialLegend } from "@/components/ClockDial";
import StockCard, { GapBadge } from "@/components/StockCard";
import StockSheet from "@/components/StockSheet";
import { cn } from "@/components/ui";

type Filter = "all" | "value_ahead" | "held" | Phase;
type SortKey = "ticker" | "sector" | "price" | "change1d" | "value" | "price_phase" | "gap" | "drawdown";

const gapRank = (s: Stock) => s.valueClock.phase - s.priceClock.phase;

export default function Universe() {
  const { data: stocks } = useLive(api.stocks);
  const { data: portfolio } = useLive(api.portfolio);
  const held = useMemo(() => new Set(portfolio?.holdings.map((h) => h.ticker)), [portfolio]);
  const [filter, setFilter] = useState<Filter>("all");
  const [q, setQ] = useState("");
  const [view, setView] = useState<"table" | "grid">("table");
  const [sort, setSort] = useState<{ k: SortKey; dir: 1 | -1 }>({ k: "gap", dir: -1 });
  const [open, setOpen] = useState<string | null>(null);

  const rows = useMemo(() => {
    let list = stocks ?? [];
    if (filter === "value_ahead") list = list.filter((s) => s.gap === "value_ahead");
    else if (filter === "held") list = list.filter((s) => held.has(s.ticker));
    else if (typeof filter === "number") list = list.filter((s) => s.valueClock.phase === filter);
    if (q.trim()) {
      const t = q.trim().toLowerCase();
      list = list.filter((s) => s.ticker.toLowerCase().includes(t) || s.name.toLowerCase().includes(t) || s.sector.toLowerCase().includes(t));
    }
    const val = (s: Stock): number | string => ({
      ticker: s.ticker, sector: s.sector, price: s.price, change1d: s.change1d,
      value: s.valueClock.phase * 10 + s.valueClock.score, price_phase: s.priceClock.phase,
      gap: gapRank(s), drawdown: s.priceClock.drawdownPct,
    })[sort.k];
    return [...list].sort((a, b) => {
      const x = val(a), y = val(b);
      return (typeof x === "string" ? x.localeCompare(y as string) : (x as number) - (y as number)) * sort.dir;
    });
  }, [stocks, filter, q, sort, held]);

  const counts = useMemo(() => ({
    va: stocks?.filter((s) => s.gap === "value_ahead").length ?? 0,
    held: held.size,
  }), [stocks, held]);

  const chips: { k: Filter; label: string; n?: number }[] = [
    { k: "all", label: "All", n: stocks?.length },
    { k: "value_ahead", label: "Value ahead of price", n: counts.va },
    { k: "held", label: "Held", n: counts.held },
    ...([1, 2, 3, 4] as Phase[]).map((p) => ({ k: p as Filter, label: `Business: ${PHASE_NAMES[p]}` })),
  ];

  const Th = ({ k, children, right }: { k: SortKey; children: React.ReactNode; right?: boolean }) => (
    <th className={cn("px-4 py-2.5 font-medium", right && "text-right")}>
      <button onClick={() => setSort((s) => ({ k, dir: s.k === k ? (-s.dir as 1 | -1) : -1 }))}
        className={cn("inline-flex items-center gap-1 hover:text-ink", sort.k === k && "text-ink")}>
        {children}
        {sort.k === k && (sort.dir === 1 ? <ArrowUp size={11} /> : <ArrowDown size={11} />)}
      </button>
    </th>
  );

  return (
    <div className="mx-auto max-w-[1280px]">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="display text-[34px] leading-tight">Coverage universe</h2>
          <p className="mt-0.5 text-sm text-muted">New York-headquartered public companies. Each is scored on a value clock (the business) and a price clock (the market).</p>
        </div>
        <DialLegend />
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative">
          <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search ticker, name or sector"
            className="h-8 w-64 rounded-md border border-line bg-card pl-8 pr-3 text-[13px] outline-none focus:border-accent" />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {chips.map((c) => (
            <button key={String(c.k)} onClick={() => setFilter(c.k)}
              className={cn("rounded-md border px-2.5 py-1 text-[12.5px] transition",
                filter === c.k ? "border-ink bg-ink text-white" : "border-line bg-card text-ink/75 hover:bg-paper")}>
              {c.label}{c.n !== undefined && <span className={cn("num ml-1.5", filter === c.k ? "text-white/70" : "text-muted")}>{c.n}</span>}
            </button>
          ))}
        </div>
        <div className="ml-auto flex rounded-md border border-line bg-card p-0.5">
          {(["table", "grid"] as const).map((v) => (
            <button key={v} onClick={() => setView(v)} aria-label={v}
              className={cn("rounded px-2 py-1", view === v ? "bg-paper text-ink" : "text-muted hover:text-ink")}>
              {v === "table" ? <List size={15} /> : <LayoutGrid size={15} />}
            </button>
          ))}
        </div>
      </div>

      {!stocks ? (
        <div className="grid h-64 place-items-center text-muted"><Loader2 className="animate-spin" /></div>
      ) : view === "grid" ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {rows.map((s) => <StockCard key={s.ticker} s={s} held={held.has(s.ticker)} onClick={() => setOpen(s.ticker)} />)}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-line bg-card elev">
          <table className="w-full min-w-[1080px] text-sm">
            <thead className="border-b border-line bg-paper/60 text-left text-xs text-muted">
              <tr>
                <Th k="ticker">Company</Th>
                <Th k="sector">Sector</Th>
                <Th k="price" right>Price</Th>
                <Th k="change1d" right>1D</Th>
                <th className="px-4 py-2.5 font-medium">Clock</th>
                <Th k="value">Business</Th>
                <Th k="price_phase">Market</Th>
                <Th k="gap">Signal</Th>
                <Th k="drawdown" right>Off high</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((s) => (
                <tr key={s.ticker} onClick={() => setOpen(s.ticker)}
                  className={cn("cursor-pointer border-b border-line last:border-0 transition hover:bg-paper", s.gap === "value_ahead" && "bg-accent-soft/30")}>
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-2">
                      <span className="num w-12 font-medium">{s.ticker}</span>
                      <span className="max-w-[190px] truncate text-ink/80" title={s.name}>{s.name}</span>
                      {held.has(s.ticker) && <span className="rounded border border-line px-1 text-[11px] font-medium text-muted">Held</span>}
                    </div>
                  </td>
                  <td className="max-w-[150px] truncate whitespace-nowrap px-4 py-2.5 text-muted" title={s.sector}>{s.sector}</td>
                  <td className="num px-4 py-2.5 text-right">{s.price.toFixed(2)}</td>
                  <td className={cn("num px-4 py-2.5 text-right", s.change1d >= 0 ? "text-act" : "text-block")}>{s.change1d >= 0 ? "+" : ""}{s.change1d.toFixed(2)}%</td>
                  <td className="px-4 py-1.5"><ClockDial value={s.valueClock.phase} price={s.priceClock.phase} size="xs" /></td>
                  <td className="whitespace-nowrap px-4 py-2.5"><PhaseCell p={s.valueClock.phase} accent /><span className="num ml-1.5 text-xs text-muted">{s.valueClock.score}/5</span></td>
                  <td className="px-4 py-2.5"><PhaseCell p={s.priceClock.phase} /></td>
                  <td className="px-4 py-2.5"><GapBadge gap={s.gap} compact /></td>
                  <td className="num px-4 py-2.5 text-right text-muted">−{s.priceClock.drawdownPct.toFixed(1)}%</td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={9} className="px-4 py-10 text-center text-muted">No companies match.</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      <StockSheet ticker={open} onClose={() => setOpen(null)} />
    </div>
  );
}

function PhaseCell({ p, accent }: { p: Phase; accent?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <span className={cn("num grid h-5 w-5 place-items-center rounded text-[11px] font-medium", accent ? "bg-accent-soft text-accent" : "bg-black/5 text-ink/70")}>{p}</span>
      <span className="text-[13px] text-ink/80">{PHASE_NAMES[p]}</span>
    </span>
  );
}
