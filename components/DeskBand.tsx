"use client";
import Link from "next/link";
import type { PortfolioView } from "@/lib/api";
import { FUND_NAV_USD, usd } from "@/lib/fund";
import type { LedgerEntry, Mandate } from "@/lib/types";
import CountUp from "./CountUp";
import { cn } from "./ui";

type Meter = { label: string; detail: string; value: number; limit: number; neg?: boolean; plain?: boolean };

// Meter tracks run 8% past the limit so a breach is visible rather than clipped at 100%.
const OVERSHOOT = 1.08;
const DAY_MS = 24 * 3600 * 1000;

function greeting(firstName: string) {
  const h = new Date().getHours();
  const part = h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
  return `${part}${firstName ? `, ${firstName}` : ""}.`;
}

function meters(m: Mandate, p: PortfolioView): Meter[] {
  const largest = [...p.holdings].sort((a, b) => b.weightPct - a.weightPct)[0];
  const deepest = [...p.holdings].sort((a, b) => b.drawdownPct - a.drawdownPct)[0];
  const [topSector, topSectorPct] = Object.entries(p.sectorExposure).sort((a, b) => b[1] - a[1])[0] ?? ["", 0];
  return [
    { label: "Largest position", detail: largest?.ticker ?? "", value: largest?.weightPct ?? 0, limit: m.maxPositionPct },
    { label: "Largest sector", detail: topSector, value: topSectorPct, limit: m.maxSectorPct },
    { label: "Deepest drawdown", detail: deepest ? `${deepest.ticker}, review at −${m.reviewDrawdownPct}%` : "", value: deepest?.drawdownPct ?? 0, limit: m.reviewDrawdownPct, neg: true },
    { label: "Capital invested", detail: `${usd((FUND_NAV_USD * (100 - p.cashPct)) / 100)} in ${p.holdings.length} positions`, value: Math.round(100 - p.cashPct), limit: 100, plain: true },
  ];
}

export default function DeskBand({ mandate, portfolio, ledger, pending }: { mandate: Mandate; portfolio: PortfolioView; ledger: LedgerEntry[]; pending: number }) {
  const today = new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
  const signedOn = new Date(mandate.approvedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  const recent = ledger.filter((e) => Date.now() - new Date(e.ts).getTime() < DAY_MS);
  const count = (tier: LedgerEntry["tier"]) => recent.filter((e) => e.tier === tier).length;

  return (
    <section className="grain rise elev-lg relative overflow-hidden rounded-3xl bg-vault text-white">
      <span aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full border border-white/[0.06]" />
      <span aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full border border-white/[0.05]" />
      <div className="relative grid gap-10 p-8 lg:grid-cols-[1fr_1.05fr] lg:p-10">
        <div className="flex flex-col">
          <p className="text-small text-white/45">{today}</p>
          <h2 className="display mt-2 text-[40px] leading-[1.05]">{greeting(mandate.owner.split(" ")[0] ?? "")}</h2>
          <p className="mt-3 max-w-[440px] text-lead leading-relaxed text-white/65">
            {pending > 0
              ? `${pending} decision${pending > 1 ? "s are" : " is"} waiting for your signature. Everything else is running inside the policy you signed.`
              : "Nothing needs your signature. The agent is working inside the policy you signed."}
          </p>
          <div className="my-8 flex flex-wrap items-center gap-x-6 gap-y-3">
            {pending > 0 && (
              <Link href="/approvals" className="inline-flex h-10 items-center rounded-lg bg-white px-4 text-body-sm font-medium text-vault transition hover:bg-white/90">
                Review {pending} for signature
              </Link>
            )}
            <ul className="flex items-center gap-5 text-small text-white/60">
              <Count dot="bg-vault-act" n={count("act")} label="acted" />
              <Count dot="bg-vault-block" n={count("block")} label="blocked" />
              <Count dot="bg-brass" n={count("sign")} label="signed" />
              <li className="text-white/35">last 24 hours</li>
            </ul>
          </div>
          <p className="mt-auto flex items-center gap-2.5 border-t border-white/[0.07] pt-5 text-meta text-white/45">
            <span aria-hidden className="sign text-[17px] text-brass">✓</span>
            Investment Policy signed by {mandate.approvedBy} on {signedOn}
          </p>
        </div>

        <div className="rounded-2xl border border-vault-line bg-vault-2/60 p-6">
          <div className="flex items-baseline justify-between">
            <h3 className="text-body-sm font-medium text-white/85">Room under your limits</h3>
            <Link href="/policy" className="text-meta text-white/45 transition hover:text-white">Investment Policy</Link>
          </div>
          <div className="mt-5 space-y-5">
            {meters(mandate, portfolio).map((m, i) => <HeadroomMeter key={m.label} m={m} delayMs={200 + i * 120} />)}
          </div>
        </div>
      </div>
    </section>
  );
}

function Count({ dot, n, label }: { dot: string; n: number; label: string }) {
  return (
    <li className="flex items-center gap-2">
      <span aria-hidden className={cn("h-2 w-2 rounded-full", dot)} />
      <b className="num font-medium text-white">{n}</b> {label}
    </li>
  );
}

function HeadroomMeter({ m, delayMs }: { m: Meter; delayMs: number }) {
  const ratio = m.limit ? Math.min(OVERSHOOT, m.value / m.limit) : 0;
  const tone = m.plain ? "bg-white/70" : ratio >= 1 ? "bg-vault-block" : ratio >= 0.85 ? "bg-vault-need" : "bg-signal";
  const room = m.limit - m.value;
  const sign = m.neg ? "−" : "";
  const fmt = (v: number) => v.toFixed(v % 1 ? 1 : 0);
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <div className="min-w-0">
          <span className="text-small text-white/80">{m.label}</span>
          {m.detail && <span className="ml-2 truncate text-label text-white/40">{m.detail}</span>}
        </div>
        <div className="num shrink-0 text-small text-white/50">
          <span className="display text-[19px] text-white"><CountUp value={`${m.value > 0 ? sign : ""}${fmt(m.value)}%`} /></span>
          {!m.plain && <span className="ml-1.5">of {sign}{m.limit}%</span>}
        </div>
      </div>
      <div role="meter" aria-label={m.label} aria-valuemin={0} aria-valuemax={m.limit} aria-valuenow={m.value}
        className="relative mt-2 h-1.5 rounded-full bg-white/[0.08]">
        <div className={cn("grow absolute inset-y-0 left-0 rounded-full", tone)}
          style={{ width: `${Math.max(1.5, (ratio / OVERSHOOT) * 100)}%`, animationDelay: `${delayMs}ms` }} />
        {!m.plain && <span aria-hidden className="absolute -top-1 h-3.5 w-px bg-white/50" style={{ left: `${100 / OVERSHOOT}%` }} />}
      </div>
      {!m.plain && (
        <p className="mt-1.5 text-caption text-white/35">
          {room > 0 ? `${fmt(room)} point${room === 1 ? "" : "s"} of room` : "At or past the limit"}
        </p>
      )}
    </div>
  );
}
