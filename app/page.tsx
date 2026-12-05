"use client";
import Link from "next/link";
import { useState } from "react";
import { api } from "@/lib/api";
import { ago, useLive } from "@/lib/hooks/useLive";
import type { LedgerEntry } from "@/lib/types";
import ClockDial from "@/components/ClockDial";
import DeskBand from "@/components/DeskBand";
import SigningLimits from "@/components/SigningLimits";
import StockSheet from "@/components/StockSheet";
import { Card, Empty, Loadable, TierBadge } from "@/components/ui";

const SHORT_TIER: Record<LedgerEntry["tier"], string> = { act: "Acted", block: "Blocked", sign: "Signed", propose: "Proposed" };

export default function Overview() {
  const proposals = useLive(api.proposals);
  const ledger = useLive(api.ledger);
  const portfolio = useLive(api.portfolio);
  const mandate = useLive(api.mandate);
  const stocks = useLive(api.stocks);
  const [open, setOpen] = useState<string | null>(null);

  const error = mandate.error ?? portfolio.error;
  const retry = () => { mandate.reload(); portfolio.reload(); };
  const pending = proposals.data?.filter((p) => p.status === "pending") ?? [];
  const held = new Set(portfolio.data?.holdings.map((h) => h.ticker));
  const opportunities = (stocks.data ?? [])
    .filter((s) => s.gap === "value_ahead" && !held.has(s.ticker))
    .sort((a, b) => b.valueClock.phase - b.priceClock.phase - (a.valueClock.phase - a.priceClock.phase))
    .slice(0, 5);

  return (
    <div className="mx-auto max-w-[1200px] space-y-6">
      <Loadable ready={Boolean(mandate.data && portfolio.data)} error={error} onRetry={retry}>
        {() => (
          <>
            <DeskBand mandate={mandate.data!} portfolio={portfolio.data!} ledger={ledger.data ?? []} pending={pending.length} />
            <SigningLimits m={mandate.data!} />
          </>
        )}
      </Loadable>

      <div className="grid gap-6 lg:grid-cols-[1.25fr_1fr]">
        <Card className="overflow-hidden">
          <PanelHead title="Waiting for your signature" href="/approvals" link="Open approvals" />
          {proposals.data && pending.length === 0 && <div className="p-5"><Empty title="You're all caught up" sub="New proposals appear here after each agent run." /></div>}
          <ul className="divide-y divide-line">
            {pending.slice(0, 4).map((p) => (
              <li key={p.id}>
                <Link href={`/approvals?id=${p.id}`} className="flex items-start gap-4 px-5 py-4 transition hover:bg-paper">
                  <span className="num mt-0.5 w-12 shrink-0 font-medium">{p.ticker}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">{p.action === "review" ? "Thesis review required" : `Buy ${p.sizePct}% as ${p.bucket}`}</p>
                    <p className="mt-0.5 line-clamp-2 text-small text-muted">{p.thesis}</p>
                  </div>
                  <span className="num shrink-0 text-xs text-muted">{ago(p.createdAt)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="overflow-hidden">
          <PanelHead title="Agent activity" href="/audit" link="Audit trail" />
          {ledger.data?.length === 0 && <div className="p-5"><Empty title="No activity yet" sub="Click Run agent to start." /></div>}
          <ul className="divide-y divide-line">
            {(ledger.data ?? []).slice(0, 6).map((e) => (
              <li key={e.id} className="flex items-center gap-3 px-5 py-3 text-sm">
                <TierBadge tier={e.tier} label={SHORT_TIER[e.tier]} />
                <span className="num w-12 font-medium">{e.ticker}</span>
                <span className="min-w-0 flex-1 truncate text-ink/80">{e.action}</span>
                <span className="num shrink-0 text-xs text-muted">{ago(e.ts)}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <PanelHead title="Business ahead of price" href="/universe" link="Full universe" />
        <ul className="divide-y divide-line">
          {opportunities.map((s) => (
            <li key={s.ticker}>
              <button type="button" onClick={() => setOpen(s.ticker)} className="flex w-full items-center gap-4 px-5 py-3 text-left transition hover:bg-paper">
                <ClockDial value={s.valueClock.phase} price={s.priceClock.phase} size="xs" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-2"><span className="num font-medium">{s.ticker}</span><span className="truncate text-small text-muted">{s.name}</span></div>
                  <p className="text-xs text-muted">Business {s.valueClock.phaseName.toLowerCase()}, market {s.priceClock.phaseName.toLowerCase()}</p>
                </div>
                <span className="num text-small text-muted">−{s.priceClock.drawdownPct.toFixed(1)}% from high</span>
              </button>
            </li>
          ))}
          {stocks.data && opportunities.length === 0 && <li className="px-5 py-6 text-sm text-muted">No names where the business is ahead of the price right now.</li>}
        </ul>
      </Card>

      <StockSheet ticker={open} onClose={() => setOpen(null)} />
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
