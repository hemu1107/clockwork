"use client";
import { useEffect, useState } from "react";
import { Check, ExternalLink, Loader2, Minus, Newspaper, X } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import type { LedgerEntry, Signal, Stock } from "@/lib/types";
import ClockDial, { DialLegend } from "./ClockDial";
import { Button, ErrorState, NewsPill, Sheet, Spinner, Tabs, TierBadge, cn, errMessage, fmtTime } from "./ui";
import { GapBadge } from "./StockCard";

function SignalRow({ s }: { s: Signal }) {
  return (
    <div className="flex items-center gap-3 py-2.5 text-sm">
      <span aria-label={s.pass === null ? "Not available" : s.pass ? "Passing" : "Failing"} className={cn("grid h-5 w-5 shrink-0 place-items-center rounded-full",
        s.pass === null ? "bg-black/5 text-muted" : s.pass ? "bg-act-soft text-act" : "bg-block-soft text-block")}>
        {s.pass === null ? <Minus size={12} /> : s.pass ? <Check size={12} /> : <X size={12} />}
      </span>
      <span className="flex-1">{s.label}</span>
      <span className="num text-small text-muted">{s.value}</span>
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
  return (
    <Sheet open={Boolean(ticker)} onClose={onClose} width={560} label={ticker ? `${ticker} details` : "Company details"}>
      {/* Keyed so every company opens with fresh state on the Signals tab. */}
      {ticker && <StockDetail key={ticker} ticker={ticker} />}
    </Sheet>
  );
}

function StockDetail({ ticker }: { ticker: string }) {
  const [stock, setStock] = useState<Stock | null>(null);
  const [history, setHistory] = useState<LedgerEntry[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("signals");
  const [loadingNews, setLoadingNews] = useState(false);

  useEffect(() => {
    let live = true;
    api.stock(ticker).then((s) => live && setStock(s)).catch((e) => live && setError(errMessage(e)));
    api.ledger().then((l) => live && setHistory(l.filter((e) => e.ticker === ticker))).catch(() => {});
    return () => { live = false; };
  }, [ticker]);

  const fetchNews = async () => {
    setLoadingNews(true);
    try {
      setStock(await api.news(ticker));
      setTab("news");
    } catch (e) {
      toast.error(errMessage(e));
    } finally {
      setLoadingNews(false);
    }
  };

  if (error) return <div className="p-7 pt-14"><ErrorState message={error} /></div>;
  if (!stock) return <Spinner />;

  const count = (n?: number) => (n ? n : undefined);
  return (
    <>
      <StockHeader stock={stock} />
      <Tabs className="sticky top-0 z-10 bg-card px-7" value={tab} onChange={setTab} tabs={[
        { k: "signals", label: "Signals" },
        { k: "news", label: "News", n: count(stock.news?.length) },
        { k: "history", label: "Decisions", n: count(history.length) },
      ]} />
      <div role="tabpanel" className="p-7">
        {tab === "signals" && <SignalsTab stock={stock} />}
        {tab === "news" && <NewsTab stock={stock} loading={loadingNews} onFetch={fetchNews} />}
        {tab === "history" && <HistoryTab ticker={ticker} history={history} />}
      </div>
    </>
  );
}

function StockHeader({ stock }: { stock: Stock }) {
  const up = stock.change1d >= 0;
  return (
    <header className="border-b border-line p-7 pb-5">
      <div className="flex items-start gap-5">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="num text-lead font-medium">{stock.ticker}</span>
            <GapBadge gap={stock.gap} />
          </div>
          <h2 className="display mt-1 text-heading leading-tight">{stock.name}</h2>
          <p className="text-sm text-muted">{stock.sector}{stock.industry ? `, ${stock.industry}` : ""}</p>
          <div className="mt-3 flex items-baseline gap-3">
            <span className="display num text-[30px] leading-none">${stock.price.toFixed(2)}</span>
            <span className={cn("num text-sm", up ? "text-act" : "text-block")}>{up ? "+" : ""}{stock.change1d.toFixed(2)}%</span>
            <span className="num text-sm text-muted">−{stock.priceClock.drawdownPct.toFixed(1)}% from high</span>
          </div>
        </div>
        <ClockDial value={stock.valueClock.phase} price={stock.priceClock.phase} />
      </div>
      <div className="mt-6 rounded-xl border-l-[3px] border-accent bg-accent-soft/50 p-4">
        <p className="mb-1 text-meta font-medium text-accent">Agent view</p>
        <p className="text-body leading-relaxed">{agentView(stock)}</p>
      </div>
    </header>
  );
}

function SignalsTab({ stock }: { stock: Stock }) {
  return (
    <div className="space-y-7">
      <div className="flex flex-col items-center gap-3">
        <ClockDial value={stock.valueClock.phase} price={stock.priceClock.phase} size="lg" />
        <DialLegend />
      </div>
      <SignalGroup title="The business" note={`${stock.valueClock.phaseName}, ${stock.valueClock.score} of 5 signals`} signals={stock.valueClock.signals} />
      <SignalGroup title="The market" note={stock.priceClock.phaseName} signals={stock.priceClock.signals} />
    </div>
  );
}

function SignalGroup({ title, note, signals }: { title: string; note: string; signals: Signal[] }) {
  return (
    <section>
      <h3 className="mb-1 flex items-center justify-between text-sm font-semibold">
        {title} <span className="font-normal text-muted">{note}</span>
      </h3>
      <div className="divide-y divide-line">{signals.map((s) => <SignalRow key={s.key} s={s} />)}</div>
    </section>
  );
}

function NewsTab({ stock, loading, onFetch }: { stock: Stock; loading: boolean; onFetch: () => void }) {
  const icon = loading ? <Loader2 size={14} className="animate-spin" aria-hidden /> : <Newspaper size={14} aria-hidden />;
  const day = (d: string) => new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric" });
  if (!stock.news?.length) {
    return (
      <div className="rounded-lg border border-dashed border-line p-8 text-center text-sm text-muted">
        No news loaded yet.
        <div className="mt-3"><Button size="sm" onClick={onFetch} disabled={loading}>{icon} Fetch news</Button></div>
      </div>
    );
  }
  return (
    <>
      <div className="mb-3 flex items-center justify-between">
        <p className="text-small text-muted">Live news via You.com, labelled by the analyst model.</p>
        <Button size="sm" variant="outline" onClick={onFetch} disabled={loading}>{icon} Refresh</Button>
      </div>
      <ul className="space-y-2.5">
        {stock.news.map((n, i) => (
          <li key={n.url || i} className="rounded-lg border border-line p-3.5">
            <div className="mb-1 flex items-center gap-2">
              <NewsPill label={n.label} />
              <span className="text-micro text-muted">{n.source}{n.date ? `, ${day(n.date)}` : ""}{n.simulated && ", stress test"}</span>
            </div>
            {n.url?.startsWith("http") ? (
              <a href={n.url} target="_blank" rel="noreferrer" className="group flex items-start gap-1 text-sm font-medium hover:text-accent">
                {n.title} <ExternalLink size={12} aria-hidden className="mt-1 shrink-0 opacity-50 group-hover:opacity-100" />
              </a>
            ) : <p className="text-sm font-medium">{n.title}</p>}
            {n.summary && <p className="mt-1 text-small text-muted">{n.summary}</p>}
          </li>
        ))}
      </ul>
    </>
  );
}

function HistoryTab({ ticker, history }: { ticker: string; history: LedgerEntry[] }) {
  if (!history.length) return <p className="text-sm text-muted">No decisions on {ticker} yet.</p>;
  return (
    <ol className="space-y-3">
      {history.map((e) => (
        <li key={e.id} className="rounded-lg border border-line p-3.5 text-sm">
          <div className="flex items-center gap-2">
            <TierBadge tier={e.tier} />
            <span className="font-medium">{e.action}</span>
            <span className="num ml-auto text-xs text-muted">{fmtTime(e.ts)}</span>
          </div>
          <p className="mt-1.5 text-small text-muted">{e.rule}</p>
          <p className="mt-1 text-xs text-muted">Accountable: <span className="text-ink/80">{e.approvedBy || e.owner}</span></p>
        </li>
      ))}
    </ol>
  );
}
