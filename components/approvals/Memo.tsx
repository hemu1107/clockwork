"use client";
import type { ReactNode } from "react";
import { Brain, ExternalLink, ShieldAlert, Sparkles } from "lucide-react";
import type { PortfolioView } from "@/lib/api";
import type { Mandate, Proposal, Stock } from "@/lib/types";
import ClockDial from "../ClockDial";
import { cn, fmtTime } from "../ui";
import SignBlock from "./SignBlock";

type Impact =
  | { kind: "review"; weight: number; dd: number }
  | { kind: "buy"; sector: string; sectorNow: number; sectorAfter: number; cashNow: number; cashAfter: number };

function impactOf(p: Proposal, portfolio: PortfolioView, stock: Stock): Impact {
  if (p.action === "review") {
    const h = portfolio.holdings.find((x) => x.ticker === p.ticker);
    return { kind: "review", weight: h?.weightPct ?? 0, dd: h?.drawdownPct ?? 0 };
  }
  const sectorNow = portfolio.sectorExposure[stock.sector] || 0;
  return {
    kind: "buy", sector: stock.sector, sectorNow, sectorAfter: sectorNow + p.sizePct,
    cashNow: portfolio.cashPct, cashAfter: +(portfolio.cashPct - p.sizePct).toFixed(1),
  };
}

export default function Memo({ p, mandate, portfolio, stock }: { p: Proposal; mandate: Mandate | null; portfolio: PortfolioView | null; stock?: Stock }) {
  const impact = mandate && portfolio && stock ? impactOf(p, portfolio, stock) : null;

  const date = new Date(p.createdAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

  return (
    <article className="rise mx-auto max-w-[780px] px-12 py-10">
      <div className="flex items-center gap-2 text-meta text-muted">
        <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-need" />{p.action === "review" ? "Position review" : "Investment proposal"}, {date}
      </div>
      <div className="mt-2 flex items-start gap-5">
        <div className="min-w-0 flex-1">
          <h2 className="display text-[38px] leading-[1.1]">
            {p.action === "review" ? `Review ${p.ticker}` : `Buy ${p.ticker}`}
            {p.action !== "review" && <span className="text-muted"> as a {p.sizePct}% {p.bucket}</span>}
          </h2>
          <p className="mt-1.5 text-ui text-muted">{stock?.name}, {stock?.sector}</p>
        </div>
        {stock && <ClockDial value={stock.valueClock.phase} price={stock.priceClock.phase} />}
      </div>

      {impact && mandate && (
        <div className="mt-8 grid grid-cols-3 gap-px overflow-hidden rounded-xl border border-line bg-line">
          {impact.kind === "buy" ? (
            <>
              <ImpactCell label="Position size" value={`${p.sizePct}%`} sub={`limit ${mandate.maxPositionPct}%`} />
              <ImpactCell label={`${impact.sector} exposure`} value={`${impact.sectorNow}% → ${impact.sectorAfter}%`} sub={`limit ${mandate.maxSectorPct}%`} warn={impact.sectorAfter > mandate.maxSectorPct * 0.9} />
              <ImpactCell label="Cash" value={`${impact.cashNow}% → ${impact.cashAfter}%`} sub="after execution" />
            </>
          ) : (
            <>
              <ImpactCell label="Current weight" value={`${impact.weight}%`} />
              <ImpactCell label="From peak" value={`−${impact.dd.toFixed(1)}%`} warn sub={`review line −${mandate.reviewDrawdownPct}%`} />
              <ImpactCell label="Automatic exit at" value={`−${mandate.autoExitDrawdownPct}%`} sub="pre-approved in policy" />
            </>
          )}
        </div>
      )}

      <Section title="Thesis" aside={p.aiGenerated ? <span className="flex items-center gap-1 text-micro font-normal text-muted"><Sparkles size={12} aria-hidden /> Drafted by the analyst model</span> : null}>
        <p className="text-[16px] leading-[1.75] text-ink/90">{p.thesis}</p>
      </Section>

      {p.memory && (
        <Section title="From fund memory" icon={<Brain size={13} />}>
          <p className="rounded-lg bg-paper p-4 text-sm leading-relaxed text-ink/80">{p.memory}</p>
        </Section>
      )}

      <Section title="Kill signals" icon={<ShieldAlert size={13} />} aside={<span className="text-micro font-normal text-muted">Monitored after approval</span>}>
        <ol className="space-y-2">
          {p.killSignals.map((k, i) => (
            <li key={k} className="flex gap-3 text-body leading-relaxed">
              <span className="num mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-paper text-micro text-muted">{i + 1}</span>{k}
            </li>
          ))}
        </ol>
      </Section>

      {p.sources.length > 0 && (
        <Section title="Sources">
          <ul className="space-y-1.5">
            {p.sources.map((s) => (
              <li key={s.url}><a href={s.url} target="_blank" rel="noreferrer" className="inline-flex items-start gap-1 text-sm text-accent hover:underline">{s.title} <ExternalLink size={12} aria-hidden className="mt-1 shrink-0" /></a></li>
            ))}
          </ul>
        </Section>
      )}

      {p.status === "pending" && mandate
        ? <SignBlock p={p} mandate={mandate} />
        : (
          <div className={cn("mt-10 rounded-lg border p-5", p.status === "approved" ? "border-act/20 bg-act-soft" : "border-block/20 bg-block-soft")}>
            <div className={cn("text-sm font-semibold", p.status === "approved" ? "text-act" : "text-block")}>{p.status === "approved" ? "Approved" : "Rejected"}</div>
            <div className="mt-1 text-sm">
              <span className="sign text-xl">{p.decidedBy}</span>
              <span className="num ml-3 text-xs text-muted">{p.decidedAt && fmtTime(p.decidedAt)}</span>
            </div>
            {p.reason && <p className="mt-2 text-sm text-ink/80">{p.reason}</p>}
          </div>
        )}
    </article>
  );
}

function Section({ title, children, icon, aside }: { title: string; children: ReactNode; icon?: ReactNode; aside?: ReactNode }) {
  return (
    <section className="mt-9">
      <h3 className="mb-3 flex items-center gap-1.5 border-b border-line pb-2 text-small font-medium text-ink/70">
        {icon}{title}<span className="ml-auto">{aside}</span>
      </h3>
      {children}
    </section>
  );
}

function ImpactCell({ label, value, sub, warn }: { label: string; value: string; sub?: string; warn?: boolean }) {
  return (
    <div className="bg-card px-5 py-4">
      <div className="text-label text-muted">{label}</div>
      <div className={cn("display num mt-1 text-[22px] leading-none", warn && "text-need")}>{value}</div>
      {sub && <div className="mt-1.5 text-caption text-muted">{sub}</div>}
    </div>
  );
}
