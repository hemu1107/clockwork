"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { BookOpenCheck, Briefcase, ChevronDown, FlaskConical, Inbox, LayoutGrid } from "lucide-react";
import { toast } from "sonner";
import { api, emitRefresh, REFRESH, type Status } from "@/lib/api";
import { Button, cn } from "./ui";

const NAV = [
  { href: "/", label: "Clock Board", icon: LayoutGrid },
  { href: "/inbox", label: "Inbox", icon: Inbox, badge: true },
  { href: "/portfolio", label: "Portfolio & Mandate", icon: Briefcase },
  { href: "/ledger", label: "Decision Log", icon: BookOpenCheck },
];

export default function Sidebar() {
  const path = usePathname();
  const [pending, setPending] = useState(0);
  const [status, setStatus] = useState<Status | null>(null);

  const load = useCallback(async () => {
    try {
      const ps = await api.proposals();
      setPending(ps.filter((p) => p.status === "pending").length);
    } catch {}
  }, []);

  useEffect(() => {
    load();
    api.status().then(setStatus).catch(() => {});
    window.addEventListener(REFRESH, load);
    return () => window.removeEventListener(REFRESH, load);
  }, [load]);

  return (
    <aside className="sticky top-0 flex h-screen w-64 shrink-0 flex-col border-r border-line bg-card px-4 py-6">
      <Link href="/" className="mb-8 flex items-center gap-2.5 px-2">
        <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden>
          <circle cx="13" cy="13" r="12" fill="#fff" stroke="#111827" strokeWidth="1.5" />
          <path d="M13 13 L13 1 A12 12 0 0 1 25 13 Z" fill="#EEF2FF" />
          <line x1="13" y1="13" x2="20" y2="19" stroke="#1E3A8A" strokeWidth="2" strokeLinecap="round" />
          <line x1="13" y1="13" x2="13" y2="6" stroke="#9CA3AF" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <div>
          <div className="text-[15px] font-semibold leading-none">Clockwork</div>
          <div className="mt-1 text-[11px] text-muted">Analyst + risk officer</div>
        </div>
      </Link>

      <nav className="space-y-0.5">
        {NAV.map(({ href, label, icon: Icon, badge }) => {
          const active = href === "/" ? path === "/" : path.startsWith(href);
          return (
            <Link key={href} href={href}
              className={cn("flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition",
                active ? "bg-accent-soft font-medium text-accent" : "text-ink/80 hover:bg-black/5")}>
              <Icon size={16} />
              <span className="flex-1">{label}</span>
              {badge && pending > 0 && (
                <span className="num rounded-full bg-need px-1.5 text-[11px] font-medium text-white">{pending}</span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto space-y-4">
        <SimulationPanel />
        {status && (
          <div className="space-y-1.5 rounded-lg border border-line px-3 py-2.5 text-[11px] text-muted">
            <Dot on={status.mongo} label={status.mongo ? "MongoDB connected" : "Sample data (no MongoDB)"} />
            <Dot on={status.youcom} label="You.com news" />
            <Dot on={status.gemini} label="Gemini memos" />
            <Dot on={status.cognee} label="Cognee memory" />
          </div>
        )}
      </div>
    </aside>
  );
}

function Dot({ on, label }: { on: boolean; label: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className={cn("h-1.5 w-1.5 rounded-full", on ? "bg-act" : "bg-[#d1d5db]")} />
      {label}
    </div>
  );
}

function SimulationPanel() {
  const [open, setOpen] = useState(false);
  const [holdings, setHoldings] = useState<string[]>([]);
  const [tickers, setTickers] = useState<string[]>([]);
  const [shockT, setShockT] = useState("");
  const [pct, setPct] = useState(32);
  const [headT, setHeadT] = useState("");
  const [text, setText] = useState("Auditor resigns citing disagreements over revenue recognition");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [p, s] = await Promise.all([api.portfolio(), api.stocks()]);
      const hs = p.holdings.map((h) => h.ticker);
      setHoldings(hs);
      setShockT((v) => (hs.includes(v) ? v : hs[hs.length - 1] || ""));
      const va = s.filter((x) => x.gap === "value_ahead" && !hs.includes(x.ticker)).map((x) => x.ticker);
      const all = s.map((x) => x.ticker);
      setTickers(all);
      setHeadT((v) => v || va[0] || all[0] || "");
    } catch {}
  }, []);

  useEffect(() => {
    if (!open) return;
    load();
    window.addEventListener(REFRESH, load);
    return () => window.removeEventListener(REFRESH, load);
  }, [open, load]);

  const run = async (fn: () => Promise<unknown>, msg: string) => {
    setBusy(true);
    try {
      await fn();
      toast.message(msg);
      emitRefresh();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const runScan = () =>
    run(async () => {
      const r = await api.scan();
      toast.success(`Scan complete: ${r.acted.length} acted · ${r.proposed.length} need you · ${r.blocked.length} blocked`);
    }, "Agent scan finished");

  return (
    <div className="rounded-lg border border-dashed border-[#d1d5db] bg-paper">
      <button onClick={() => setOpen((o) => !o)} className="flex w-full items-center gap-2 px-3 py-2.5 text-xs font-medium text-muted">
        <FlaskConical size={14} /> Simulation
        <ChevronDown size={14} className={cn("ml-auto transition", open && "rotate-180")} />
      </button>
      {open && (
        <div className="space-y-3 border-t border-dashed border-[#d1d5db] px-3 py-3 text-xs">
          <p className="text-[11px] leading-snug text-muted">For demos only. Forces market events so every authority level can be shown.</p>
          <div className="space-y-1.5">
            <div className="font-medium">Shock a holding</div>
            <div className="flex gap-1.5">
              <select value={shockT} onChange={(e) => setShockT(e.target.value)} className="num h-8 flex-1 rounded-md border border-line bg-card px-2">
                {holdings.map((t) => <option key={t}>{t}</option>)}
              </select>
              <input type="number" value={pct} onChange={(e) => setPct(+e.target.value)} className="num h-8 w-14 rounded-md border border-line bg-card px-2" />
              <span className="self-center">%</span>
            </div>
            <Button size="sm" variant="outline" className="w-full" disabled={busy || !shockT}
              onClick={() => run(() => api.simulate({ type: "shock", ticker: shockT, pct }), `${shockT} dropped ${pct}% from its peak`)}>
              Apply price drop
            </Button>
          </div>
          <div className="space-y-1.5">
            <div className="font-medium">Inject a headline</div>
            <select value={headT} onChange={(e) => setHeadT(e.target.value)} className="num h-8 w-full rounded-md border border-line bg-card px-2">
              {tickers.map((t) => <option key={t}>{t}</option>)}
            </select>
            <textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} className="w-full rounded-md border border-line bg-card p-2" />
            <Button size="sm" variant="outline" className="w-full" disabled={busy || !headT}
              onClick={() => run(() => api.simulate({ type: "headline", ticker: headT, text }), `Headline added to ${headT}`)}>
              Add red-flag headline
            </Button>
          </div>
          <div className="flex gap-1.5">
            <Button size="sm" className="flex-1" disabled={busy} onClick={runScan}>Run scan</Button>
            <Button size="sm" variant="ghost" disabled={busy} onClick={() => run(() => api.simulate({ type: "reset" }), "Simulation reset")}>Reset</Button>
          </div>
        </div>
      )}
    </div>
  );
}
