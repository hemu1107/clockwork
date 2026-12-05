"use client";
import { useEffect, useId, type ButtonHTMLAttributes, type ReactNode } from "react";
import { AlertTriangle, Loader2, X } from "lucide-react";
import { clsx } from "clsx";
import type { NewsLabel, Tier } from "@/lib/types";

export const cn = (...a: Parameters<typeof clsx>) => clsx(...a);

export const errMessage = (e: unknown) => (e instanceof Error ? e.message : String(e));

export const fmtTime = (iso: string) =>
  new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" | "outline" | "danger"; size?: "sm" | "md" };

export function Button({ variant = "primary", size = "md", className, type = "button", ...p }: ButtonProps) {
  return (
    <button
      type={type}
      {...p}
      className={cn(
        "press inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40",
        size === "sm" ? "h-8 px-3 text-small" : "h-9 px-4 text-sm",
        variant === "primary" && "bg-accent text-white shadow-[inset_0_1px_0_rgba(255,255,255,.18),0_1px_2px_rgba(13,22,37,.2)] hover:bg-accent-hover",
        variant === "outline" && "elev border border-line bg-card hover:border-line-strong hover:bg-surface",
        variant === "ghost" && "hover:bg-black/5",
        variant === "danger" && "border border-line bg-card text-block hover:bg-block-soft",
        className,
      )}
    />
  );
}

const CARD = "rounded-2xl border border-line bg-card elev";

/** Renders a real button when clickable so cards are keyboard reachable. */
export function Card({ className, children, onClick, label }: { className?: string; children: ReactNode; onClick?: () => void; label?: string }) {
  if (!onClick) return <div className={cn(CARD, className)}>{children}</div>;
  return (
    <button type="button" onClick={onClick} aria-label={label} className={cn(CARD, "lift block w-full cursor-pointer text-left hover:border-line-strong", className)}>
      {children}
    </button>
  );
}

const TIER: Record<Tier, { label: string; cls: string; dot: string }> = {
  act: { label: "Agent acted", cls: "bg-act-soft text-act border-act/15", dot: "bg-act" },
  propose: { label: "Needs you", cls: "bg-need-soft text-need border-need/15", dot: "bg-need" },
  block: { label: "Blocked", cls: "bg-block-soft text-block border-block/15", dot: "bg-block" },
  sign: { label: "Signed", cls: "bg-brass-soft text-brass-ink border-brass/25", dot: "bg-brass" },
};

export function TierBadge({ tier, label }: { tier: Tier; label?: string }) {
  const t = TIER[tier];
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium", t.cls)}>
      <span aria-hidden className={cn("h-1.5 w-1.5 rounded-full", t.dot)} />
      {label ?? t.label}
    </span>
  );
}

const NEWS: Record<NewsLabel, { text: string; cls: string }> = {
  catalyst: { text: "Catalyst", cls: "bg-accent-soft text-accent" },
  red_flag: { text: "Red flag", cls: "bg-block-soft text-block" },
  noise: { text: "Noise", cls: "bg-black/5 text-muted" },
};

export function NewsPill({ label }: { label: NewsLabel }) {
  return <span className={cn("rounded-full px-2 py-0.5 text-micro font-medium", NEWS[label].cls)}>{NEWS[label].text}</span>;
}

function useEscape(active: boolean, onClose: () => void) {
  useEffect(() => {
    if (!active) return;
    const f = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [active, onClose]);
}

export function Sheet({ open, onClose, children, width = 520, label }: { open: boolean; onClose: () => void; children: ReactNode; width?: number; label: string }) {
  useEscape(open, onClose);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-40">
      <div aria-hidden className="fade-in absolute inset-0 bg-vault/30 backdrop-blur-[2px]" onClick={onClose} />
      <aside role="dialog" aria-modal="true" aria-label={label} style={{ width }}
        className="slide-in absolute right-0 top-0 h-full max-w-full overflow-y-auto border-l border-line bg-card shadow-[0_0_60px_-10px_rgba(13,22,37,.35)]">
        <button type="button" onClick={onClose} className="absolute right-4 top-4 rounded-md p-1.5 text-muted hover:bg-black/5" aria-label="Close">
          <X size={18} />
        </button>
        {children}
      </aside>
    </div>
  );
}

export function Dialog({ onClose, title, children }: { onClose: () => void; title: string; children: ReactNode }) {
  const id = useId();
  useEscape(true, onClose);
  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4">
      <div aria-hidden className="absolute inset-0 bg-ink/30" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-labelledby={id} className="fade-in relative w-full max-w-md rounded-2xl border border-line bg-card p-6 shadow-2xl">
        <h3 id={id} className="text-lg font-semibold">{title}</h3>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}

export function Tabs<K extends string>({ tabs, value, onChange, className }: {
  tabs: { k: K; label: string; n?: number }[]; value: K; onChange: (k: K) => void; className?: string;
}) {
  return (
    <div role="tablist" className={cn("flex gap-5 border-b border-line", className)}>
      {tabs.map((t) => (
        <button key={t.k} type="button" role="tab" aria-selected={value === t.k} onClick={() => onChange(t.k)}
          className={cn("-mb-px border-b-2 py-3 text-body-sm", value === t.k ? "border-accent font-medium text-ink" : "border-transparent text-muted hover:text-ink")}>
          {t.label}
          {t.n !== undefined && <span className="num ml-1.5 text-xs text-muted">{t.n}</span>}
        </button>
      ))}
    </div>
  );
}

export function Empty({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="rounded-xl border border-dashed border-line-strong bg-paper/60 p-10 text-center">
      <p className="font-medium">{title}</p>
      {sub && <p className="mt-1 text-sm text-muted">{sub}</p>}
    </div>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <div role="status" className={cn("grid h-64 place-items-center text-muted", className)}>
      <Loader2 className="animate-spin" aria-hidden />
      <span className="sr-only">Loading</span>
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex items-center gap-3 rounded-xl border border-block/20 bg-block-soft px-5 py-4 text-body-sm text-block">
      <AlertTriangle size={16} aria-hidden className="shrink-0" />
      <span className="flex-1">Couldn&apos;t load this: {message}</span>
      {onRetry && <Button variant="outline" size="sm" onClick={onRetry}>Retry</Button>}
    </div>
  );
}

/** Loading, error and ready states for a page fed by useLive. */
export function Loadable({ ready, error, onRetry, children }: { ready: boolean; error: string | null; onRetry: () => void; children: () => ReactNode }) {
  if (ready) return <>{children()}</>;
  if (error) return <ErrorState message={error} onRetry={onRetry} />;
  return <Spinner />;
}
