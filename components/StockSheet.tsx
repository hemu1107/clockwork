"use client";
import { useEffect, useState } from "react";
import { Check, ExternalLink, Loader2, Minus, Newspaper, X } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import type { Signal, Stock } from "@/lib/types";
import ClockDial, { DialLegend } from "./ClockDial";
import { Button, NewsPill, Sheet, cn } from "./ui";
import { GapBadge } from "./StockCard";

function SignalRow({ s }: { s: Signal }) {
  return (
    <div className="flex items-center gap-3 py-2 text-sm">
      <span className={cn("grid h-5 w-5 shrink-0 place-items-center rounded-full",
        s.pass === null ? "bg-black/5 text-muted" : s.pass ? "bg-act-soft text-act" : "bg-block-soft text-block")}>
        {s.pass === null ? <Minus size={12} /> : s.pass ? <Check size={12} /> : <X size={12} />}
      </span>
      <span className="flex-1">{s.label}</span>
      <span className="num text-[13px] text-muted">{s.value}</span>
    </div>
  );
}

function agentView(s: Stock) {
  const v = s.valueClock, p = s.priceClock;
  if (s.gap === "value_ahead")
    return `The business is ahead of the price. The value clock reads phase ${v.phase} (${v.phaseName}) with ${v.score}/5 signals passing, while the market still prices it as phase ${p.phase} (${p.phaseName}), ${p.drawdownPct.toFixed(1)}% below its 52-week high. This is the setup the agent looks for, so it will propose a position on the next scan unless a rule blocks it.`;
  if (s.gap === "price_ahead")
    return `The price is ahead of the business. The market prices phase ${p.phase} (${p.phaseName}) while the value clock is only at phase ${v.phase}. The agent will not add risk here and will watch for the gap to close.`;
  return `Price and value are in step (both phase ${v.phase}, ${v.phaseName}). No mispricing to act on right now.`;
}

export default function StockSheet({ ticker, onClose }: { ticker: string | null; onClose: () => void }) {
  const [stock, setStock] = useState<Stock | null>(null);
  const [loadingNews, setLoadingNews] = useState(false);

  useEffect(() => {
    setStock(null);
    if (ticker) api.stock(ticker).then(setStock).catch((e) => toast.error(e.message));
  }, [ticker]);

  const fetchNews = async () => {
    if (!stock) return;
    setLoadingNews(true);
    try {
      setStock(await api.news(stock.ticker));
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setLoadingNews(false);
    }
  };

  return (
    <Sheet open={Boolean(ticker)} onClose={onClose}>
      {!stock ? (
        <div className="grid h-64 place-items-center text-muted"><Loader2 className="animate-spin" /></div>
      ) : (
        <div className="space-y-7 p-7">
          <header>
            <div className="flex items-center gap-2">
              <span className="num text-lg font-medium">{stock.ticker}</span>
              <GapBadge gap={stock.gap} />
            </div>
            <h2 className="mt-1 text-xl font-semibold">{stock.name}</h2>
            <p className="text-sm text-muted">{stock.sector}</p>
            <div className="mt-3 flex items-baseline gap-3">
              <span className="num text-2xl">${stock.price.toFixed(2)}</span>
              <span className={cn("num text-sm", stock.change1d >= 0 ? "text-act" : "text-block")}>
                {stock.change1d >= 0 ? "+" : ""}{stock.change1d.toFixed(2)}%
              </span>
            </div>
          </header>

          <section className="rounded-xl border border-line bg-paper p-5">
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">Why (agent view)</h3>
            <p className="text-[15px] leading-relaxed">{agentView(stock)}</p>
          </section>

          <section className="flex flex-col items-center gap-3">
            <ClockDial value={stock.valueClock.phase} price={stock.priceClock.phase} size="lg" />
            <DialLegend />
          </section>

          <section>
            <h3 className="mb-1 flex items-center justify-between text-sm font-semibold">
              Value clock <span className="font-normal text-muted">Phase {stock.valueClock.phase} · {stock.valueClock.phaseName} · {stock.valueClock.score}/5</span>
            </h3>
            <div className="divide-y divide-line">{stock.valueClock.signals.map((s) => <SignalRow key={s.key} s={s} />)}</div>
          </section>

          <section>
            <h3 className="mb-1 flex items-center justify-between text-sm font-semibold">
              Price clock <span className="font-normal text-muted">Phase {stock.priceClock.phase} · {stock.priceClock.phaseName}</span>
            </h3>
            <div className="divide-y divide-line">{stock.priceClock.signals.map((s) => <SignalRow key={s.key} s={s} />)}</div>
          </section>

          <section>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-sm font-semibold">News with sources</h3>
              <Button size="sm" variant="outline" onClick={fetchNews} disabled={loadingNews}>
                {loadingNews ? <Loader2 size={14} className="animate-spin" /> : <Newspaper size={14} />} Fetch via You.com
              </Button>
            </div>
            {stock.news?.length ? (
              <ul className="space-y-2.5">
                {stock.news.map((n, i) => (
                  <li key={i} className="rounded-lg border border-line p-3">
                    <div className="mb-1 flex items-center gap-2">
                      <NewsPill label={n.label} />
                      <span className="text-[11px] text-muted">{n.source}{n.simulated && " · simulated"}</span>
                    </div>
                    {n.url && n.url !== "#simulated" ? (
                      <a href={n.url} target="_blank" rel="noreferrer" className="group flex items-start gap-1 text-sm font-medium hover:text-accent">
                        {n.title} <ExternalLink size={12} className="mt-1 shrink-0 opacity-50 group-hover:opacity-100" />
                      </a>
                    ) : (
                      <p className="text-sm font-medium">{n.title}</p>
                    )}
                    {n.summary && <p className="mt-1 text-[13px] text-muted">{n.summary}</p>}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">No news fetched yet.</p>
            )}
          </section>
        </div>
      )}
    </Sheet>
  );
}
