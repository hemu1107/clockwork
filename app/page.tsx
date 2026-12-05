"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { api } from "@/lib/api";
import { ago, useLive } from "@/lib/hooks/useLive";
import ClockDial from "@/components/ClockDial";
import StockSheet from "@/components/StockSheet";
import { Card, Empty, TierBadge, cn } from "@/components/ui";
import SigningLimits from "@/components/SigningLimits";
import CountUp from "@/components/CountUp";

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
    const deepest = [...portfolio.holdings].sort((a, b) => b.drawdownPct - a.drawdownPct)[0];
    return { invested, largest, topSector: sectors[0], watch, deepest };
  }, [portfolio, mandate]);

  const counts = useMemo(() => {
    const since = Date.now() - 24 * 3600 * 1000;
    const recent = (ledger ?? []).filter((e) => new Date(e.ts).getTime() > since);
    return {
      acted: recent.filter((e) => e.tier === "act").length,
      blocked: recent.filter((e) => e.tier === "block").length,
      signed: recent.filter((e) => e.tier === "sign").length,
    };
  }, [ledger]);

  const opportunities = (stocks ?? [])
    .filter((s) => s.gap === "value_ahead" && !held.has(s.ticker))
    .sort((a, b) => b.valueClock.phase - b.priceClock.phase - (a.valueClock.phase - a.priceClock.phase))
    .slice(0, 5);

  return (
    <div className="mx-auto max-w-[1200px] space-y-6">
      {mandate && portfolio && health && (
        <DeskBand
          greeting={`${greeting()}${firstName ? `, ${firstName}` : ""}.`}
          policy={`Investment Policy signed by ${mandate.approvedBy} on ${new Date(mandate.approvedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`}
          pending={pending.length}
          counts={counts}
          meters={[
            { label: "Largest position", detail: health.largest?.ticker ?? "", value: health.largest?.weightPct ?? 0, limit: mandate.maxPositionPct },
            { label: "Largest sector", detail: health.topSector?.[0] ?? "", value: health.topSector?.[1] ?? 0, limit: mandate.maxSectorPct },
            { label: "Deepest drawdown", detail: health.deepest ? `${health.deepest.ticker}, review at −${mandate.reviewDrawdownPct}%` : "", value: health.deepest?.drawdownPct ?? 0, limit: mandate.reviewDrawdownPct, neg: true },
            { label: "Capital invested", detail: `${portfolio.holdings.length} positions, ${portfolio.cashPct}% cash`, value: Math.round(health.invested), limit: 100, plain: true },
          ]}
        />
      )}

      {mandate && <SigningLimits m={mandate} />}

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
                    <div className="text-sm font-medium">{p.action === "review" ? "Thesis review required" : `Buy ${p.sizePct}% as ${p.bucket}`}</div>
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

      <div>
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
                    <div className="text-xs text-muted">Business {s.valueClock.phaseName.toLowerCase()}, market {s.priceClock.phaseName.toLowerCase()}</div>
                  </div>
                  <span className="num text-[13px] text-muted">−{s.priceClock.drawdownPct.toFixed(1)}% from high</span>
                </button>
              </li>
            ))}
            {stocks && opportunities.length === 0 && <li className="px-5 py-6 text-sm text-muted">No names where the business is ahead of the price right now.</li>}
          </ul>
        </Card>

      </div>

      <StockSheet ticker={open} onClose={() => setOpen(null)} />
    </div>
  );
}

type Meter = { label: string; detail: string; value: number; limit: number; neg?: boolean; plain?: boolean };

