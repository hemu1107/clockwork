"use client";
import Link from "next/link";
import { Ban, Bot, PenTool } from "lucide-react";
import type { Mandate } from "@/lib/types";
import { cn } from "./ui";

// The core idea, stated plainly: what the agent may do alone, what needs you, what it never does.
export default function SigningLimits({ m }: { m: Mandate }) {
  const cols = [
    {
      icon: Bot, title: "Does on its own", tone: "act",
      note: "Only ever reduces risk",
      items: [
        m.preApprovedAutoActions.includes("exit_on_drawdown") && `Sells any position down −${m.autoExitDrawdownPct}% from its peak`,
        m.preApprovedAutoActions.includes("trim_over_max_position") && `Trims any position above ${m.maxPositionPct}%`,
        "Withdraws a proposal when red-flag news arrives",
        "Researches and scores the universe every run",
      ].filter(Boolean) as string[],
    },
    {
      icon: PenTool, title: "Asks you first", tone: "need",
      note: "Your typed signature, logged",
      items: [
        "Opening any new position",
        "Adding to an existing position",
        `Keeping a position past −${m.reviewDrawdownPct}%`,
        "Changing the Investment Policy",
      ],
    },
    {
      icon: Ban, title: "Never does", tone: "block",
      note: "Blocked, with the rule cited",
      items: [
        `Breaches the ${m.maxPositionPct}% position or ${m.maxSectorPct}% sector limit`,
        "Buys with governance red flags open",
        `Ignores: ${m.vetoKeywords.slice(0, 3).join(", ")}…`,
      ],
    },
  ] as const;

  const tone = {
    act: { icon: "bg-act-soft text-act", title: "text-act", bar: "bg-act" },
    need: { icon: "bg-need-soft text-need", title: "text-need", bar: "bg-need" },
    block: { icon: "bg-block-soft text-block", title: "text-block", bar: "bg-block" },
  };

  return (
    <section className="overflow-hidden rounded-2xl border border-line bg-card elev">
      <div className="flex items-baseline justify-between gap-4 border-b border-line px-6 py-4">
        <div>
          <h3 className="text-[14.5px] font-semibold">The agent&apos;s signing limits</h3>
          <p className="mt-0.5 text-[13px] text-muted">Like a junior analyst&apos;s authority: set by you, enforced on every run.</p>
        </div>
        <Link href="/policy" className="shrink-0 text-[13px] text-accent hover:underline">Edit policy</Link>
      </div>
      <div className="grid divide-y divide-line md:grid-cols-3 md:divide-x md:divide-y-0">
        {cols.map((c) => (
          <div key={c.title} className="relative px-6 py-5">
            <span className={cn("absolute left-0 right-0 top-0 h-[2px] opacity-80", tone[c.tone].bar)} />
            <div className="flex items-center gap-3">
              <span className={cn("grid h-8 w-8 place-items-center rounded-lg", tone[c.tone].icon)}><c.icon size={16} /></span>
              <div>
                <div className={cn("text-[14px] font-semibold", tone[c.tone].title)}>{c.title}</div>
                <div className="text-[12px] text-muted">{c.note}</div>
              </div>
            </div>
            <ul className="mt-4 space-y-2 text-[13.5px] leading-snug text-ink/80">
              {c.items.map((t) => <li key={t} className="flex gap-2.5"><span className="mt-[8px] h-[3px] w-[3px] shrink-0 rounded-full bg-ink/35" />{t}</li>)}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
