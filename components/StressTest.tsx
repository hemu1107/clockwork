"use client";
import { useId, useState } from "react";
import { FlaskConical, Newspaper, RotateCcw, TrendingDown } from "lucide-react";
import { toast } from "sonner";
import { api, emitRefresh } from "@/lib/api";
import { useLive } from "@/lib/hooks/useLive";
import { runAgent } from "@/lib/run";
import { Button, Sheet, errMessage } from "./ui";

const DEFAULT_HEADLINE = "Auditor resigns citing disagreements over revenue recognition";

/** Mounted only while open (see Topbar), so its data loads on open and the form starts fresh each time. */
export default function StressTest({ onClose }: { onClose: () => void }) {
  const portfolio = useLive(api.portfolio);
  const stocks = useLive(api.stocks);
  const proposals = useLive(api.proposals);
  const [shockPick, setShockPick] = useState("");
  const [pct, setPct] = useState(32);
  const [headPick, setHeadPick] = useState("");
  const [text, setText] = useState(DEFAULT_HEADLINE);
  const [busy, setBusy] = useState(false);
  const ids = { shock: useId(), pct: useId(), head: useId(), text: useId() };

  const holdings = portfolio.data?.holdings.map((h) => h.ticker) ?? [];
  const firstSatellite = portfolio.data?.holdings.find((h) => h.bucket === "satellite")?.ticker;
  const tickers = stocks.data?.map((s) => s.ticker) ?? [];
  // Defaults: the original satellite holding for a shock; the name with a pending buy (else a value-ahead name) for a headline.
  const shockT = holdings.includes(shockPick) ? shockPick : firstSatellite ?? holdings.at(-1) ?? "";
  const headT = headPick
    || proposals.data?.find((p) => p.status === "pending" && p.action === "buy")?.ticker
    || stocks.data?.find((s) => s.gap === "value_ahead")?.ticker
    || tickers[0]
    || "";

  const run = async (fn: () => Promise<unknown>, msg: string, thenScan = true) => {
    setBusy(true);
    try {
      await fn();
      toast.message(msg);
      if (thenScan) {
        onClose();
        await runAgent(`Stress test: ${msg}`);
      } else emitRefresh();
    } catch (e) {
      toast.error(errMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet open onClose={onClose} width={440} label="Stress test">
      <div className="space-y-6 p-7">
        <header>
          <p className="flex items-center gap-2 text-xs font-medium text-muted"><FlaskConical size={16} aria-hidden /> Scenario testing</p>
          <h2 className="display mt-1 text-heading leading-tight">Stress test</h2>
          <p className="mt-1 text-sm text-muted">Force a market event on the paper portfolio and watch the agent respond under your Investment Policy. Every scenario is marked as simulated in the audit trail.</p>
        </header>

        <section className="space-y-3 rounded-xl border border-line p-4">
          <h3 className="flex items-center gap-2 text-sm font-semibold"><TrendingDown size={15} aria-hidden /> Price shock</h3>
          <p className="text-small text-muted">Drops a holding from its peak. Past the review line the agent asks you; past the exit line it sells on its own.</p>
          <div className="flex gap-2">
            <label htmlFor={ids.shock} className="sr-only">Holding to shock</label>
            <select id={ids.shock} value={shockT} onChange={(e) => setShockPick(e.target.value)} className="num h-9 flex-1 rounded-md border border-line bg-card px-2 text-sm">
              {holdings.map((t) => <option key={t}>{t}</option>)}
            </select>
            <div className="flex items-center rounded-md border border-line bg-card pr-2">
              <span aria-hidden className="pl-2.5 text-sm text-muted">−</span>
              <label htmlFor={ids.pct} className="sr-only">Drop from peak, percent</label>
              <input id={ids.pct} type="number" min={1} max={95} value={pct} onChange={(e) => setPct(+e.target.value)} className="num h-9 w-12 bg-transparent px-1 text-sm outline-none" />
              <span aria-hidden className="text-sm text-muted">%</span>
            </div>
          </div>
          <Button className="w-full" variant="outline" disabled={busy || !shockT}
            onClick={() => run(() => api.simulate({ type: "shock", ticker: shockT, pct }), `${shockT} marked down ${pct}% from peak`)}>
            Apply shock and run agent
          </Button>
        </section>

        <section className="space-y-3 rounded-xl border border-line p-4">
          <h3 className="flex items-center gap-2 text-sm font-semibold"><Newspaper size={15} aria-hidden /> News event</h3>
          <p className="text-small text-muted">Injects a red-flag headline. Pending proposals on that name are withdrawn before anyone can sign them.</p>
          <label htmlFor={ids.head} className="sr-only">Company</label>
          <select id={ids.head} value={headT} onChange={(e) => setHeadPick(e.target.value)} className="num h-9 w-full rounded-md border border-line bg-card px-2 text-sm">
            {tickers.map((t) => <option key={t}>{t}</option>)}
          </select>
          <label htmlFor={ids.text} className="sr-only">Headline</label>
          <textarea id={ids.text} value={text} onChange={(e) => setText(e.target.value)} rows={2} className="w-full rounded-md border border-line bg-card p-2.5 text-sm" />
          <Button className="w-full" variant="outline" disabled={busy || !headT || !text.trim()}
            onClick={() => run(() => api.simulate({ type: "headline", ticker: headT, text }), `Headline added to ${headT}`)}>
            Publish headline and run agent
          </Button>
        </section>

        <Button variant="ghost" className="w-full" disabled={busy}
          onClick={() => run(() => api.simulate({ type: "reset" }), "Scenarios cleared: prices restored, simulated headlines removed", false)}>
          <RotateCcw size={14} aria-hidden /> Clear all scenarios
        </Button>
      </div>
    </Sheet>
  );
}
