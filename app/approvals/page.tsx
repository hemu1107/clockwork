"use client";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Brain, ExternalLink, Loader2, ShieldAlert, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { api, emitRefresh, type PortfolioView } from "@/lib/api";
import { ago, useLive } from "@/lib/hooks/useLive";
import type { Mandate, Proposal, Stock } from "@/lib/types";
import ClockDial from "@/components/ClockDial";
import { Button, Empty, cn, fmtTime } from "@/components/ui";

export default function Page() {
  return <Suspense fallback={<div className="grid h-64 place-items-center text-muted"><Loader2 className="animate-spin" /></div>}><Approvals /></Suspense>;
}

function Approvals() {
  const { data: proposals } = useLive(api.proposals);
  const { data: mandate } = useLive(api.mandate);
  const { data: portfolio } = useLive(api.portfolio);
  const { data: stocks } = useLive(api.stocks);
  const params = useSearchParams();
  const router = useRouter();
  const [tab, setTab] = useState<"pending" | "decided">("pending");

  const pending = proposals?.filter((p) => p.status === "pending") ?? [];
  const decided = proposals?.filter((p) => p.status !== "pending") ?? [];
  const list = tab === "pending" ? pending : decided;
  const selectedId = params.get("id");
  const selected = list.find((p) => p.id === selectedId) ?? list[0] ?? null;

  useEffect(() => {
    if (selectedId && proposals && !proposals.find((p) => p.id === selectedId)) router.replace("/approvals");
  }, [selectedId, proposals, router]);

  return (
    <div className="mx-auto flex h-[calc(100vh-8rem)] max-w-[1320px] overflow-hidden rounded-2xl border border-line bg-card elev">
      {/* List */}
      <div className="flex w-[340px] shrink-0 flex-col border-r border-line bg-[#fafbfc]">
        <div className="flex gap-5 border-b border-line px-5">
          {(["pending", "decided"] as const).map((t) => (
            <button key={t} onClick={() => { setTab(t); router.replace("/approvals"); }}
              className={cn("-mb-px border-b-2 py-3 text-[13.5px]", tab === t ? "border-accent font-medium" : "border-transparent text-muted hover:text-ink")}>
              {t === "pending" ? "Needs signature" : "Decided"}
              <span className="num ml-1.5 text-xs text-muted">{t === "pending" ? pending.length : decided.length}</span>
            </button>
          ))}
        </div>
        <ul className="flex-1 overflow-y-auto">
          {proposals && list.length === 0 && (
            <li className="p-6 text-center text-sm text-muted">{tab === "pending" ? "Nothing needs your signature." : "No decisions yet."}</li>
          )}
          {list.map((p) => (
            <li key={p.id}>
              <button onClick={() => router.replace(`/approvals?id=${p.id}`)}
                className={cn("w-full border-b border-line px-5 py-3.5 text-left transition",
                  selected?.id === p.id ? "relative bg-card shadow-[inset_3px_0_0_#2f4fe0]" : "hover:bg-card")}>
                <div className="flex items-center gap-2">
                  <span className="num font-medium">{p.ticker}</span>
                  <span className="text-[13px] text-ink/80">{p.action === "review" ? "Thesis review" : `Buy ${p.sizePct}%`}</span>
                  <span className="num ml-auto text-[11px] text-muted">{ago(p.decidedAt || p.createdAt)}</span>
                </div>
                <p className="mt-1 line-clamp-2 text-[12.5px] text-muted">{p.thesis}</p>
                {p.status !== "pending" && (
                  <p className={cn("mt-1.5 text-[11.5px] font-medium", p.status === "approved" ? "text-act" : "text-block")}>
                    {p.status === "approved" ? "Approved" : "Rejected"} by {p.decidedBy}
                  </p>
                )}
              </button>
            </li>
          ))}
        </ul>
      </div>

      {/* Memo */}
      <div className="flex-1 overflow-y-auto">
        {!proposals ? (
          <div className="grid h-full place-items-center text-muted"><Loader2 className="animate-spin" /></div>
        ) : !selected ? (
          <div className="p-10"><Empty title="Nothing selected" sub="New proposals appear here after each agent run." /></div>
        ) : (
          <Memo key={selected.id} p={selected} mandate={mandate} portfolio={portfolio} stock={stocks?.find((s) => s.ticker === selected.ticker)} />
        )}
      </div>
    </div>
  );
}

