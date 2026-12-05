"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Ban, Bot, PenTool } from "lucide-react";
import type { Phase } from "@/lib/types";
import ClockDial from "@/components/ClockDial";
import { Logo } from "@/components/Sidebar";
import { cn } from "@/components/ui";

// Opening story for demos. One orchestrated moment (the dial), everything else quiet.

const SEQUENCE: { v: Phase; p: Phase; line: string }[] = [
  { v: 1, p: 1, line: "Business and market both broken. The agent waits." },
  { v: 2, p: 1, line: "The business starts to repair. The market hasn't noticed." },
  { v: 3, p: 2, line: "The business is ahead of the price. The agent writes a memo for you to sign." },
  { v: 3, p: 3, line: "The market catches up. The thesis is working." },
  { v: 4, p: 4, line: "Everything priced for perfection. No new risk here." },
];

function HeroDial() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((x) => (x + 1) % SEQUENCE.length), 2800);
    return () => clearInterval(t);
  }, []);
  const s = SEQUENCE[i];
  return (
    <figure className="flex flex-col items-center">
      <div className="w-[300px] drop-shadow-[0_30px_60px_rgba(0,0,0,.45)] sm:w-[380px] lg:w-[440px] [&>svg]:h-auto [&>svg]:w-full">
        <ClockDial value={s.v} price={s.p} size="hero" animate={false} />
      </div>
      <figcaption className="mt-6 h-12 max-w-[400px] text-center text-[15px] leading-snug text-white/60">
        <span key={i} className="rise inline-block">{s.line}</span>
      </figcaption>
    </figure>
  );
}

const AUTHORITY = [
  { icon: Bot, title: "Acts on its own", body: "Only to reduce risk, and only in ways you approved in advance: selling past the exit line, trimming a position that has grown too large.", tone: "act" },
  { icon: PenTool, title: "Asks for your signature", body: "Anything that adds risk arrives as a memo with sources and the three signals that would prove it wrong. Nothing moves until you sign.", tone: "need" },
  { icon: Ban, title: "Refuses", body: "Breaching a limit, or buying while a governance red flag is open. If bad news lands before you sign, it withdraws its own proposal.", tone: "block" },
] as const;

const TONE = { act: "text-act bg-act-soft", need: "text-need bg-need-soft", block: "text-block bg-block-soft" };

const RUN = [
  ["Reads your signed policy", "Position and sector limits, drawdown lines, banned situations."],
  ["Reads two clocks", "One for the business, one for the market, for every company it covers."],
  ["Checks live news", "Fresh, sourced coverage from You.com for each candidate."],
  ["Drafts a memo", "Gemini writes the thesis and three measurable kill signals."],
  ["Applies signing limits", "Act alone, ask you, or refuse, citing the rule."],
  ["Records who owns it", "Every decision stored in MongoDB with a name beside it."],
];

const WHY = [
  ["Agents can already execute.", "Research, trading and rebalancing are solved problems for software."],
  ["Funds still won't let them.", "With too little authority an agent is useless. With too much it is dangerous."],
  ["What's missing is accountability.", "Every dollar moved needs a rule it followed and a person who owns it."],
];

