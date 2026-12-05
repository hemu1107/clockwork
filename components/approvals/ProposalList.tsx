"use client";
import { FUND_NAV_USD, decisionLabel, usd } from "@/lib/fund";
import { ago } from "@/lib/hooks/useLive";
import type { Proposal } from "@/lib/types";
import { cn } from "../ui";

export default function ProposalList({ items, selectedId, emptyText, onSelect }: {
  items: Proposal[]; selectedId?: string; emptyText: string; onSelect: (id: string) => void;
}) {
  if (!items.length) return <p className="p-6 text-center text-sm text-muted">{emptyText}</p>;
  return (
    <ul className="flex-1 overflow-y-auto">
      {items.map((p) => {
        const active = p.id === selectedId;
        return (
          <li key={p.id}>
            <button type="button" aria-current={active || undefined} onClick={() => onSelect(p.id)}
              className={cn("w-full border-b border-line px-5 py-3.5 text-left transition",
                active ? "bg-card shadow-[inset_3px_0_0_var(--color-accent)]" : "hover:bg-card")}>
              <div className="flex items-center gap-2">
                <span className="num font-medium">{p.ticker}</span>
                <span className="text-small text-ink/80">{p.action === "review" ? "Thesis review" : `Buy ${usd((FUND_NAV_USD * p.sizePct) / 100)}`}</span>
                <span className="num ml-auto text-micro text-muted">{ago(p.decidedAt || p.createdAt)}</span>
              </div>
              <p className="mt-1 line-clamp-2 text-meta text-muted">{p.thesis}</p>
              {p.status !== "pending" && (
                <p className={cn("mt-1.5 text-caption font-medium", p.status === "approved" ? "text-act" : "text-block")}>
                  {decisionLabel(p.status, p.decidedBy)}
                </p>
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