function Memo({ p, mandate, portfolio, stock }: { p: Proposal; mandate: Mandate | null; portfolio: PortfolioView | null; stock?: Stock }) {
  const impact = useMemo(() => {
    if (!mandate || !portfolio || !stock) return null;
    const sectorNow = portfolio.sectorExposure[stock.sector] || 0;
    if (p.action === "review") {
      const h = portfolio.holdings.find((x) => x.ticker === p.ticker);
      return { kind: "review" as const, weight: h?.weightPct ?? 0, dd: h?.drawdownPct ?? 0 };
    }
    return {
      kind: "buy" as const,
      sector: stock.sector, sectorNow, sectorAfter: sectorNow + p.sizePct,
      cashNow: portfolio.cashPct, cashAfter: +(portfolio.cashPct - p.sizePct).toFixed(1),
    };
  }, [p, mandate, portfolio, stock]);

  const date = new Date(p.createdAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

  return (
    <article className="rise mx-auto max-w-[780px] px-12 py-10">
      <div className="flex items-center gap-2 text-[12.5px] text-muted">
        <span className="h-1.5 w-1.5 rounded-full bg-need" />{p.action === "review" ? "Position review" : "Investment proposal"}, {date}
      </div>
      <div className="mt-2 flex items-start gap-5">
        <div className="min-w-0 flex-1">
          <h2 className="display text-[38px] leading-[1.1]">
            {p.action === "review" ? `Review ${p.ticker}` : `Buy ${p.ticker}`}
            {p.action !== "review" && <span className="text-muted"> as a {p.sizePct}% {p.bucket}</span>}
          </h2>
          <p className="mt-1.5 text-[14.5px] text-muted">{stock?.name}, {stock?.sector}</p>
        </div>
        {stock && <ClockDial value={stock.valueClock.phase} price={stock.priceClock.phase} />}
      </div>

      {/* Impact */}
      {impact && mandate && (
        <div className="mt-8 grid grid-cols-3 gap-px overflow-hidden rounded-xl border border-line bg-line">
          {impact.kind === "buy" ? (
            <>
              <Impact label="Position size" value={`${p.sizePct}%`} sub={`limit ${mandate.maxPositionPct}%`} />
              <Impact label={`${impact.sector} exposure`} value={`${impact.sectorNow}% → ${impact.sectorAfter}%`} sub={`limit ${mandate.maxSectorPct}%`} warn={impact.sectorAfter > mandate.maxSectorPct * 0.9} />
              <Impact label="Cash" value={`${impact.cashNow}% → ${impact.cashAfter}%`} sub="after execution" />
            </>
          ) : (
            <>
              <Impact label="Current weight" value={`${impact.weight}%`} />
              <Impact label="From peak" value={`−${impact.dd.toFixed(1)}%`} warn sub={`review line −${mandate.reviewDrawdownPct}%`} />
              <Impact label="Automatic exit at" value={`−${mandate.autoExitDrawdownPct}%`} sub="pre-approved in policy" />
            </>
          )}
        </div>
      )}

      <Section title="Thesis" aside={p.aiGenerated ? <span className="flex items-center gap-1 text-[11px] font-normal normal-case tracking-normal text-muted"><Sparkles size={12} /> Drafted by the analyst model</span> : null}>
        <p className="text-[16px] leading-[1.75] text-ink/90">{p.thesis}</p>
      </Section>

      {p.memory && (
        <Section title="From fund memory" icon={<Brain size={13} />}>
          <p className="rounded-lg bg-paper p-4 text-sm leading-relaxed text-ink/80">{p.memory}</p>
        </Section>
      )}

      <Section title="Kill signals" icon={<ShieldAlert size={13} />} aside={<span className="text-[11px] font-normal normal-case tracking-normal text-muted">Monitored after approval</span>}>
        <ol className="space-y-2">
          {p.killSignals.map((k, i) => (
            <li key={i} className="flex gap-3 text-[14px] leading-relaxed">
              <span className="num mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-paper text-[11px] text-muted">{i + 1}</span>{k}
            </li>
          ))}
        </ol>
      </Section>

      {p.sources.length > 0 && (
        <Section title="Sources">
          <ul className="space-y-1.5">
            {p.sources.map((s, i) => (
              <li key={i}><a href={s.url} target="_blank" rel="noreferrer" className="inline-flex items-start gap-1 text-sm text-accent hover:underline">{s.title} <ExternalLink size={12} className="mt-1 shrink-0" /></a></li>
            ))}
          </ul>
        </Section>
      )}

      {p.status === "pending" && mandate
        ? <SignBlock p={p} mandate={mandate} />
        : (
          <div className={cn("mt-10 rounded-lg border p-5", p.status === "approved" ? "border-[#bbf7d0] bg-act-soft" : "border-[#fecaca] bg-block-soft")}>
            <div className={cn("text-sm font-semibold", p.status === "approved" ? "text-act" : "text-block")}>{p.status === "approved" ? "Approved" : "Rejected"}</div>
            <div className="mt-1 text-sm">
              <span  className="sign text-xl">{p.decidedBy}</span>
              <span className="num ml-3 text-xs text-muted">{p.decidedAt && fmtTime(p.decidedAt)}</span>
            </div>
            {p.reason && <p className="mt-2 text-sm text-ink/80">{p.reason}</p>}
          </div>
        )}
    </article>
  );
}

function SignBlock({ p, mandate }: { p: Proposal; mandate: Mandate }) {
  const [name, setName] = useState("");
  const [reason, setReason] = useState("");
  const [mode, setMode] = useState<"approve" | "reject">("approve");
  const [busy, setBusy] = useState(false);
  const [stamped, setStamped] = useState<null | "approve" | "reject">(null);
  const ok = name.trim().toLowerCase() === mandate.owner.trim().toLowerCase();
  const policyDate = new Date(mandate.approvedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

  const submit = async () => {
    setBusy(true);
    try {
      if (mode === "approve") await api.approve(p.id, name.trim());
      else await api.reject(p.id, name.trim(), reason);
      setStamped(mode);
      await new Promise((r) => setTimeout(r, 1500));
      toast.success(mode === "approve" ? `${p.ticker} approved and signed` : `${p.ticker} rejected`);
      emitRefresh();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative mt-12 overflow-hidden rounded-2xl border border-line bg-[#fbfaf7] p-7">
      <span aria-hidden className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#e2cc9b] via-brass to-[#8a6d3b]" />
      {stamped && (
        <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center rounded-xl bg-card/70">
          <div className={cn("stamp rounded-lg border-[3px] px-6 py-3 text-center", stamped === "approve" ? "border-act text-act" : "border-block text-block")}>
            <div className="text-[22px] font-semibold tracking-[0.18em]">{stamped === "approve" ? "APPROVED" : "REJECTED"}</div>
            <div className="sign mt-0.5 text-2xl">{name.trim()}</div>
            <div className="num text-[11px] opacity-80">{new Date().toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</div>
          </div>
        </div>
      )}
      <div className="flex gap-1 rounded-md border border-line bg-card p-0.5 text-[13px] w-fit">
        {(["approve", "reject"] as const).map((m) => (
          <button key={m} onClick={() => setMode(m)} className={cn("rounded px-3 py-1 capitalize", mode === m ? (m === "approve" ? "bg-accent text-white" : "bg-block text-white") : "text-muted")}>{m}</button>
        ))}
      </div>
      <p className="mt-4 text-[13.5px] leading-relaxed text-ink/80">
        {mode === "approve"
          ? <>I approve this {p.action === "review" ? "position review and keep the position" : "trade"} under the Investment Policy signed {policyDate}, and accept accountability for it.</>
          : <>I reject this proposal. My name and reason will be recorded in the audit trail.</>}
      </p>
      {mode === "reject" && (
        <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={2} placeholder="Reason"
          className="mt-3 w-full rounded-lg border border-line bg-card p-2.5 text-sm outline-none focus:border-accent" />
      )}
      <div className="mt-5 flex items-end gap-4">
        <label className="flex-1">
          <span className="text-[12.5px] text-muted">Sign as {mandate.owner}</span>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder={mandate.owner}
            className="sign mt-1 h-12 w-full border-0 border-b border-brass/60 bg-transparent px-1 text-[28px] text-vault outline-none placeholder:text-ink/20 focus:border-brass"
             />
        </label>
        <Button variant={mode === "approve" ? "primary" : "danger"} disabled={!ok || busy} onClick={submit} className="h-10 px-5">
          {busy && <Loader2 size={14} className="animate-spin" />}{mode === "approve" ? "Sign & approve" : "Sign & reject"}
        </Button>
      </div>
    </div>
  );
}

function Section({ title, children, icon, aside }: { title: string; children: React.ReactNode; icon?: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <section className="mt-9">
      <h3 className="mb-3 flex items-center gap-1.5 border-b border-line pb-2 text-[13px] font-medium text-ink/70">
        {icon}{title}<span className="ml-auto">{aside}</span>
      </h3>
      {children}
    </section>
  );
}

function Impact({ label, value, sub, warn }: { label: string; value: string; sub?: string; warn?: boolean }) {
  return (
    <div className="bg-card px-5 py-4">
      <div className="text-[12px] text-muted">{label}</div>
      <div className={cn("display num mt-1 text-[22px] leading-none", warn && "text-need")}>{value}</div>
      {sub && <div className="mt-1.5 text-[11.5px] text-muted">{sub}</div>}
    </div>
  );
}
