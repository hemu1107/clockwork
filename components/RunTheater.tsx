"use client";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { Check, Loader2, X } from "lucide-react";
import type { ScanResult } from "@/lib/types";
import { Logo } from "./Sidebar";
import { RUN_EVENT, type RunDetail } from "@/lib/run";
import { Button, TierBadge, cn, errMessage } from "./ui";

// Steps advance on a timer while the scan runs; the real result decides what is shown at the end.
const STEP_MS = 850;
const FINISH_STEP_MS = 120;
const STEPS = [
  "Reading your signed Investment Policy",
  "Checking every holding against size and drawdown limits",
  "Scoring 20 companies on the business clock and the market clock",
  "Pulling live news for each candidate via You.com",
  "Drafting investment memos with Gemini",
  "Applying signing limits: act, ask, or block",
];

type Row = { kind: "act" | "propose" | "block"; ticker: string; title: string; sub: string };

function decisions(r: ScanResult): Row[] {
  const a = r.acted.map((e) => ({ kind: "act" as const, ticker: e.ticker, title: e.action, sub: e.rule }));
  const p = r.proposed.map((x) => ({
    kind: "propose" as const, ticker: x.ticker,
    title: x.action === "review" ? "Asks you to review the thesis" : `Proposes buying ${x.sizePct}%`,
    sub: "Waiting for your signature",
  }));
  const b = r.blocked.map((e) => ({ kind: "block" as const, ticker: e.ticker, title: e.action, sub: e.rule }));
  return [...a, ...b, ...p];
}

export default function RunTheater() {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [context, setContext] = useState<string | undefined>();
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  // Ignores a slower earlier run if the agent is started again before it finishes.
  const runId = useRef(0);
  const titleId = useId();

  useEffect(() => {
    const stopTimer = () => { if (timer.current) clearInterval(timer.current); };
    const onRun = (ev: Event) => {
      const { promise, context } = (ev as CustomEvent<RunDetail>).detail;
      const id = ++runId.current;
      setOpen(true); setStep(0); setResult(null); setError(null); setContext(context);
      stopTimer();
      timer.current = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), STEP_MS);
      promise
        .then(async (r) => {
          stopTimer();
          for (let s = 0; s <= STEPS.length; s++) {
            if (id !== runId.current) return;
            setStep((cur) => Math.max(cur, s));
            await new Promise((res) => setTimeout(res, FINISH_STEP_MS));
          }
          if (id === runId.current) setResult(r);
        })
        .catch((e) => {
          stopTimer();
          if (id === runId.current) setError(errMessage(e));
        });
    };
    window.addEventListener(RUN_EVENT, onRun);
    return () => {
      stopTimer();
      window.removeEventListener(RUN_EVENT, onRun);
    };
  }, []);

  const done = Boolean(result);
  const closable = done || Boolean(error);
  useEffect(() => {
    if (!open || !closable) return;
    const f = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [open, closable]);

  if (!open) return null;
  const list = result ? decisions(result) : [];

  return (
    <div className="fixed inset-0 z-[60] grid place-items-center p-6">
      <div aria-hidden className="fade-in absolute inset-0 bg-vault/50 backdrop-blur-[3px]" onClick={() => closable && setOpen(false)} />
      <div role="dialog" aria-modal="true" aria-labelledby={titleId} className="rise relative w-full max-w-[660px] overflow-hidden rounded-2xl bg-card shadow-[0_40px_120px_-20px_rgba(13,22,37,.55)]">
        <div className="grain relative overflow-hidden bg-vault px-7 py-6 text-white">
          {!closable && <div aria-hidden className="scanline absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-signal to-transparent" />}
          <div className="flex items-center gap-3">
            <span className={cn("grid h-10 w-10 place-items-center rounded-full bg-vault-2", !closable && "pulse-ring")}><Logo size={26} dark /></span>
            <div className="flex-1">
              <div className="text-meta text-white/50">{context ?? "Agent run"}</div>
              <h2 id={titleId} aria-live="polite" className="display text-[24px] leading-tight">{error ? "The run hit a problem" : done ? "Run complete" : "Clockwork is working…"}</h2>
            </div>
            {closable && <button type="button" aria-label="Close" onClick={() => setOpen(false)} className="rounded-md p-1.5 text-white/60 hover:bg-white/10 hover:text-white"><X size={18} /></button>}
          </div>
        </div>

        <ol className="space-y-3 px-7 py-6">
          {STEPS.map((s, i) => {
            const state = i < step || done ? "done" : i === step && !error ? "active" : "todo";
            return (
              <li key={s} className={cn("flex items-center gap-3 text-body transition-opacity", state === "todo" ? "opacity-35" : "opacity-100")}>
                <span className={cn("grid h-5 w-5 shrink-0 place-items-center rounded-full",
                  state === "done" ? "bg-act text-white" : state === "active" ? "bg-accent-soft text-accent" : "bg-black/5")}>
                  {state === "done" ? <Check size={12} strokeWidth={3} aria-label="Done" /> : state === "active" ? <Loader2 size={12} className="animate-spin" aria-label="In progress" /> : null}
                </span>
                {s}
              </li>
            );
          })}
        </ol>

        {error && <div role="alert" className="border-t border-line bg-block-soft px-7 py-4 text-sm text-block">{error}</div>}

        {result && (
          <div className="border-t border-line bg-paper/60 px-7 py-5">
            <div className="mb-3 flex items-center gap-4 text-small">
              <span className="font-semibold">What the agent decided</span>
              <span className="text-act">{result.acted.length} acted</span>
              <span className="text-need">{result.proposed.length} need you</span>
              <span className="text-block">{result.blocked.length} blocked</span>
            </div>
            {list.length === 0 ? (
              <p className="text-sm text-muted">Nothing new. Everything is inside your policy.</p>
            ) : (
              <ul className="max-h-[260px] space-y-2 overflow-y-auto pr-1">
                {list.map((r, i) => (
                  <li key={`${r.kind}-${r.ticker}-${i}`} className="rise flex items-start gap-3 rounded-lg border border-line bg-card px-3.5 py-2.5" style={{ animationDelay: `${i * 110}ms` }}>
                    <TierBadge tier={r.kind} label={r.kind === "act" ? "Acted" : r.kind === "block" ? "Blocked" : "Needs you"} />
                    <span className="num mt-px w-12 shrink-0 text-sm font-medium">{r.ticker}</span>
                    <div className="min-w-0 flex-1">
                      <div className="text-body-sm">{r.title}</div>
                      <div className="truncate text-label text-muted" title={r.sub}>{r.sub}</div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setOpen(false)}>Close</Button>
              {result.proposed.length > 0 && (
                <Link href="/approvals" onClick={() => setOpen(false)} className="inline-flex h-9 items-center rounded-lg bg-accent px-4 text-sm font-medium text-white hover:bg-accent-hover">
                  Review {result.proposed.length} for signature
                </Link>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
