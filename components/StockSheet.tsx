"use client";
import { useEffect, useState } from "react";
import { Check, ExternalLink, Loader2, Minus, Newspaper, X } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import type { LedgerEntry, Signal, Stock } from "@/lib/types";
import ClockDial, { DialLegend } from "./ClockDial";
import { Button, NewsPill, Sheet, TierBadge, cn, fmtTime } from "./ui";
import { GapBadge } from "./StockCard";

function SignalRow({ s }: { s: Signal }) {
  return (
    <div className="flex items-center gap-3 py-2.5 text-sm">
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
    return `The business is ahead of the price. Fundamentals read ${v.phaseName.toLowerCase()} (${v.score}/5 signals passing) while the market still prices it as ${p.phaseName.toLowerCase()}, ${p.drawdownPct.toFixed(1)}% below its 52-week high. This is the setup the agent looks for; it will propose a position on the next run unless a policy rule blocks it.`;
  if (s.gap === "price_ahead")
    return `The price is ahead of the business. The market prices ${p.phaseName.toLowerCase()} while fundamentals only read ${v.phaseName.toLowerCase()}. The agent will not add risk here and watches for the gap to close.`;
  return `Price and fundamentals are in step (both ${v.phaseName.toLowerCase()}). No mispricing to act on right now.`;
}

type Tab = "signals" | "news" | "history";

export default function StockSheet({ ticker, onClose }: { ticker: string | null; onClose: () => void }) {
  const [stock, setStock] = useState<Stock | null>(null);
  const [history, setHistory] = useState<LedgerEntry[]>([]);
  const [tab, setTab] = useState<Tab>("signals");
  const [loadingNews, setLoadingNews] = useState(false);

  useEffect(() => {
    setStock(null);
    setTab("signals");
    if (!ticker) return;
    api.stock(ticker).then(setStock).catch((e) => toast.error(e.message));
    api.ledger().then((l) => setHistory(l.filter((e) => e.ticker === ticker))).catch(() => {});
  }, [ticker]);

  const fetchNews = async () => {
    if (!stock) return;
    setLoadingNews(true);
    try {
      setStock(await api.news(stock.ticker));
      setTab("news");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setLoadingNews(false);
    }
  };

  const tabs: { k: Tab; label: string; n?: number }[] = [
    { k: "signals", label: "Signals" },
    { k: "news", label: "News", n: stock?.news?.length },
    { k: "history", label: "Decisions", n: history.length },
  ];

  return (
    <Sheet open={Boolean(ticker)} onClose={onClose} width={560}>
      {!stock ? (
        <div className="grid h-64 place-items-center text-muted"><Loader2 className="animate-spin" /></div>
      ) : (
        <div>
          <header className="border-b border-line p-7 pb-5">
            <div className="flex items-start gap-5">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="num text-[15px] font-medium">{stock.ticker}</span>
                  <GapBadge gap={stock.gap} />
                </div>
                <h2 className="mt-1 text-xl font-semibold leading-tight">{stock.name}</h2>
                <p className="text-sm text-muted">{stock.sector}{stock.industry ? ` · ${stock.industry}` : ""}</p>
                <div className="mt-3 flex items-baseline gap-3">
                  <span className="num text-2xl">${stock.price.toFixed(2)}</span>
                  <span className={cn("num text-sm", stock.change1d >= 0 ? "text-act" : "text-block")}>
                    {stock.change1d >= 0 ? "+" : ""}{stock.change1d.toFixed(2)}%
                  </span>
                  <span className="num text-sm text-muted">−{stock.priceClock.drawdownPct.toFixed(1)}% from high</span>
                </div>
              </div>
              <ClockDial value={stock.valueClock.phase} price={stock.priceClock.phase} />
            </div>
            <div className="mt-5 rounded-lg bg-paper p-4">
              <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-muted">Agent view</div>
              <p className="text-[14px] leading-relaxed">{agentView(stock)}</p>
            </div>
          </header>

          <div className="sticky top-0 z-10 flex gap-5 border-b border-line bg-card px-7">
            {tabs.map((t) => (
              <button key={t.k} onClick={() => setTab(t.k)}
                className={cn("-mb-px border-b-2 py-3 text-[13.5px] transition", tab === t.k ? "border-accent font-medium text-ink" : "border-transparent text-muted hover:text-ink")}>
                {t.label}{t.n ? <span className="num ml-1.5 text-xs text-muted">{t.n}</span> : null}
              </button>
            ))}
          </div>

          <div className="p-7">
            {tab === "signals" && (
              <div className="space-y-7">
                <div className="flex justify-center"><div className="flex flex-col items-center gap-3"><ClockDial value={stock.valueClock.phase} price={stock.priceClock.phase} size="lg" /><DialLegend /></div></div>
                <section>
                  <h3 className="mb-1 flex items-center justify-between text-sm font-semibold">
                    Value clock · the business <span className="font-normal text-muted">{stock.valueClock.phaseName} · {stock.valueClock.score}/5</span>
                  </h3>
                  <div className="divide-y divide-line">{stock.valueClock.signals.map((s) => <SignalRow key={s.key} s={s} />)}</div>
                </section>
                <section>
                  <h3 className="mb-1 flex items-center justify-between text-sm font-semibold">
                    Price clock · the market <span className="font-normal text-muted">{stock.priceClock.phaseName}</span>
                  </h3>
                  <div className="divide-y divide-line">{stock.priceClock.signals.map((s) => <SignalRow key={s.key} s={s} />)}</div>
                </section>
              </div>
            )}

            {tab === "news" && (
              <div>
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-[13px] text-muted">Live news via You.com, labelled by the analyst model.</p>
                  <Button size="sm" variant="outline" onClick={fetchNews} disabled={loadingNews}>
                    {loadingNews ? <Loader2 size={14} className="animate-spin" /> : <Newspaper size={14} />} Refresh
                  </Button>
                </div>
                {stock.news?.length ? (
                  <ul className="space-y-2.5">
                    {stock.news.map((n, i) => (
                      <li key={i} className="rounded-lg border border-line p-3.5">
                        <div className="mb-1 flex items-center gap-2">
                          <NewsPill label={n.label} />
                          <span className="text-[11px] text-muted">{n.source}{n.date ? ` · ${new Date(n.date).toLocaleDateString("en-US", { month: "short", day: "numeric" })}` : ""}{n.simulated && " · stress test"}</span>
                        </div>
                        {n.url && n.url.startsWith("http") ? (
                          <a href={n.url} target="_blank" rel="noreferrer" className="group flex items-start gap-1 text-sm font-medium hover:text-accent">
                            {n.title} <ExternalLink size={12} className="mt-1 shrink-0 opacity-50 group-hover:opacity-100" />
                          </a>
                        ) : <p className="text-sm font-medium">{n.title}</p>}
                        {n.summary && <p className="mt-1 text-[13px] text-muted">{n.summary}</p>}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="rounded-lg border border-dashed border-line p-8 text-center text-sm text-muted">
                    No news loaded yet.
                    <div className="mt-3"><Button size="sm" onClick={fetchNews} disabled={loadingNews}>{loadingNews ? <Loader2 size={14} className="animate-spin" /> : <Newspaper size={14} />} Fetch news</Button></div>
                  </div>
                )}
              </div>
            )}

            {tab === "history" && (
              history.length ? (
                <ol className="space-y-3">
                  {history.map((e) => (
                    <li key={e.id} className="rounded-lg border border-line p-3.5 text-sm">
                      <div className="flex items-center gap-2">
                        <TierBadge tier={e.tier} label={e.tier === "propose" && e.approvedBy ? "Signed" : undefined} />
                        <span className="font-medium">{e.action}</span>
                        <span className="num ml-auto text-xs text-muted">{fmtTime(e.ts)}</span>
                      </div>
                      <p className="mt-1.5 text-[13px] text-muted">{e.rule}</p>
                      <p className="mt-1 text-xs text-muted">Accountable: <span className="text-ink/80">{e.approvedBy || e.owner}</span></p>
                    </li>
                  ))}
                </ol>
              ) : <p className="text-sm text-muted">No decisions on {stock.ticker} yet.</p>
            )}
          </div>
        </div>
      )}
    </Sheet>
  );
}
