"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { api } from "@/lib/api";
import { ago, useLive } from "@/lib/hooks/useLive";
import ClockDial from "@/components/ClockDial";
import StockSheet from "@/components/StockSheet";
import { Card, Empty, TierBadge, cn } from "@/components/ui";

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

export default function Overview() {
  const { data: proposals } = useLive(api.proposals);
  const { data: ledger } = useLive(api.ledger);
  const { data: portfolio } = useLive(api.portfolio);
  const { data: mandate } = useLive(api.mandate);
  const { data: stocks } = useLive(api.stocks);
  const [open, setOpen] = useState<string | null>(null);

  const pending = proposals?.filter((p) => p.status === "pending") ?? [];
  const firstName = mandate?.owner.split(" ")[0] ?? "";
  const held = new Set(portfolio?.holdings.map((h) => h.ticker));

  const health = useMemo(() => {
    if (!portfolio || !mandate) return null;
    const invested = 100 - portfolio.cashPct;
    const largest = [...portfolio.holdings].sort((a, b) => b.weightPct - a.weightPct)[0];
    const sectors = Object.entries(portfolio.sectorExposure).sort((a, b) => b[1] - a[1]);
    const watch = portfolio.holdings.filter((h) => h.drawdownPct >= mandate.reviewDrawdownPct);
    return { invested, largest, topSector: sectors[0], watch };
  }, [portfolio, mandate]);

  const opportunities = (stocks ?? [])
    .filter((s) => s.gap === "value_ahead" && !held.has(s.ticker))
    .sort((a, b) => b.valueClock.phase - b.priceClock.phase - (a.valueClock.phase - a.priceClock.phase))
    .slice(0, 5);

  return (
    <div className="mx-auto max-w-[1180px] space-y-7">
      <div>
        <h2 className="text-[26px] font-semibold tracking-tight">{greeting()}{firstName && `, ${firstName}`}.</h2>
        <p className="mt-1 text-[15px] text-muted">
          {pending.length > 0
            ? <>You have <b className="font-medium text-need">{pending.length} decision{pending.length > 1 ? "s" : ""}</b> waiting for your signature. Everything else is running inside your policy.</>
            : <>Nothing needs your signature. The agent is working inside your policy.</>}
        </p>
      </div>

      {/* Health strip */}
      {health && mandate && (
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line md:grid-cols-4">
          <Stat label="Invested" value={`${health.invested.toFixed(0)}%`} sub={`${portfolio!.cashPct}% cash · ${portfolio!.holdings.length} positions`} />
          <Stat label="Largest position" value={health.largest ? `${health.largest.weightPct}%` : "–"} sub={health.largest ? `${health.largest.ticker} · limit ${mandate.maxPositionPct}%` : ""}
            warn={!!health.largest && health.largest.weightPct > mandate.maxPositionPct} />
          <Stat label="Largest sector" value={health.topSector ? `${health.topSector[1]}%` : "–"} sub={health.topSector ? `${health.topSector[0]} · limit ${mandate.maxSectorPct}%` : ""}
            warn={!!health.topSector && health.topSector[1] > mandate.maxSectorPct * 0.9} />
          <Stat label="Past review line" value={String(health.watch.length)} sub={health.watch.length ? health.watch.map((h) => h.ticker).join(", ") : `None below −${mandate.reviewDrawdownPct}%`}
            warn={health.watch.length > 0} />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.25fr_1fr]">
        {/* Needs you */}
        <Card className="overflow-hidden">
          <PanelHead title="Waiting for your signature" href="/approvals" link="Open approvals" />
          {proposals && pending.length === 0 && <div className="p-5"><Empty title="You're all caught up" sub="New proposals appear here after each agent run." /></div>}
          <ul className="divide-y divide-line">
            {pending.slice(0, 4).map((p) => (
              <li key={p.id}>
                <Link href={`/approvals?id=${p.id}`} className="flex items-start gap-4 px-5 py-4 transition hover:bg-paper">
                  <span className="num mt-0.5 w-12 shrink-0 font-medium">{p.ticker}</span>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium">{p.action === "review" ? "Thesis review required" : `Buy ${p.sizePct}% · ${p.bucket}`}</div>
                    <p className="mt-0.5 line-clamp-2 text-[13px] text-muted">{p.thesis}</p>
                  </div>
                  <span className="num shrink-0 text-xs text-muted">{ago(p.createdAt)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>

        {/* Agent activity */}
        <Card className="overflow-hidden">
          <PanelHead title="Agent activity" href="/audit" link="Audit trail" />
          {ledger && ledger.length === 0 && <div className="p-5"><Empty title="No activity yet" sub="Click Run agent to start." /></div>}
          <ul className="divide-y divide-line">
            {(ledger ?? []).slice(0, 6).map((e) => (
              <li key={e.id} className="flex items-center gap-3 px-5 py-3 text-sm">
                <TierBadge tier={e.tier} label={e.tier === "act" ? "Acted" : e.tier === "block" ? "Blocked" : e.tier === "sign" ? "Signed" : "Proposed"} />
                <span className="num w-12 font-medium">{e.ticker}</span>
                <span className="min-w-0 flex-1 truncate text-ink/80">{e.action}</span>
                <span className="num shrink-0 text-xs text-muted">{ago(e.ts)}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.25fr_1fr]">
        {/* Opportunities */}
        <Card className="overflow-hidden">
          <PanelHead title="Business ahead of price" href="/universe" link="Full universe" />
          <ul className="divide-y divide-line">
            {opportunities.map((s) => (
              <li key={s.ticker}>
                <button onClick={() => setOpen(s.ticker)} className="flex w-full items-center gap-4 px-5 py-3 text-left transition hover:bg-paper">
                  <ClockDial value={s.valueClock.phase} price={s.priceClock.phase} size="xs" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-2"><span className="num font-medium">{s.ticker}</span><span className="truncate text-[13px] text-muted">{s.name}</span></div>
                    <div className="text-xs text-muted">Business: {s.valueClock.phaseName} · Market: {s.priceClock.phaseName}</div>
                  </div>
                  <span className="num text-[13px] text-muted">−{s.priceClock.drawdownPct.toFixed(1)}% from high</span>
                </button>
              </li>
            ))}
            {stocks && opportunities.length === 0 && <li className="px-5 py-6 text-sm text-muted">No names where the business is ahead of the price right now.</li>}
          </ul>
        </Card>

        {/* Policy summary */}
        {mandate && (
          <Card className="p-5">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-sm font-semibold"><ShieldCheck size={15} className="text-accent" /> Your Investment Policy</h3>
              <Link href="/policy" className="text-[13px] text-accent hover:underline">View</Link>
            </div>
            <p className="num mt-1 text-xs text-muted">Signed by {mandate.approvedBy} · {new Date(mandate.approvedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</p>
            <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
              <PolicyRow k="Max position" v={`${mandate.maxPositionPct}%`} />
              <PolicyRow k="Max sector" v={`${mandate.maxSectorPct}%`} />
              <PolicyRow k="Review at" v={`−${mandate.reviewDrawdownPct}%`} />
              <PolicyRow k="Auto-exit at" v={`−${mandate.autoExitDrawdownPct}%`} />
            </dl>
            <div className="mt-5 rounded-lg bg-paper p-3.5 text-[13px] leading-relaxed text-ink/80">
              The agent <b className="font-medium text-act">may reduce risk on its own</b> within these rules. It <b className="font-medium text-need">never adds risk</b> without your signature.
            </div>
          </Card>
        )}
      </div>

      <StockSheet ticker={open} onClose={() => setOpen(null)} />
    </div>
  );
}

function Stat({ label, value, sub, warn }: { label: string; value: string; sub?: string; warn?: boolean }) {
  return (
    <div className="bg-card px-5 py-4">
      <div className="text-xs text-muted">{label}</div>
      <div className={cn("num mt-1 text-[22px]", warn && "text-need")}>{value}</div>
      {sub && <div className="mt-0.5 truncate text-xs text-muted">{sub}</div>}
    </div>
  );
}

function PanelHead({ title, href, link }: { title: string; href: string; link: string }) {
  return (
    <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
      <h3 className="text-sm font-semibold">{title}</h3>
      <Link href={href} className="flex items-center gap-1 text-[13px] text-accent hover:underline">{link} <ArrowRight size={13} /></Link>
    </div>
  );
}

function PolicyRow({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-baseline justify-between border-b border-dashed border-line pb-1.5">
      <dt className="text-muted">{k}</dt>
      <dd className="num">{v}</dd>
    </div>
  );
}
