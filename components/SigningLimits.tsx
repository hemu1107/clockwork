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
    act: { box: "border-[#bbf7d0] bg-act-soft/50", icon: "bg-act text-white", title: "text-act" },
    need: { box: "border-[#fde68a] bg-need-soft/50", icon: "bg-need text-white", title: "text-need" },
    block: { box: "border-[#fecaca] bg-block-soft/50", icon: "bg-block text-white", title: "text-block" },
  };

  return (
    <section className="rise rounded-xl border border-line bg-card p-5">
      <div className="mb-4 flex items-baseline justify-between">
        <div>
          <h3 className="text-[15px] font-semibold">The agent&apos;s signing limits</h3>
          <p className="text-[13px] text-muted">Like a junior analyst&apos;s authority: set by you, enforced on every run.</p>
        </div>
        <Link href="/policy" className="text-[13px] text-accent hover:underline">Investment Policy</Link>
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        {cols.map((c, i) => (
          <div key={c.title} className={cn("rise rounded-lg border p-4", tone[c.tone].box)} style={{ animationDelay: `${120 + i * 110}ms` }}>
            <div className="flex items-center gap-2.5">
              <span className={cn("grid h-7 w-7 place-items-center rounded-md", tone[c.tone].icon)}><c.icon size={15} /></span>
              <div>
                <div className={cn("text-[14px] font-semibold", tone[c.tone].title)}>{c.title}</div>
                <div className="text-[11.5px] text-muted">{c.note}</div>
              </div>
            </div>
            <ul className="mt-3 space-y-1.5 text-[13px] leading-snug text-ink/85">
              {c.items.map((t) => <li key={t} className="flex gap-2"><span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-ink/40" />{t}</li>)}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
