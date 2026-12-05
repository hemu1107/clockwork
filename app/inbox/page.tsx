"use client";
import { useCallback, useEffect, useState } from "react";
import { Brain, ExternalLink, PenLine, ShieldAlert, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { api, emitRefresh, REFRESH } from "@/lib/api";
import type { Proposal } from "@/lib/types";
import { Button, Card, Dialog, Empty, SectionTitle, TierBadge, fmtTime } from "@/components/ui";

export default function InboxPage() {
  const [items, setItems] = useState<Proposal[] | null>(null);
  const [owner, setOwner] = useState("");
  const [signing, setSigning] = useState<{ p: Proposal; mode: "approve" | "reject" } | null>(null);

  const load = useCallback(async () => {
    try {
      const [ps, m] = await Promise.all([api.proposals(), api.mandate()]);
      setItems(ps);
      setOwner(m.owner);
    } catch (e) {
      toast.error((e as Error).message);
    }
  }, []);

  useEffect(() => {
    load();
    window.addEventListener(REFRESH, load);
    return () => window.removeEventListener(REFRESH, load);
  }, [load]);

  const pending = items?.filter((p) => p.status === "pending") ?? [];
  const decided = items?.filter((p) => p.status !== "pending") ?? [];

  return (
    <div className="mx-auto max-w-[900px]">
      <SectionTitle title="Inbox" sub="Anything that adds risk waits here. Nothing moves until a named person signs." />

      {items && pending.length === 0 && <Empty title="Nothing needs your signature" sub="Run an agent scan from the Clock Board to look for new opportunities." />}

      <div className="space-y-4">
        {pending.map((p) => (
          <Card key={p.id} className="fade-in p-6">
            <div className="flex flex-wrap items-center gap-2">
              <TierBadge tier="propose" />
              <span className="num text-lg font-medium">{p.ticker}</span>
              <span className="text-sm text-muted">
                {p.action === "review" ? "Thesis review required" : `Proposed ${p.action} · ${p.sizePct}% · ${p.bucket}`}
              </span>
              {p.aiGenerated && <span className="ml-auto flex items-center gap-1 text-[11px] text-muted"><Sparkles size={12} /> Memo by Gemini</span>}
            </div>

            <h4 className="mt-5 text-xs font-semibold uppercase tracking-wider text-muted">Thesis</h4>
            <p className="mt-1.5 text-[15px] leading-relaxed">{p.thesis}</p>

            {p.memory && (
              <div className="mt-5 rounded-lg border border-line bg-paper p-4">
                <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted"><Brain size={13} /> From fund memory (Cognee)</h4>
                <p className="mt-1.5 text-sm leading-relaxed text-ink/80">{p.memory}</p>
              </div>
            )}

            <h4 className="mt-5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted">
              <ShieldAlert size={13} /> Kill signals (what would prove this wrong)
            </h4>
            <ol className="mt-2 space-y-1.5">
              {p.killSignals.map((k, i) => (
                <li key={i} className="flex gap-3 text-sm">
                  <span className="num grid h-5 w-5 shrink-0 place-items-center rounded-full bg-paper text-[11px] text-muted">{i + 1}</span>
                  {k}
                </li>
              ))}
            </ol>

            {p.sources.length > 0 && (
              <>
                <h4 className="mt-5 text-xs font-semibold uppercase tracking-wider text-muted">Sources</h4>
                <ul className="mt-1.5 space-y-1">
                  {p.sources.map((s, i) => (
                    <li key={i}>
                      <a href={s.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm text-accent hover:underline">
                        {s.title} <ExternalLink size={12} />
                      </a>
                    </li>
                  ))}
                </ul>
              </>
            )}

            <div className="mt-6 flex items-center justify-between border-t border-line pt-4">
              <span className="num text-xs text-muted">Raised {fmtTime(p.createdAt)} · Owner: {owner}</span>
              <div className="flex gap-2">
                <Button variant="danger" onClick={() => setSigning({ p, mode: "reject" })}>Reject</Button>
                <Button onClick={() => setSigning({ p, mode: "approve" })}><PenLine size={15} /> Sign & approve</Button>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {decided.length > 0 && (
        <div className="mt-10">
          <h3 className="mb-3 text-sm font-semibold text-muted">Decided</h3>
          <div className="divide-y divide-line rounded-xl border border-line bg-card">
            {decided.map((p) => (
              <div key={p.id} className="flex items-center gap-3 px-4 py-3 text-sm">
                <span className="num w-14 font-medium">{p.ticker}</span>
                <span className="flex-1 text-muted">{p.action} · {p.sizePct}%</span>
                <span className={p.status === "approved" ? "text-act" : "text-block"}>{p.status}</span>
                <span className="num text-xs text-muted">by {p.decidedBy} · {p.decidedAt && fmtTime(p.decidedAt)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <SignDialog owner={owner} state={signing} onClose={() => setSigning(null)} onDone={() => { setSigning(null); emitRefresh(); }} />
    </div>
  );
}

function SignDialog({ owner, state, onClose, onDone }: {
  owner: string; state: { p: Proposal; mode: "approve" | "reject" } | null; onClose: () => void; onDone: () => void;
}) {
  const [name, setName] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { setName(""); setReason(""); }, [state]);
  if (!state) return null;
  const matches = name.trim().toLowerCase() === owner.trim().toLowerCase();
  const { p, mode } = state;

  const submit = async () => {
    setBusy(true);
    try {
      if (mode === "approve") await api.approve(p.id, name.trim());
      else await api.reject(p.id, name.trim(), reason);
      toast.success(mode === "approve" ? `${p.ticker} approved and signed by ${name.trim()}` : `${p.ticker} rejected by ${name.trim()}`);
      onDone();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onClose={onClose} title={mode === "approve" ? `Sign to approve ${p.ticker}` : `Sign to reject ${p.ticker}`}>
      <p className="text-sm text-muted">
        {mode === "approve"
          ? `This adds ${p.action === "review" ? "no new" : `${p.sizePct}%`} risk to the portfolio. Your name will be attached to this decision in the log.`
          : "Your name and reason will be recorded in the Decision Log."}
      </p>
      {mode === "reject" && (
        <textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason (optional)" rows={2}
          className="mt-4 w-full rounded-lg border border-line p-2.5 text-sm outline-none focus:border-accent" />
      )}
      <label className="mt-4 block text-xs font-medium text-muted">Type your full name to sign ({owner})</label>
      <input autoFocus value={name} onChange={(e) => setName(e.target.value)}
        className="mt-1.5 h-11 w-full rounded-lg border border-line px-3 text-[17px] italic outline-none focus:border-accent"
        style={{ fontFamily: "Georgia, serif" }} placeholder={owner} />
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>Cancel</Button>
        <Button variant={mode === "approve" ? "primary" : "danger"} disabled={!matches || busy} onClick={submit}>
          {mode === "approve" ? "Sign & approve" : "Sign & reject"}
        </Button>
      </div>
    </Dialog>
  );
}
