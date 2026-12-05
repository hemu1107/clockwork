"use client";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { api, emitRefresh } from "@/lib/api";
import type { Mandate, Proposal } from "@/lib/types";
import { Button, cn, errMessage } from "../ui";

// Hold the stamp on screen long enough to read before the list refreshes and the memo moves to Decided.
const STAMP_MS = 1500;

type Mode = "approve" | "reject";

export default function SignBlock({ p, mandate }: { p: Proposal; mandate: Mandate }) {
  const [name, setName] = useState("");
  const [reason, setReason] = useState("");
  const [mode, setMode] = useState<Mode>("approve");
  const [busy, setBusy] = useState(false);
  const [stamped, setStamped] = useState<Mode | null>(null);
  const ok = name.trim().toLowerCase() === mandate.owner.trim().toLowerCase();
  const policyDate = new Date(mandate.approvedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

  const submit = async () => {
    setBusy(true);
    try {
      if (mode === "approve") await api.approve(p.id, name.trim());
      else await api.reject(p.id, name.trim(), reason);
      setStamped(mode);
      await new Promise((r) => setTimeout(r, STAMP_MS));
      toast.success(mode === "approve" ? `${p.ticker} approved and signed` : `${p.ticker} rejected`);
      emitRefresh();
    } catch (e) {
      toast.error(errMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative mt-12 overflow-hidden rounded-2xl border border-line bg-parchment p-7">
      <span aria-hidden className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-brass-light via-brass to-brass-dark" />
      {stamped && (
        <div role="status" className="pointer-events-none absolute inset-0 z-10 grid place-items-center bg-card/70">
          <div className={cn("stamp rounded-lg border-[3px] px-6 py-3 text-center", stamped === "approve" ? "border-act text-act" : "border-block text-block")}>
            <div className="text-[22px] font-semibold tracking-[0.18em]">{stamped === "approve" ? "APPROVED" : "REJECTED"}</div>
            <div className="sign mt-0.5 text-2xl">{name.trim()}</div>
            <div className="num text-micro opacity-80">{new Date().toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</div>
          </div>
        </div>
      )}
      <div role="group" aria-label="Decision" className="flex w-fit gap-1 rounded-md border border-line bg-card p-0.5 text-small">
        {(["approve", "reject"] as const).map((m) => (
          <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)}
            className={cn("rounded px-3 py-1 capitalize", mode === m ? (m === "approve" ? "bg-accent text-white" : "bg-block text-white") : "text-muted")}>{m}</button>
        ))}
      </div>
      <p className="mt-4 text-body-sm leading-relaxed text-ink/80">
        {mode === "approve"
          ? <>I approve this {p.action === "review" ? "position review and keep the position" : "trade"} under the Investment Policy signed {policyDate}, and accept accountability for it.</>
          : <>I reject this proposal. My name and reason will be recorded in the audit trail.</>}
      </p>
      {mode === "reject" && (
        <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={2} placeholder="Reason" aria-label="Reason for rejecting"
          className="mt-3 w-full rounded-lg border border-line bg-card p-2.5 text-sm outline-none focus:border-accent" />
      )}
      <div className="mt-5 flex items-end gap-4">
        <label className="flex-1">
          <span className="block text-meta text-muted">Sign as {mandate.owner}</span>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder={mandate.owner}
            className="sign mt-1 h-12 w-full border-0 border-b border-brass/60 bg-transparent px-1 text-heading text-vault outline-none placeholder:text-ink/20 focus:border-brass" />
        </label>
        <Button variant={mode === "approve" ? "primary" : "danger"} disabled={!ok || busy} onClick={submit} className="h-10 px-5">
          {busy && <Loader2 size={14} aria-hidden className="animate-spin" />}{mode === "approve" ? "Sign & approve" : "Sign & reject"}
        </Button>
      </div>
    </div>
  );
}

