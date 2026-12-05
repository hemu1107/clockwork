"use client";
import { Fragment, useMemo, useState } from "react";
import { ChevronRight, Download, ExternalLink, Search } from "lucide-react";
import { api } from "@/lib/api";
import { useLive } from "@/lib/hooks/useLive";
import type { LedgerEntry, Tier } from "@/lib/types";
import { Button, TierBadge, cn } from "@/components/ui";

const label = (e: LedgerEntry) =>
  e.tier === "act" ? "Agent acted" : e.tier === "block" ? "Blocked" : e.tier === "sign" ? "Signed" : "Proposed";

function toCsv(rows: LedgerEntry[]) {
  const esc = (v: string) => `"${(v ?? "").replace(/"/g, '""')}"`;
  const head = ["Timestamp", "Type", "Ticker", "Action", "Rule", "Accountable", "Signed by", "Detail", "Sources"];
  const body = rows.map((e) => [e.ts, label(e), e.ticker, e.action, e.rule, e.owner, e.approvedBy ?? "", e.detail, e.sources.map((s) => s.url).join(" ")].map(esc).join(","));
  return [head.join(","), ...body].join("\n");
}

export default function AuditPage() {
  const { data: rows } = useLive(api.ledger);
  const [filter, setFilter] = useState<Tier | "all">("all");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(null);

  const shown = useMemo(() => (rows ?? []).filter((r) =>
    (filter === "all" || r.tier === filter) &&
    (!q.trim() || `${r.ticker} ${r.action} ${r.rule} ${r.approvedBy ?? ""} ${r.detail}`.toLowerCase().includes(q.trim().toLowerCase()))), [rows, filter, q]);

  const exportCsv = () => {
    const blob = new Blob([toCsv(shown)], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `clockwork-audit-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const count = (t: Tier) => rows?.filter((r) => r.tier === t).length ?? 0;

  return (
    <div className="mx-auto max-w-[1280px]">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Who owns this decision?</h2>
          <p className="mt-0.5 text-sm text-muted">Every action the agent took, proposed or refused, with the rule it followed and the person accountable.</p>
        </div>
        <Button variant="outline" size="sm" onClick={exportCsv} disabled={!shown.length}><Download size={14} /> Export CSV</Button>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative">
          <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search ticker, rule or person"
            className="h-8 w-64 rounded-md border border-line bg-card pl-8 pr-3 text-[13px] outline-none focus:border-accent" />
        </div>
        {([["all", "All", rows?.length ?? 0], ["act", "Agent acted", count("act")], ["propose", "Proposed", count("propose")], ["sign", "Signed", count("sign")], ["block", "Blocked", count("block")]] as const).map(([k, l, n]) => (
          <button key={k} onClick={() => setFilter(k)}
            className={cn("rounded-md border px-2.5 py-1 text-[12.5px]", filter === k ? "border-ink bg-ink text-white" : "border-line bg-card text-ink/75 hover:bg-paper")}>
            {l}<span className={cn("num ml-1.5", filter === k ? "text-white/70" : "text-muted")}>{n}</span>
          </button>
        ))}
      </div>

      <div className="overflow-hidden rounded-xl border border-line bg-card">
        <table className="w-full text-sm">
          <thead className="border-b border-line bg-paper/60 text-left text-xs text-muted">
            <tr>
              <th className="w-8" />
              {["Time", "Type", "Ticker", "Action", "Rule applied", "Accountable"].map((h) => <th key={h} className="px-4 py-2.5 font-medium">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {shown.map((e) => (
              <Fragment key={e.id}>
                <tr onClick={() => setOpen(open === e.id ? null : e.id)} className="cursor-pointer border-b border-line hover:bg-paper">
                  <td className="pl-3 text-muted"><ChevronRight size={14} className={cn("transition", open === e.id && "rotate-90")} /></td>
                  <td className="num whitespace-nowrap px-4 py-2.5 text-[12.5px] text-muted">{new Date(e.ts).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", second: "2-digit" })}</td>
                  <td className="px-4 py-2.5"><TierBadge tier={e.tier} label={label(e)} /></td>
                  <td className="num px-4 py-2.5 font-medium">{e.ticker}</td>
                  <td className="whitespace-nowrap px-4 py-2.5">{e.action}</td>
                  <td className="max-w-[420px] truncate px-4 py-2.5 text-ink/75" title={e.rule}>{e.rule}</td>
                  <td className="whitespace-nowrap px-4 py-2.5">{e.approvedBy || e.owner}{e.tier === "act" && <span className="text-muted"> · pre-approved</span>}{e.tier === "propose" && <span className="text-muted"> · to sign</span>}{e.tier === "sign" && <span className="text-muted"> · signed</span>}</td>
                </tr>
                {open === e.id && (
                  <tr className="border-b border-line bg-paper/50">
                    <td />
                    <td colSpan={6} className="px-4 py-4">
                      <dl className="grid gap-x-6 gap-y-2 text-[13px] sm:grid-cols-[120px_1fr]">
                        <dt className="text-muted">Rule</dt><dd>{e.rule}</dd>
                        <dt className="text-muted">Detail</dt><dd className="text-ink/80">{e.detail}</dd>
                        <dt className="text-muted">Owner</dt><dd>{e.owner}{e.approvedBy && e.approvedBy !== e.owner ? ` · signed by ${e.approvedBy}` : ""}</dd>
                        <dt className="text-muted">Record ID</dt><dd className="num text-muted">{e.id}</dd>
                        {e.sources.length > 0 && <><dt className="text-muted">Sources</dt><dd className="space-y-1">{e.sources.map((s, i) => s.url.startsWith("http")
                          ? <a key={i} href={s.url} target="_blank" rel="noreferrer" className="flex items-start gap-1 text-accent hover:underline">{s.title}<ExternalLink size={11} className="mt-1 shrink-0" /></a>
                          : <div key={i} className="text-muted">{s.title} (stress test)</div>)}</dd></>}
                      </dl>
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
            {rows && shown.length === 0 && <tr><td colSpan={7} className="px-4 py-10 text-center text-muted">No records yet. Click Run agent to start.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
