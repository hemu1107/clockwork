"use client";
import Link from "next/link";
import { useState } from "react";
import { Ban, Bot, Check, PenTool } from "lucide-react";
import { api } from "@/lib/api";
import { FUND_NAV_USD, usd } from "@/lib/fund";
import { ago, useLive } from "@/lib/hooks/useLive";
import type { LedgerEntry } from "@/lib/types";
import ClockDial from "@/components/ClockDial";
import CountUp from "@/components/CountUp";
import { HeadroomMeter, headroomMeters } from "@/components/Headroom";
import StockSheet from "@/components/StockSheet";
import { Card, Empty, Loadable, TierBadge, cn } from "@/components/ui";

const SHORT_TIER: Record<LedgerEntry["tier"], string> = { act: "Acted", block: "Blocked", sign: "Signed", propose: "Proposed" };

function greeting(name?: string) {
  const h = new Date().getHours();
  const part = h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
  return name ? `${part}, ${name}` : part;
}

export default function Overview() {
  const proposals = useLive(api.proposals);
  const ledger = useLive(api.ledger);
  const portfolio = useLive(api.portfolio);
  const mandate = useLive(api.mandate);
  const stocks = useLive(api.stocks);
  const [open, setOpen] = useState<string | null>(null);

  const pending = proposals.data?.filter((p) => p.status === "pending") ?? [];
  const awaitingUsd = pending.filter((p) => p.action !== "review").reduce((a, p) => a + (FUND_NAV_USD * p.sizePct) / 100, 0);
  const held = new Set(portfolio.data?.holdings.map((h) => h.ticker));
  const priceOf = (t: string) => stocks.data?.find((s) => s.ticker === t)?.price;
  const opportunities = (stocks.data ?? [])
    .filter((s) => s.gap === "value_ahead" && !held.has(s.ticker))
    .sort((a, b) => b.valueClock.phase - b.priceClock.phase - (a.valueClock.phase - a.priceClock.phase))
    .slice(0, 5);

  return (
    <div className="stagger mx-auto max-w-[1200px] space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="display text-title">{greeting(mandate.data?.owner.split(" ")[0])}</h2>
          <p className="mt-1 text-lead text-muted">
            {pending.length > 0
              ? <><b className="font-medium text-need">{pending.length} decision{pending.length > 1 ? "s" : ""}</b> waiting for your signature. Everything else is running inside your policy.</>
              : "Nothing needs your signature. The agent is working inside your policy."}
          </p>
        </div>
        <Authority />
      </header>

      <Loadable ready={Boolean(mandate.data && portfolio.data)} error={mandate.error ?? portfolio.error} onRetry={() => { mandate.reload(); portfolio.reload(); }}>
        {() => {
          const p = portfolio.data!;
          const invested = 100 - p.cashPct;
          return (
            <>
              <section aria-label="Fund summary" className="elev grid grid-cols-2 overflow-hidden rounded-2xl border border-line bg-card md:grid-cols-4">
                <Stat label="Fund value" value={usd(FUND_NAV_USD)} sub="Paper portfolio" />
                <Stat label="Invested" value={usd((FUND_NAV_USD * invested) / 100)} sub={`${invested.toFixed(0)}% across ${p.holdings.length} positions`} />
                <Stat label="Cash" value={usd((FUND_NAV_USD * p.cashPct) / 100)} sub={`${p.cashPct}% of fund`} />
                <Stat label="Waiting for you" value={usd(awaitingUsd)} sub={`${pending.length} proposal${pending.length === 1 ? "" : "s"} to sign`} tone={pending.length ? "need" : undefined} />
              </section>

              <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
                <Card className="overflow-hidden">
                  <PanelHead title="Needs your signature" href="/approvals" link="All approvals" />
                  {proposals.data && pending.length === 0 && <div className="p-5"><Empty title="You're all caught up" sub="New proposals appear here after each agent run." /></div>}
                  <ul className="divide-y divide-line">
                    {pending.slice(0, 4).map((x) => {
                      const amount = (FUND_NAV_USD * x.sizePct) / 100;
                      const price = priceOf(x.ticker);
                      return (
                        <li key={x.id} className="flex items-center gap-4 px-6 py-4 transition-colors hover:bg-surface">
                          <span className="num w-14 shrink-0 font-semibold">{x.ticker}</span>
                          <div className="min-w-0 flex-1">
                            <p className="text-body font-medium">
                              {x.action === "review" ? "Keep or exit after drawdown" : `Buy ${usd(amount)}`}
                              {x.action !== "review" && price && <span className="ml-2 text-small font-normal text-muted">about {Math.floor(amount / price).toLocaleString("en-US")} shares</span>}
                            </p>
                            <p className={cn("mt-1 flex items-center gap-1.5 text-label", x.action === "review" ? "text-need" : "text-act")}>
                              {x.action === "review" ? "Past the review line" : <><Check size={12} aria-hidden /> All policy checks passed</>}
                              <span className="ml-2 text-muted">{ago(x.createdAt)}</span>
                            </p>
                          </div>
                          <Link href={`/approvals?id=${x.id}`} className="shrink-0 rounded-lg border border-line bg-card px-3.5 py-1.5 text-small font-medium transition hover:border-line-strong hover:bg-surface">Review</Link>
                        </li>
                      );
                    })}
                  </ul>
                </Card>

                <Card className="p-6">
                  <div className="mb-5 flex items-baseline justify-between">
                    <h3 className="text-ui font-semibold">Room under your limits</h3>
                    <Link href="/policy" className="text-small text-accent hover:underline">Policy</Link>
                  </div>
                  <div className="space-y-5">
                    {headroomMeters(mandate.data!, p).map((m) => <HeadroomMeter key={m.label} m={m} />)}
                  </div>
                </Card>
              </div>
            </>
          );
        }}
      </Loadable>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="overflow-hidden">
          <PanelHead title="Agent activity" href="/audit" link="Audit trail" />
          {ledger.data?.length === 0 && <div className="p-5"><Empty title="No activity yet" sub="Click Run agent to start." /></div>}
          <ul className="divide-y divide-line">
            {(ledger.data ?? []).slice(0, 6).map((e) => (
              <li key={e.id} className="flex items-center gap-3 px-6 py-3 text-sm">
                <TierBadge tier={e.tier} label={SHORT_TIER[e.tier]} />
                <span className="num w-12 font-medium">{e.ticker}</span>
                <span className="min-w-0 flex-1 truncate text-ink/80" title={e.rule}>{e.action}</span>
                <span className="num shrink-0 text-xs text-muted">{ago(e.ts)}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="overflow-hidden">
          <PanelHead title="Business ahead of price" href="/universe" link="Universe" />
          <ul className="divide-y divide-line">
            {opportunities.map((s) => (
              <li key={s.ticker}>
                <button type="button" onClick={() => setOpen(s.ticker)} className="flex w-full items-center gap-4 px-6 py-3 text-left transition hover:bg-paper">
                  <ClockDial value={s.valueClock.phase} price={s.priceClock.phase} size="xs" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-2"><span className="num font-medium">{s.ticker}</span><span className="truncate text-small text-muted">{s.name}</span></div>
                    <p className="text-xs text-muted">Business {s.valueClock.phaseName.toLowerCase()}, market {s.priceClock.phaseName.toLowerCase()}</p>
                  </div>
                  <span className="num text-small text-muted">−{s.priceClock.drawdownPct.toFixed(1)}%</span>
                </button>
              </li>
            ))}
            {stocks.data && opportunities.length === 0 && <li className="px-6 py-6 text-sm text-muted">No names where the business is ahead of the price right now.</li>}
          </ul>
        </Card>
      </div>

      <StockSheet ticker={open} onClose={() => setOpen(null)} />
    </div>
  );
}

function Authority() {
  const items = [
    { icon: Bot, text: "Cuts risk on its own", cls: "text-act bg-act-soft" },
    { icon: PenTool, text: "Asks you to add risk", cls: "text-need bg-need-soft" },
    { icon: Ban, text: "Refuses limit breaches", cls: "text-block bg-block-soft" },
  ];
  return (
    <Link href="/policy" aria-label="Agent authority, see Investment Policy" className="flex flex-wrap items-center gap-2">
      {items.map(({ icon: Icon, text, cls }) => (
        <span key={text} className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-label font-medium", cls)}>
          <Icon size={13} aria-hidden /> {text}
        </span>
      ))}
    </Link>
  );
}

function Stat({ label, value, sub, tone }: { label: string; value: string; sub: string; tone?: "need" }) {
  return (
    <div className="border-line px-6 py-5 [&:not(:first-child)]:border-l">
      <p className="text-small text-muted">{label}</p>
      <p className={cn("display num mt-1.5 text-[28px] leading-none", tone === "need" && "text-need")}><CountUp value={value} /></p>
      <p className="mt-2 text-label text-muted">{sub}</p>
    </div>
  );
}

function PanelHead({ title, href, link }: { title: string; href: string; link: string }) {
  return (
    <div className="flex items-center justify-between border-b border-line px-6 py-4">
      <h3 className="text-ui font-semibold">{title}</h3>
      <Link href={href} className="text-small text-accent hover:underline">{link}</Link>
    </div>
  );
}
