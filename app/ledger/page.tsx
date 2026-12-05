"use client";
import { useCallback, useEffect, useState } from "react";
import { ExternalLink, UserRound } from "lucide-react";
import { toast } from "sonner";
import { api, REFRESH } from "@/lib/api";
import type { LedgerEntry, Tier } from "@/lib/types";
import { Empty, SectionTitle, TierBadge, cn, fmtTime } from "@/components/ui";

const DOT: Record<Tier, string> = { act: "bg-act", propose: "bg-need", block: "bg-block" };

export default function LedgerPage() {
  const [rows, setRows] = useState<LedgerEntry[] | null>(null);
  const [filter, setFilter] = useState<Tier | "all">("all");

  const load = useCallback(async () => {
    try {
      setRows(await api.ledger());
    } catch (e) {
      toast.error((e as Error).message);
    }
  }, []);
  useEffect(() => {
    load();
    window.addEventListener(REFRESH, load);
    return () => window.removeEventListener(REFRESH, load);
  }, [load]);

  const shown = rows?.filter((r) => filter === "all" || r.tier === filter) ?? [];

  return (
    <div className="mx-auto max-w-[900px]">
      <SectionTitle title="Who owns this decision?" sub="Every action the agent took, proposed or refused, with the rule it followed and the person accountable." />

      <div className="mb-6 flex gap-1.5">
        {(["all", "act", "propose", "block"] as const).map((t) => (
          <button key={t} onClick={() => setFilter(t)}
            className={cn("rounded-full border px-3 py-1 text-[13px]", filter === t ? "border-accent bg-accent text-white" : "border-line bg-card")}>
            {t === "all" ? "All" : t === "act" ? "Agent acted" : t === "propose" ? "Needs you / signed" : "Blocked"}
          </button>
        ))}
      </div>

      {rows && shown.length === 0 && <Empty title="No decisions yet" sub="Run an agent scan to start the log." />}

      <ol className="relative ml-3 border-l border-line">
        {shown.map((e) => (
          <li key={e.id} className="fade-in relative mb-5 ml-6">
            <span className={cn("absolute -left-[31px] top-5 h-2.5 w-2.5 rounded-full ring-4 ring-paper", DOT[e.tier])} />
            <div className="rounded-xl border border-line bg-card p-5">
              <div className="flex flex-wrap items-center gap-2">
                <TierBadge tier={e.tier} label={e.tier === "propose" && e.approvedBy ? "Signed" : undefined} />
                <span className="num font-medium">{e.ticker}</span>
                <span className="text-sm">{e.action}</span>
                <span className="num ml-auto text-xs text-muted">{fmtTime(e.ts)}</span>
              </div>
              <div className="mt-3 grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-[110px_1fr]">
                <span className="text-muted">Rule</span><span>{e.rule}</span>
                <span className="text-muted">Detail</span><span className="text-ink/80">{e.detail}</span>
                <span className="text-muted">Accountable</span>
                <span className="flex items-center gap-1.5"><UserRound size={14} className="text-muted" />
                  {e.approvedBy ? <><b className="font-medium">{e.approvedBy}</b>{e.tier === "act" ? " (approved this rule in advance)" : " (signed)"}</> : <>{e.owner} <span className="text-muted">{e.tier === "block" ? "(owner of the mandate rule)" : "(asked to sign)"}</span></>}
                </span>
              </div>
              {e.sources.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2 border-t border-line pt-3">
                  {e.sources.map((s, i) => s.url.startsWith("http") ? (
                    <a key={i} href={s.url} target="_blank" rel="noreferrer" className="inline-flex max-w-full items-center gap-1 truncate rounded-md bg-paper px-2 py-1 text-xs text-accent hover:underline">
                      <span className="truncate">{s.title}</span> <ExternalLink size={11} className="shrink-0" />
                    </a>
                  ) : (
                    <span key={i} className="rounded-md bg-paper px-2 py-1 text-xs text-muted">{s.title} (simulated)</span>
                  ))}
                </div>
              )}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