function DeskBand({ greeting, policy, pending, counts, meters }: { greeting: string; policy: string; pending: number; counts: { acted: number; blocked: number; signed: number }; meters: Meter[] }) {
  const today = new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
  return (
    <section className="grain rise relative overflow-hidden rounded-3xl bg-vault text-white elev-lg">
      <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full border border-white/[0.06]" />
      <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full border border-white/[0.05]" />
      <div className="relative grid gap-10 p-8 lg:grid-cols-[1fr_1.05fr] lg:p-10">
        <div className="flex flex-col">
          <div className="text-[13px] text-white/45">{today}</div>
          <h2 className="display mt-2 text-[40px] leading-[1.05] text-white">{greeting}</h2>
          <p className="mt-3 max-w-[440px] text-[15px] leading-relaxed text-white/65">
            {pending > 0
              ? <>{pending} decision{pending > 1 ? "s are" : " is"} waiting for your signature. Everything else is running inside the policy you signed.</>
              : <>Nothing needs your signature. The agent is working inside the policy you signed.</>}
          </p>
          <div className="mb-8 mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
            {pending > 0 && (
              <Link href="/approvals" className="inline-flex h-10 items-center gap-2 rounded-lg bg-white px-4 text-[13.5px] font-medium text-vault transition hover:bg-white/90">
                Review {pending} for signature
              </Link>
            )}
            <div className="flex items-center gap-5 text-[13px] text-white/60">
              <span className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-[#34d399]" /><b className="num font-medium text-white">{counts.acted}</b> acted</span>
              <span className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-[#f87171]" /><b className="num font-medium text-white">{counts.blocked}</b> blocked</span>
              <span className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-brass" /><b className="num font-medium text-white">{counts.signed}</b> signed</span>
              <span className="text-white/35">last 24 hours</span>
            </div>
          </div>
          <div className="mt-auto flex items-center gap-2.5 border-t border-white/[0.07] pt-5 text-[12.5px] text-white/45">
            <span className="sign text-[17px] text-brass">✓</span>{policy}
          </div>
        </div>

        <div className="rounded-2xl border border-vault-line bg-vault-2/60 p-6">
          <div className="flex items-baseline justify-between">
            <h3 className="text-[13.5px] font-medium text-white/85">Room under your limits</h3>
            <Link href="/policy" className="text-[12.5px] text-white/45 transition hover:text-white">Investment Policy</Link>
          </div>
          <div className="mt-5 space-y-5">
            {meters.map((m, i) => <HeadroomMeter key={m.label} m={m} i={i} />)}
          </div>
        </div>
      </div>
    </section>
  );
}

function HeadroomMeter({ m, i }: { m: Meter; i: number }) {
  const ratio = m.limit ? Math.min(1.08, m.value / m.limit) : 0;
  const tone = m.plain ? "bg-white/70" : ratio >= 1 ? "bg-[#f87171]" : ratio >= 0.85 ? "bg-[#f5b04c]" : "bg-[#7f97ff]";
  const room = m.limit - m.value;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <div className="min-w-0">
          <span className="text-[13px] text-white/80">{m.label}</span>
          {m.detail && <span className="ml-2 truncate text-[12px] text-white/40">{m.detail}</span>}
        </div>
        <div className="num shrink-0 text-[13px] text-white/50">
          <span className="display text-[19px] text-white"><CountUp value={`${m.neg && m.value > 0 ? "−" : ""}${m.value.toFixed(m.value % 1 ? 1 : 0)}%`} /></span>
          {!m.plain && <span className="ml-1.5">of {m.neg ? "−" : ""}{m.limit}%</span>}
        </div>
      </div>
      <div className="relative mt-2 h-[6px] rounded-full bg-white/[0.08]">
        <div className={cn("grow absolute inset-y-0 left-0 rounded-full", tone)} style={{ width: `${Math.max(1.5, (ratio / 1.08) * 100)}%`, animationDelay: `${200 + i * 120}ms` }} />
        {!m.plain && <span className="absolute -top-1 h-[14px] w-px bg-white/50" style={{ left: `${100 / 1.08}%` }} />}
      </div>
      {!m.plain && (
        <div className="mt-1.5 text-[11.5px] text-white/35">
          {room > 0 ? `${room.toFixed(room % 1 ? 1 : 0)} point${room === 1 ? "" : "s"} of room` : "At or past the limit"}
        </div>
      )}
    </div>
  );
}

function PanelHead({ title, href, link }: { title: string; href: string; link: string }) {
  return (
    <div className="flex items-center justify-between border-b border-line px-6 py-4">
      <h3 className="text-[14.5px] font-semibold">{title}</h3>
      <Link href={href} className="flex items-center gap-1 text-[13px] text-accent hover:underline">{link}</Link>
    </div>
  );
}
