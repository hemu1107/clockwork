"use client";
import { useEffect, type ButtonHTMLAttributes, type ReactNode } from "react";
import { X } from "lucide-react";
import { clsx } from "clsx";
import type { NewsLabel, Tier } from "@/lib/types";

export const cn = (...a: Parameters<typeof clsx>) => clsx(...a);

export function Button({ variant = "primary", size = "md", className, ...p }:
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" | "outline" | "danger"; size?: "sm" | "md" }) {
  return (
    <button
      {...p}
      className={cn(
        "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer",
        size === "sm" ? "h-8 px-3 text-[13px]" : "h-9 px-4 text-sm",
        variant === "primary" && "bg-accent text-white shadow-[inset_0_1px_0_rgba(255,255,255,.18),0_1px_2px_rgba(13,22,37,.2)] hover:bg-[#2643c4]",
        variant === "outline" && "border border-line bg-card elev hover:border-[#cfd4dc] hover:bg-[#fafbfc]",
        variant === "ghost" && "hover:bg-black/5",
        variant === "danger" && "border border-line bg-card text-block hover:bg-block-soft",
        className,
      )}
    />
  );
}

export function Card({ className, children, onClick }: { className?: string; children: ReactNode; onClick?: () => void }) {
  return (
    <div onClick={onClick} className={cn("rounded-2xl border border-line bg-card elev", onClick && "cursor-pointer transition hover:border-[#cfd4dc]", className)}>
      {children}
    </div>
  );
}

const TIER: Record<Tier, { label: string; cls: string; dot: string }> = {
  act: { label: "Agent acted", cls: "bg-act-soft text-act border-act/15", dot: "bg-act" },
  propose: { label: "Needs you", cls: "bg-need-soft text-need border-need/15", dot: "bg-need" },
  block: { label: "Blocked", cls: "bg-block-soft text-block border-block/15", dot: "bg-block" },
  sign: { label: "Signed", cls: "bg-brass-soft text-[#7d6334] border-brass/25", dot: "bg-brass" },
};

export function TierBadge({ tier, label }: { tier: Tier; label?: string }) {
  const t = TIER[tier];
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium", t.cls)}>
      <span className={cn("h-1.5 w-1.5 rounded-full", t.dot)} />
      {label ?? t.label}
    </span>
  );
}

export function NewsPill({ label }: { label: NewsLabel }) {
  const map = {
    catalyst: "bg-accent-soft text-accent",
    red_flag: "bg-block-soft text-block",
    noise: "bg-black/5 text-muted",
  } as const;
  const text = { catalyst: "Catalyst", red_flag: "Red flag", noise: "Noise" }[label];
  return <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium", map[label])}>{text}</span>;
}

export function Sheet({ open, onClose, children, width = 520 }: { open: boolean; onClose: () => void; children: ReactNode; width?: number }) {
  useEffect(() => {
    const f = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-40">
      <div className="fade-in absolute inset-0 bg-vault/30 backdrop-blur-[2px]" onClick={onClose} />
      <aside style={{ width }} className="slide-in absolute right-0 top-0 h-full max-w-full overflow-y-auto border-l border-line bg-card shadow-[0_0_60px_-10px_rgba(13,22,37,.35)]">
        <button onClick={onClose} className="absolute right-4 top-4 rounded-md p-1.5 text-muted hover:bg-black/5" aria-label="Close">
          <X size={18} />
        </button>
        {children}
      </aside>
    </div>
  );
}

export function Dialog({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4">
      <div className="absolute inset-0 bg-ink/30" onClick={onClose} />
      <div className="fade-in relative w-full max-w-md rounded-2xl border border-line bg-card p-6 shadow-2xl">
        <h3 className="text-lg font-semibold">{title}</h3>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}

export function SectionTitle({ title, sub, right }: { title: string; sub?: string; right?: ReactNode }) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4">
      <div>
        <h1 className="display text-[34px] leading-tight">{title}</h1>
        {sub && <p className="mt-1.5 max-w-[720px] text-[14.5px] text-muted">{sub}</p>}
      </div>
      {right}
    </div>
  );
}

export function Empty({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="rounded-xl border border-dashed border-[#d6dae1] bg-paper/60 p-10 text-center">
      <p className="font-medium">{title}</p>
      {sub && <p className="mt-1 text-sm text-muted">{sub}</p>}
    </div>
  );
}

export const fmtTime = (iso: string) =>
  new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
