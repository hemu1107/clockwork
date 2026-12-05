"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Loader2, Play } from "lucide-react";
import { toast } from "sonner";
import { api, emitRefresh, REFRESH } from "@/lib/api";
import type { Phase, Stock } from "@/lib/types";
import { PHASE_NAMES } from "@/lib/types";
import StockCard from "@/components/StockCard";
import StockSheet from "@/components/StockSheet";
import { DialLegend } from "@/components/ClockDial";
import { Button, SectionTitle, TierBadge, cn } from "@/components/ui";

type Filter = "all" | "value_ahead" | Phase;

export default function ClockBoard() {
  const [stocks, setStocks] = useState<Stock[] | null>(null);
  const [held, setHeld] = useState<Set<string>>(new Set());
  const [filter, setFilter] = useState<Filter>("all");
  const [open, setOpen] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [counts, setCounts] = useState({ act: 0, propose: 0, block: 0 });

  const load = useCallback(async () => {
    try {
      const [s, p, l] = await Promise.all([api.stocks(), api.portfolio(), api.ledger()]);
      setStocks(s);
      setHeld(new Set(p.holdings.map((h) => h.ticker)));
      const pend = (await api.proposals()).filter((x) => x.status === "pending").length;
      setCounts({ act: l.filter((e) => e.tier === "act").length, propose: pend, block: l.filter((e) => e.tier === "block").length });
    } catch (e) {
      toast.error((e as Error).message);
    }
  }, []);

  useEffect(() => {
    load();
    window.addEventListener(REFRESH, load);
    return () => window.removeEventListener(REFRESH, load);
  }, [load]);

  const shown = useMemo(() => {
    if (!stocks) return [];
    const list = filter === "all" ? stocks : filter === "value_ahead" ? stocks.filter((s) => s.gap === "value_ahead") : stocks.filter((s) => s.valueClock.phase === filter);
    return [...list].sort((a, b) => Number(b.gap === "value_ahead") - Number(a.gap === "value_ahead") || a.ticker.localeCompare(b.ticker));
  }, [stocks, filter]);

  const scan = async () => {
    setScanning(true);
    try {
      const r = await api.scan();
      toast.success(`Scan complete: ${r.acted.length} acted · ${r.proposed.length} need you · ${r.blocked.length} blocked`);
      emitRefresh();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setScanning(false);
    }
  };

  const chips: { k: Filter; label: string }[] = [
    { k: "all", label: "All" },
    { k: "value_ahead", label: "Value ahead of price" },
    ...([1, 2, 3, 4] as Phase[]).map((p) => ({ k: p as Filter, label: `Value P${p} · ${PHASE_NAMES[p]}` })),
  ];
  const vaCount = stocks?.filter((s) => s.gap === "value_ahead").length ?? 0;

  return (
    <div className="mx-auto max-w-[1280px]">
      <SectionTitle
        title="Clock Board"
        sub="Twenty New York-headquartered companies. The agent looks for businesses that have turned before their share price has."
        right={
          <Button onClick={scan} disabled={scanning}>
            {scanning ? <Loader2 size={16} className="animate-spin" /> : <Play size={16} />} Run agent scan
          </Button>
        }
      />

      <div className="mb-5 grid grid-cols-1 gap-3 md:grid-cols-4">
        <div className="rounded-xl border border-line bg-card p-4">
          <div className="text-xs text-muted">Value ahead of price</div>
          <div className="num mt-1 text-2xl">{vaCount}</div>
        </div>
        {([["act", counts.act], ["propose", counts.propose], ["block", counts.block]] as const).map(([t, n]) => (
          <div key={t} className="rounded-xl border border-line bg-card p-4">
            <TierBadge tier={t} label={t === "propose" ? "Waiting for your signature" : undefined} />
            <div className="num mt-2 text-2xl">{n}</div>
          </div>
        ))}
      </div>

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {chips.map((c) => (
            <button key={String(c.k)} onClick={() => setFilter(c.k)}
              className={cn("rounded-full border px-3 py-1 text-[13px] transition",
                filter === c.k ? "border-accent bg-accent text-white" : "border-line bg-card text-ink/80 hover:bg-paper")}>
              {c.label}
            </button>
          ))}
        </div>
        <DialLegend />
      </div>

      {!stocks ? (
        <div className="grid h-64 place-items-center text-muted"><Loader2 className="animate-spin" /></div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {shown.map((s) => <StockCard key={s.ticker} s={s} held={held.has(s.ticker)} onClick={() => setOpen(s.ticker)} />)}
        </div>
      )}

      <StockSheet ticker={open} onClose={() => setOpen(null)} />
    </div>
  );
}