export default function Story() {
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-paper text-ink">
      <header className="sticky top-0 z-10 border-b border-white/[0.06] bg-vault text-white">
        <div className="mx-auto flex h-16 max-w-[1160px] items-center gap-3 px-6 md:px-8">
          <Logo size={26} dark /><span className="text-[15px] font-semibold">Clockwork</span>
          <Link href="/" className="ml-auto inline-flex h-9 items-center rounded-lg bg-white px-4 text-sm font-medium text-vault transition hover:bg-white/90">Open the desk</Link>
        </div>
      </header>

      <div className="grain bg-vault text-white">
      <section className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-[1160px] items-center gap-14 px-6 py-16 md:px-8 lg:grid-cols-[1fr_auto]">
        <div className="max-w-[580px]">
          <div className="rise mb-7 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[12.5px] text-white/60">
            <span className="h-1.5 w-1.5 rounded-full bg-brass" /> An AI analyst and risk officer for small funds
          </div>
          <h1 className="display rise text-[56px] leading-[0.98] text-white md:text-[84px]">Signing limits for AI&nbsp;agents.</h1>
          <p className="rise delay-2 mt-7 text-[19px] leading-[1.55] text-white/65 md:text-[20px]">
            Clockwork cuts risk on its own, and it never adds risk without your name on it. Every decision carries a rule, a source and an owner.
          </p>
          <div className="rise delay-3 mt-10 flex flex-wrap items-center gap-6">
            <Link href="/" className="inline-flex h-12 items-center rounded-lg bg-white px-6 text-[15px] font-medium text-vault transition hover:bg-white/90">Open the desk</Link>
            <a href="#why" className="text-[15px] text-white/60 underline decoration-white/20 underline-offset-[6px] transition hover:text-white hover:decoration-white/50">Why this matters</a>
          </div>
        </div>
        <div className="rise delay-2 justify-self-center"><HeroDial /></div>
      </section>
      </div>

      <section id="why" className="border-t border-line bg-card">
        <div className="mx-auto max-w-[1160px] px-6 py-24 md:px-8 md:py-28">
          <blockquote className="max-w-[880px]">
            <p className="display italic text-[40px] leading-[1.15] text-ink md:text-[56px]">&ldquo;Nobody wants to lose a large sum and have no one to blame.&rdquo;</p>
            <footer className="mt-5 text-[15px] text-muted">A friend in finance, on why agents still don&apos;t manage money.</footer>
          </blockquote>
          <div className="mt-20 grid gap-x-12 gap-y-10 md:grid-cols-3">
            {WHY.map(([t, d]) => (
              <div key={t}>
                <h3 className="text-[19px] font-semibold tracking-[-0.01em]">{t}</h3>
                <p className="mt-2 text-[15.5px] leading-relaxed text-ink/65">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-line">
        <div className="mx-auto max-w-[1160px] px-6 py-24 md:px-8 md:py-28">
          <h2 className="display max-w-[860px] text-[40px] leading-[1.08] md:text-[52px]">We give junior analysts signing limits. Clockwork gives them to an agent.</h2>
          <div className="mt-16 grid gap-px overflow-hidden rounded-2xl border border-line bg-line md:grid-cols-3">
            {AUTHORITY.map((a) => (
              <div key={a.title} className="bg-card p-8">
                <span className={cn("grid h-10 w-10 place-items-center rounded-full", TONE[a.tone])}><a.icon size={18} /></span>
                <h3 className="mt-6 text-[20px] font-semibold tracking-[-0.01em]">{a.title}</h3>
                <p className="mt-2.5 text-[15.5px] leading-relaxed text-ink/70">{a.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-line bg-card">
        <div className="mx-auto grid max-w-[1160px] gap-14 px-6 py-24 md:px-8 md:py-28 lg:grid-cols-[360px_1fr]">
          <div>
            <h2 className="display text-[38px] leading-tight">What happens when it runs</h2>
            <p className="mt-4 text-[16px] leading-relaxed text-ink/65">Six steps, every time, in the same order. You can watch each one in the app.</p>
          </div>
          <ol className="relative ml-3 border-l border-line">
            {RUN.map(([t, d], k) => (
              <li key={t} className="relative pb-9 pl-9 last:pb-0">
                <span className="absolute -left-[13px] top-0 grid h-[26px] w-[26px] place-items-center rounded-full border border-line bg-card text-[12.5px] font-semibold text-accent">{k + 1}</span>
                <h3 className="text-[17px] font-semibold leading-[26px]">{t}</h3>
                <p className="mt-1 text-[15px] text-ink/65">{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="border-t border-line">
        <div className="mx-auto max-w-[1160px] px-6 py-24 md:px-8">
          <h2 className="display text-[32px]">Built on</h2>
          <dl className="mt-10 grid gap-x-12 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["MongoDB Atlas", "Policy, portfolio, proposals and the full audit trail."],
              ["You.com", "Live, sourced news before every decision."],
              ["Gemini", "News triage and investment memos as structured output."],
              ["Cognee", "Memory of past decisions. Integration ready."],
            ].map(([t, d]) => (
              <div key={t} className="border-t-2 border-vault pt-4">
                <dt className="text-[16px] font-semibold">{t}</dt>
                <dd className="mt-1.5 text-[14.5px] leading-relaxed text-ink/65">{d}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-14 max-w-[640px] text-[15px] leading-relaxed text-muted">The investment rules come from practitioners with decades of fund-management experience. The agent enforces them and shows its work.</p>
        </div>
      </section>

      <section className="grain bg-vault text-white">
        <div className="mx-auto flex max-w-[1160px] flex-wrap items-center justify-between gap-8 px-6 py-20 md:px-8">
          <p className="display max-w-[640px] text-[36px] leading-[1.12] md:text-[44px]">Bold enough to act. Safe enough to trust.</p>
          <Link href="/" className="inline-flex h-12 items-center rounded-lg bg-white px-6 text-[15px] font-medium text-vault transition hover:bg-white/90">Open the desk</Link>
        </div>
      </section>
    </div>
  );
}
