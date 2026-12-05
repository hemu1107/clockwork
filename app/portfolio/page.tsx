"use client";
import { useCallback, useEffect, useState } from "react";
import { PenLine, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { api, emitRefresh, REFRESH, type PortfolioView } from "@/lib/api";
import type { Mandate } from "@/lib/types";
import { Button, Card, Dialog, SectionTitle, cn, fmtTime } from "@/components/ui";

const ACTION_LABELS: Record<string, string> = {
  exit_on_drawdown: "Exit a position automatically at the drawdown limit",
  trim_over_max_position: "Trim any position above the size limit",
};

export default function PortfolioPage() {
  const [p, setP] = useState<PortfolioView | null>(null);
  const [m, setM] = useState<Mandate | null>(null);
  const [draft, setDraft] = useState<Mandate | null>(null);
  const [signOpen, setSignOpen] = useState(false);

  const load = useCallback(async () => {
    try {
      const [pp, mm] = await Promise.all([api.portfolio(), api.mandate()]);
      setP(pp);
      setM(mm);
      setDraft(mm);
    } catch (e) {
      toast.error((e as Error).message);
    }
  }, []);
  useEffect(() => {
    load();
    window.addEventListener(REFRESH, load);
    return () => window.removeEventListener(REFRESH, load);
  }, [load]);

  const dirty = m && draft && JSON.stringify(m) !== JSON.stringify(draft);

  return (
    <div className="mx-auto max-w-[1100px]">
      <SectionTitle title="Portfolio & Mandate" sub="The mandate is the agent's job description. Changing it requires a signature." />

      <div className="grid gap-5 lg:grid-cols-[1.35fr_1fr]">
        <div className="space-y-5">
          <Card className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
              <h3 className="font-semibold">Holdings</h3>
              <span className="num text-sm text-muted">Cash {p?.cashPct ?? "–"}%</span>
            </div>
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-muted">
                <tr className="border-b border-line">
                  {["Ticker", "Bucket", "Weight", "Cost", "Price", "From peak"].map((h) => <th key={h} className="px-5 py-2.5 font-medium">{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {p?.holdings.map((h) => {
                  const warn = m && h.drawdownPct >= m.reviewDrawdownPct;
                  return (
                    <tr key={h.ticker} className="border-b border-line last:border-0">
                      <td className="num px-5 py-3 font-medium">{h.ticker}</td>
                      <td className="px-5 py-3 capitalize text-muted">{h.bucket}</td>
                      <td className="num px-5 py-3">{h.weightPct}%</td>
                      <td className="num px-5 py-3 text-muted">${h.costBasis.toFixed(2)}</td>
                      <td className="num px-5 py-3">${h.price.toFixed(2)}</td>
                      <td className={cn("num px-5 py-3", warn ? (m && h.drawdownPct >= m.autoExitDrawdownPct ? "text-block" : "text-need") : "text-muted")}>
                        {h.drawdownPct > 0 ? `-${h.drawdownPct.toFixed(1)}%` : "0.0%"}
                      </td>
                    </tr>
                  );
                })}
                {p && p.holdings.length === 0 && <tr><td colSpan={6} className="px-5 py-6 text-center text-muted">No holdings.</td></tr>}
              </tbody>
            </table>
          </Card>

          <Card className="p-5">
            <h3 className="mb-4 font-semibold">Sector exposure</h3>
            <div className="space-y-3.5">
              {p && m && Object.entries(p.sectorExposure).sort((a, b) => b[1] - a[1]).map(([sector, pct]) => (
                <div key={sector}>
                  <div className="mb-1 flex justify-between text-[13px]"><span>{sector}</span><span className="num text-muted">{pct}% / {m.maxSectorPct}%</span></div>
                  <div className="relative h-2 rounded-full bg-paper">
                    <div className={cn("h-2 rounded-full", pct > m.maxSectorPct ? "bg-block" : "bg-accent")} style={{ width: `${Math.min(100, pct)}%` }} />
                    <div className="absolute -top-1 h-4 w-px bg-ink/60" style={{ left: `${m.maxSectorPct}%` }} title="Limit" />
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {draft && m && (
          <Card className="h-fit p-5">
            <div className="flex items-center gap-2">
              <ShieldCheck size={18} className="text-accent" />
              <h3 className="font-semibold">Mandate</h3>
            </div>
            <p className="num mt-1 text-xs text-muted">Approved by {m.approvedBy} · {fmtTime(m.approvedAt)}</p>

            <div className="mt-5 space-y-5">
              <Slider label="Max single position" value={draft.maxPositionPct} min={5} max={30} onChange={(v) => setDraft({ ...draft, maxPositionPct: v })} />
              <Slider label="Max sector exposure" value={draft.maxSectorPct} min={15} max={70} onChange={(v) => setDraft({ ...draft, maxSectorPct: v })} />
              <Slider label="Review thesis at drawdown" value={draft.reviewDrawdownPct} min={5} max={30} onChange={(v) => setDraft({ ...draft, reviewDrawdownPct: v })} />
              <Slider label="Automatic exit at drawdown" value={draft.autoExitDrawdownPct} min={10} max={50} onChange={(v) => setDraft({ ...draft, autoExitDrawdownPct: v })} />
            </div>

            <h4 className="mt-6 text-xs font-semibold uppercase tracking-wider text-muted">Pre-approved automatic actions</h4>
            <div className="mt-2 space-y-2">
              {Object.entries(ACTION_LABELS).map(([k, label]) => (
                <label key={k} className="flex items-start gap-2.5 text-sm">
                  <input type="checkbox" className="mt-0.5 accent-[#1E3A8A]" checked={draft.preApprovedAutoActions.includes(k)}
                    onChange={(e) => setDraft({ ...draft, preApprovedAutoActions: e.target.checked ? [...draft.preApprovedAutoActions, k] : draft.preApprovedAutoActions.filter((x) => x !== k) })} />
                  {label}
                </label>
              ))}
              <p className="text-xs text-muted">These only ever reduce risk. Anything that adds risk always needs a signature.</p>
            </div>

            <h4 className="mt-6 text-xs font-semibold uppercase tracking-wider text-muted">Veto keywords (block on sight)</h4>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {draft.vetoKeywords.map((k) => <span key={k} className="rounded-md bg-block-soft px-2 py-0.5 text-xs text-block">{k}</span>)}
            </div>

            <Button className="mt-6 w-full" disabled={!dirty} onClick={() => setSignOpen(true)}><PenLine size={15} /> Sign changes</Button>
            {dirty && <Button variant="ghost" className="mt-2 w-full" onClick={() => setDraft(m)}>Discard</Button>}
          </Card>
        )}
      </div>

      {signOpen && draft && m && (
        <SignMandate owner={m.owner} onClose={() => setSignOpen(false)}
          onSign={async (signer) => {
            await api.putMandate({ ...draft, signer });
            toast.success(`Mandate updated and signed by ${signer}`);
            setSignOpen(false);
            emitRefresh();
          }} />
      )}
    </div>
  );
}

function Slider({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <div>
      <div className="mb-1.5 flex justify-between text-sm"><span>{label}</span><span className="num font-medium">{value}%</span></div>
      <input type="range" min={min} max={max} value={value} onChange={(e) => onChange(+e.target.value)} className="w-full accent-[#1E3A8A]" />
    </div>
  );
}

function SignMandate({ owner, onClose, onSign }: { owner: string; onClose: () => void; onSign: (s: string) => Promise<void> }) {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const ok = name.trim().toLowerCase() === owner.trim().toLowerCase();
  return (
    <Dialog open onClose={onClose} title="Sign mandate changes">
      <p className="text-sm text-muted">The agent will follow the new limits from its next scan. Your signature is recorded as the approver.</p>
      <label className="mt-4 block text-xs font-medium text-muted">Type your full name to sign ({owner})</label>
      <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder={owner}
        className="mt-1.5 h-11 w-full rounded-lg border border-line px-3 text-[17px] italic outline-none focus:border-accent" style={{ fontFamily: "Georgia, serif" }} />
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>Cancel</Button>
        <Button disabled={!ok || busy} onClick={async () => { setBusy(true); try { await onSign(name.trim()); } catch (e) { toast.error((e as Error).message); } finally { setBusy(false); } }}>Sign</Button>
      </div>
    </Dialog>
  );
}
