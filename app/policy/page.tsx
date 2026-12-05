"use client";
import { useEffect, useState } from "react";
import { Ban, CheckCircle2, Loader2, PenLine, PenTool, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { api, emitRefresh } from "@/lib/api";
import { useLive } from "@/lib/hooks/useLive";
import type { Mandate } from "@/lib/types";
import { Button, Dialog, cn, fmtTime } from "@/components/ui";

const AUTO_ACTIONS: Record<string, string> = {
  exit_on_drawdown: "Exit a position once it falls past the automatic-exit line",
  trim_over_max_position: "Trim any position that grows above the position limit",
};

export default function PolicyPage() {
  const { data: m } = useLive(api.mandate);
  const [draft, setDraft] = useState<Mandate | null>(null);
  const [editing, setEditing] = useState(false);
  const [sign, setSign] = useState(false);
  const [kw, setKw] = useState("");

  useEffect(() => { if (m && !editing) setDraft(m); }, [m, editing]);
  if (!m || !draft) return <div className="grid h-64 place-items-center text-muted"><Loader2 className="animate-spin" /></div>;
  const d = editing ? draft : m;
  const dirty = JSON.stringify(m) !== JSON.stringify(draft);
  const set = (patch: Partial<Mandate>) => setDraft({ ...draft, ...patch });

  return (
    <div className="mx-auto max-w-[820px]">
      <article className="rounded-xl border border-line bg-card">
        <header className="flex items-start justify-between gap-6 border-b border-line px-10 py-8">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">Investment Policy Statement</div>
            <h2 className="mt-1.5 text-2xl font-semibold tracking-tight">Model portfolio · paper</h2>
            <p className="mt-1 text-sm text-muted">The rules the agent works under. It enforces them on every run and cites them in every decision.</p>
          </div>
          {!editing
            ? <Button variant="outline" size="sm" onClick={() => setEditing(true)}><PenLine size={14} /> Propose changes</Button>
            : <div className="flex gap-2">
                <Button variant="ghost" size="sm" onClick={() => { setEditing(false); setDraft(m); }}>Cancel</Button>
                <Button size="sm" disabled={!dirty} onClick={() => setSign(true)}><PenTool size={14} /> Sign changes</Button>
              </div>}
        </header>

        <div className="space-y-9 px-10 py-8">
          <Clause n="1" title="Position and concentration limits">
            <Row label="Maximum single position" value={d.maxPositionPct} editing={editing} min={5} max={30} onChange={(v) => set({ maxPositionPct: v })} />
            <Row label="Maximum sector exposure" value={d.maxSectorPct} editing={editing} min={15} max={70} onChange={(v) => set({ maxSectorPct: v })} />
            <Static label="Core allocation" value={`${d.coreAllocationPct[0]}–${d.coreAllocationPct[1]}%`} />
            <Static label="Satellite allocation" value={`${d.satelliteAllocationPct[0]}–${d.satelliteAllocationPct[1]}%`} />
          </Clause>

          <Clause n="2" title="Drawdown rules">
            <Row label="Thesis review required at" value={d.reviewDrawdownPct} prefix="−" editing={editing} min={5} max={30} onChange={(v) => set({ reviewDrawdownPct: v })} />
            <Row label="Automatic exit at" value={d.autoExitDrawdownPct} prefix="−" editing={editing} min={10} max={50} onChange={(v) => set({ autoExitDrawdownPct: v })} />
            <p className="pt-1 text-[13px] text-muted">Measured from each position&apos;s peak price since entry.</p>
          </Clause>

          <Clause n="3" title="Agent authority">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-lg border border-[#bbf7d0] bg-act-soft/60 p-4">
                <div className="mb-2.5 text-[13px] font-semibold text-act">May do without asking</div>
                <ul className="space-y-2.5">
                  {Object.entries(AUTO_ACTIONS).map(([k, label]) => {
                    const on = d.preApprovedAutoActions.includes(k);
                    return (
                      <li key={k} className="flex items-start gap-2 text-[13.5px]">
                        {editing
                          ? <input type="checkbox" checked={on} className="mt-1 accent-[#15803D]"
                              onChange={(e) => set({ preApprovedAutoActions: e.target.checked ? [...d.preApprovedAutoActions, k] : d.preApprovedAutoActions.filter((x) => x !== k) })} />
                          : <CheckCircle2 size={15} className={cn("mt-0.5 shrink-0", on ? "text-act" : "text-muted/40")} />}
                        <span className={cn(!on && !editing && "text-muted line-through")}>{label}</span>
                      </li>
                    );
                  })}
                  <li className="flex items-start gap-2 text-[13.5px]"><CheckCircle2 size={15} className="mt-0.5 shrink-0 text-act" />Research, score and monitor the universe</li>
                  <li className="flex items-start gap-2 text-[13.5px]"><CheckCircle2 size={15} className="mt-0.5 shrink-0 text-act" />Withdraw a pending proposal when new red-flag information arrives</li>
                </ul>
              </div>
              <div className="rounded-lg border border-[#fde68a] bg-need-soft/60 p-4">
                <div className="mb-2.5 text-[13px] font-semibold text-need">Always requires your signature</div>
                <ul className="space-y-2.5 text-[13.5px]">
                  {["Opening any new position", "Adding to an existing position", "Keeping a position past the review line", "Changing this policy"].map((t) => (
                    <li key={t} className="flex items-start gap-2"><PenTool size={14} className="mt-0.5 shrink-0 text-need" />{t}</li>
                  ))}
                </ul>
              </div>
            </div>
          </Clause>

          <Clause n="4" title="Prohibited situations">
            <p className="mb-3 text-[13.5px] text-ink/80">The agent blocks any new buy while news about the company contains:</p>
            <div className="flex flex-wrap gap-1.5">
              {d.vetoKeywords.map((k) => (
                <span key={k} className="inline-flex items-center gap-1 rounded-md border border-[#fecaca] bg-block-soft px-2 py-1 text-[12.5px] text-block">
                  <Ban size={12} />{k}
                  {editing && <button onClick={() => set({ vetoKeywords: d.vetoKeywords.filter((x) => x !== k) })} className="ml-0.5 opacity-60 hover:opacity-100"><X size={12} /></button>}
                </span>
              ))}
              {editing && (
                <form onSubmit={(e) => { e.preventDefault(); if (kw.trim()) { set({ vetoKeywords: [...d.vetoKeywords, kw.trim().toLowerCase()] }); setKw(""); } }} className="flex items-center gap-1">
                  <input value={kw} onChange={(e) => setKw(e.target.value)} placeholder="Add term" className="h-7 w-32 rounded-md border border-line px-2 text-[12.5px] outline-none focus:border-accent" />
                  <button className="grid h-7 w-7 place-items-center rounded-md border border-line text-muted hover:text-ink"><Plus size={13} /></button>
                </form>
              )}
            </div>
            <p className="mt-3 text-[13px] text-muted">Also blocked: any buy that would breach the limits in section 1.</p>
          </Clause>
        </div>

        <footer className="flex items-end justify-between gap-6 border-t border-line bg-paper/60 px-10 py-6">
          <div>
            <div className="text-[11px] font-medium uppercase tracking-wider text-muted">Signed</div>
            <div className="mt-1 text-2xl italic" style={{ fontFamily: "Georgia, serif" }}>{m.approvedBy}</div>
            <div className="num mt-0.5 text-xs text-muted">Portfolio Manager · effective {fmtTime(m.approvedAt)}</div>
          </div>
          <div className="text-right text-[12px] text-muted">Owner of record<br /><span className="text-ink/80">{m.owner}</span></div>
        </footer>
      </article>

      {sign && (
        <SignDialog owner={m.owner} onClose={() => setSign(false)} onSign={async (signer) => {
          await api.putMandate({ ...draft, signer });
          toast.success("Policy updated. The agent follows it from the next run.");
          setSign(false);
          setEditing(false);
          emitRefresh();
        }} />
      )}
    </div>
  );
}

function Clause({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="mb-3.5 flex items-baseline gap-3 text-[15px] font-semibold"><span className="num text-muted">{n}.</span>{title}</h3>
      <div className="space-y-2.5 pl-7">{children}</div>
    </section>
  );
}

function Static({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between border-b border-dashed border-line pb-2 text-[14px]">
      <span className="text-ink/80">{label}</span><span className="num">{value}</span>
    </div>
  );
}

function Row({ label, value, editing, min, max, prefix = "", onChange }: { label: string; value: number; editing: boolean; min: number; max: number; prefix?: string; onChange: (v: number) => void }) {
  if (!editing) return <Static label={label} value={`${prefix}${value}%`} />;
  return (
    <div className="border-b border-dashed border-line pb-2">
      <div className="flex items-baseline justify-between text-[14px]"><span className="text-ink/80">{label}</span><span className="num font-medium text-accent">{prefix}{value}%</span></div>
      <input type="range" min={min} max={max} value={value} onChange={(e) => onChange(+e.target.value)} className="mt-1 w-full accent-[#1E3A8A]" />
    </div>
  );
}

function SignDialog({ owner, onClose, onSign }: { owner: string; onClose: () => void; onSign: (s: string) => Promise<void> }) {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const ok = name.trim().toLowerCase() === owner.trim().toLowerCase();
  return (
    <Dialog open onClose={onClose} title="Sign policy changes">
      <p className="text-sm text-muted">The agent will follow the new policy from its next run. Your signature becomes the policy&apos;s approval of record.</p>
      <label className="mt-5 block text-[11px] font-medium uppercase tracking-wider text-muted">Signature · type {owner}</label>
      <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder={owner}
        className="mt-1 h-11 w-full border-0 border-b border-ink/40 bg-transparent px-1 text-xl italic outline-none focus:border-accent" style={{ fontFamily: "Georgia, serif" }} />
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>Cancel</Button>
        <Button disabled={!ok || busy} onClick={async () => { setBusy(true); try { await onSign(name.trim()); } catch (e) { toast.error((e as Error).message); } finally { setBusy(false); } }}>Sign</Button>
      </div>
    </Dialog>
  );
}
