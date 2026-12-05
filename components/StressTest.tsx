"use client";
import { useEffect, useState } from "react";
import { FlaskConical, Newspaper, RotateCcw, TrendingDown } from "lucide-react";
import { toast } from "sonner";
import { api, emitRefresh } from "@/lib/api";
import { runAgent } from "./Topbar";
import { Button, Sheet } from "./ui";

// Scenario testing on the paper portfolio: force a market event, then let the agent respond under the policy.
export default function StressTest({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [holdings, setHoldings] = useState<string[]>([]);
  const [tickers, setTickers] = useState<string[]>([]);
  const [shockT, setShockT] = useState("");
  const [pct, setPct] = useState(32);
  const [headT, setHeadT] = useState("");
  const [text, setText] = useState("Auditor resigns citing disagreements over revenue recognition");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    Promise.all([api.portfolio(), api.stocks(), api.proposals()]).then(([p, s, ps]) => {
      const hs = p.holdings.map((h) => h.ticker);
      setHoldings(hs);
      setShockT((v) => (hs.includes(v) ? v : hs[hs.length - 1] || ""));
      setTickers(s.map((x) => x.ticker));
      const pendingBuy = ps.find((x) => x.status === "pending" && x.action === "buy")?.ticker;
      setHeadT((v) => v || pendingBuy || s.find((x) => x.gap === "value_ahead")?.ticker || s[0]?.ticker || "");
    }).catch(() => {});
  }, [open]);

  const run = async (fn: () => Promise<unknown>, msg: string, thenScan = true) => {
    setBusy(true);
    try {
      await fn();
      toast.message(msg);
      if (thenScan) { onClose(); await runAgent(`Stress test · ${msg}`); }
      else emitRefresh();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet open={open} onClose={onClose} width={440}>
      <div className="space-y-6 p-7">
        <header>
          <div className="flex items-center gap-2 text-muted"><FlaskConical size={16} /><span className="text-xs font-medium uppercase tracking-wider">Scenario testing</span></div>
          <h2 className="mt-1 text-xl font-semibold">Stress test</h2>
          <p className="mt-1 text-sm text-muted">Force a market event on the paper portfolio and watch the agent respond under your Investment Policy. Every scenario is marked as simulated in the audit trail.</p>
        </header>

        <section className="space-y-3 rounded-xl border border-line p-4">
          <div className="flex items-center gap-2 text-sm font-semibold"><TrendingDown size={15} /> Price shock</div>
          <p className="text-[13px] text-muted">Drops a holding from its peak. Past the review line the agent asks you; past the exit line it sells on its own.</p>
          <div className="flex gap-2">
            <select value={shockT} onChange={(e) => setShockT(e.target.value)} className="num h-9 flex-1 rounded-md border border-line bg-card px-2 text-sm">
              {holdings.map((t) => <option key={t}>{t}</option>)}
            </select>
            <div className="flex items-center rounded-md border border-line bg-card pr-2">
              <span className="pl-2.5 text-sm text-muted">−</span>
              <input type="number" value={pct} onChange={(e) => setPct(+e.target.value)} className="num h-9 w-12 bg-transparent px-1 text-sm outline-none" />
              <span className="text-sm text-muted">%</span>
            </div>
          </div>
          <Button className="w-full" variant="outline" disabled={busy || !shockT}
            onClick={() => run(() => api.simulate({ type: "shock", ticker: shockT, pct }), `${shockT} marked down ${pct}% from peak`)}>
            Apply shock and run agent
          </Button>
        </section>

        <section className="space-y-3 rounded-xl border border-line p-4">
          <div className="flex items-center gap-2 text-sm font-semibold"><Newspaper size={15} /> News event</div>
          <p className="text-[13px] text-muted">Injects a red-flag headline. Pending proposals on that name are withdrawn before anyone can sign them.</p>
          <select value={headT} onChange={(e) => setHeadT(e.target.value)} className="num h-9 w-full rounded-md border border-line bg-card px-2 text-sm">
            {tickers.map((t) => <option key={t}>{t}</option>)}
          </select>
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} className="w-full rounded-md border border-line bg-card p-2.5 text-sm" />
          <Button className="w-full" variant="outline" disabled={busy || !headT}
            onClick={() => run(() => api.simulate({ type: "headline", ticker: headT, text }), `Headline added to ${headT}`)}>
            Publish headline and run agent
          </Button>
        </section>

        <Button variant="ghost" className="w-full" disabled={busy}
          onClick={() => run(() => api.simulate({ type: "reset" }), "Scenarios cleared: prices restored, simulated headlines removed", false)}>
          <RotateCcw size={14} /> Clear all scenarios
        </Button>
      </div>
    </Sheet>
  );
}
