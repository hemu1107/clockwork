"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowRight, Ban, Bot, Brain, Database, FileSignature, Newspaper, PenTool, ScrollText, Sparkles, Timer } from "lucide-react";
import type { Phase } from "@/lib/types";
import { Logo } from "@/components/Sidebar";
import { cn } from "@/components/ui";

// Full-screen opening story for demos: the problem, the idea, how it decides, what it's built on.

function Reveal({ children, className, delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setOn(true), { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className={cn("transition-all duration-700 ease-out", on ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0", className)}
      style={{ transitionDelay: `${delay}ms` }}>
      {children}
    </div>
  );
}

const SEQUENCE: [Phase, Phase][] = [[1, 1], [2, 1], [3, 2], [3, 2], [3, 3], [4, 4], [1, 4], [1, 1]];
const NAMES = ["Break", "Value emerging", "Growth", "Euphoria"];

function HeroClock() {
  const [i, setI] = useState(0);
  useEffect(() => { const t = setInterval(() => setI((x) => (x + 1) % SEQUENCE.length), 1700); return () => clearInterval(t); }, []);
  const [v, p] = SEQUENCE[i];
  const ang = (ph: Phase) => (ph - 1) * 90 + 45;
  const S = 380, c = S / 2, r = 150;
  const pt = (a: number, rr: number) => [c + rr * Math.cos(((a - 90) * Math.PI) / 180), c + rr * Math.sin(((a - 90) * Math.PI) / 180)];
  const ahead = v > p;
  return (
    <div className="relative">
      <svg width={S} height={S} viewBox={`0 0 ${S} ${S}`} className="max-w-full drop-shadow-sm">
        <circle cx={c} cy={c} r={r + 18} fill="none" stroke="#E5E7EB" strokeDasharray="2 6" />
        <circle cx={c} cy={c} r={r} fill="#fff" stroke="#E5E7EB" strokeWidth="1.5" />
        <path d={`M ${c} ${c} L ${pt(90, r)[0]} ${pt(90, r)[1]} A ${r} ${r} 0 0 1 ${pt(180, r)[0]} ${pt(180, r)[1]} Z`} fill="#EEF2FF" />
        {[0, 90, 180, 270].map((a) => { const [x, y] = pt(a, r); return <line key={a} x1={c} y1={c} x2={x} y2={y} stroke="#E5E7EB" />; })}
        {NAMES.map((n, k) => { const [x, y] = pt(k * 90 + 45, r * 0.64); const [lx, ly] = pt(k * 90 + 45, r + 34);
          return <g key={n}><text x={x} y={y + 4} textAnchor="middle" fontSize="12" fill="#9CA3AF">{n}</text><text x={lx} y={ly + 4} textAnchor="middle" fontSize="12" fill="#6B7280" className="num">{k + 1}</text></g>; })}
        <g style={{ transform: `rotate(${ang(p)}deg)`, transformOrigin: `${c}px ${c}px`, transition: "transform 900ms cubic-bezier(.2,.8,.2,1)" }}>
          <line x1={c} y1={c} x2={c} y2={c - r * 0.55} stroke="#9CA3AF" strokeWidth="6" strokeLinecap="round" />
        </g>
        <g style={{ transform: `rotate(${ang(v)}deg)`, transformOrigin: `${c}px ${c}px`, transition: "transform 900ms cubic-bezier(.2,.8,.2,1)" }}>
          <line x1={c} y1={c} x2={c} y2={c - r * 0.86} stroke="#1E3A8A" strokeWidth="6" strokeLinecap="round" />
        </g>
        <circle cx={c} cy={c} r="8" fill="#111827" />
      </svg>
      <div className={cn("absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium transition-all duration-500",
        ahead ? "bg-accent text-white opacity-100" : "bg-black/5 text-muted opacity-90")}>
        {ahead ? "Business ahead of price → the agent looks closer" : v === p ? "Business and price in step" : "Price ahead of the business → no new risk"}
      </div>
    </div>
  );
}

const FLOW = [
  { icon: ScrollText, t: "Your signed policy", d: "Limits, drawdown rules and banned situations, signed by you" },
  { icon: Timer, t: "Two clocks", d: "Business clock vs market clock for every company" },
  { icon: Newspaper, t: "Live news", d: "You.com pulls fresh, sourced news for every candidate" },
  { icon: Sparkles, t: "The memo", d: "Gemini drafts a thesis and 3 measurable kill signals" },
  { icon: FileSignature, t: "Signing limits", d: "Act alone, ask you, or block, with the rule cited" },
  { icon: Database, t: "Audit trail", d: "Every decision stored in MongoDB with a name on it" },
];

export default function Story() {
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-paper">
      <header className="sticky top-0 z-10 flex h-14 items-center gap-2.5 border-b border-line/70 bg-paper/85 px-8 backdrop-blur">
        <Logo /><span className="font-semibold tracking-tight">Clockwork</span>
        <Link href="/" className="ml-auto inline-flex h-9 items-center gap-1.5 rounded-lg bg-ink px-4 text-sm font-medium text-white hover:bg-black">Open the desk <ArrowRight size={15} /></Link>
      </header>

      {/* Hero */}
      <section className="mx-auto grid min-h-[calc(100vh-3.5rem)] max-w-[1180px] items-center gap-10 px-8 py-16 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <div className="rise text-[12px] font-semibold uppercase tracking-[0.18em] text-accent">AI analyst · risk officer · audit trail</div>
          <h1 className="rise delay-1 mt-4 text-[56px] font-semibold leading-[1.02] tracking-[-0.03em] md:text-[68px]">Signing limits<br />for AI agents.</h1>
          <p className="rise delay-2 mt-6 max-w-[520px] text-[19px] leading-relaxed text-ink/75">
            Clockwork researches, proposes and protects a fund&apos;s portfolio. It <b className="font-semibold text-act">cuts risk on its own</b>. It <b className="font-semibold text-need">never adds risk without your name on it</b>.
          </p>
          <div className="rise delay-3 mt-9 flex flex-wrap gap-3">
            <Link href="/" className="inline-flex h-11 items-center gap-2 rounded-lg bg-accent px-5 text-[15px] font-medium text-white hover:bg-[#172f73]">Open the desk <ArrowRight size={16} /></Link>
            <a href="#problem" className="inline-flex h-11 items-center gap-2 rounded-lg border border-line bg-card px-5 text-[15px] hover:bg-paper">How it works <ArrowDown size={16} /></a>
          </div>
        </div>
        <div className="rise delay-2 flex justify-center"><HeroClock /></div>
      </section>

      {/* Problem */}
      <section id="problem" className="border-t border-line bg-card">
        <div className="mx-auto max-w-[1180px] px-8 py-24">
          <Reveal><div className="text-[12px] font-semibold uppercase tracking-[0.18em] text-muted">The problem</div></Reveal>
          <Reveal delay={80}>
            <blockquote className="mt-5 max-w-[900px] text-[38px] font-medium leading-[1.2] tracking-[-0.02em]">
              &ldquo;Nobody wants to lose a large sum and have no one to blame.&rdquo;
            </blockquote>
            <p className="mt-4 text-[15px] text-muted">A friend who works in finance, on why AI agents still don&apos;t manage money</p>
          </Reveal>
          <div className="mt-14 grid gap-5 md:grid-cols-3">
            {[
              ["Agents can already execute.", "Research, trade, rebalance: the technology is there."],
              ["Funds still won't let them.", "Too little authority and an agent is useless. Too much and it's dangerous."],
              ["The blocker is accountability.", "Every dollar moved needs a rule and a person who owns it."],
            ].map(([h, d], i) => (
              <Reveal key={h} delay={120 + i * 120}>
                <div className="h-full rounded-xl border border-line bg-paper p-6">
                  <div className="num text-sm text-muted">0{i + 1}</div>
                  <div className="mt-2 text-[19px] font-semibold">{h}</div>
                  <p className="mt-1.5 text-[15px] text-ink/70">{d}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Idea */}
      <section className="border-t border-line">
        <div className="mx-auto max-w-[1180px] px-8 py-24">
          <Reveal><div className="text-[12px] font-semibold uppercase tracking-[0.18em] text-muted">The idea</div></Reveal>
          <Reveal delay={80}><h2 className="mt-4 max-w-[860px] text-[40px] font-semibold leading-[1.1] tracking-[-0.02em]">We give junior analysts signing limits. Clockwork gives them to AI.</h2></Reveal>
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {[
              { i: Bot, t: "Does on its own", d: "Only actions that reduce risk, and only ones you approved in advance: selling at the exit line, trimming oversized positions.", c: "border-[#bbf7d0] bg-act-soft/60", ic: "bg-act" },
              { i: PenTool, t: "Asks you first", d: "Anything that adds risk arrives as a memo with sources and kill signals. Nothing moves until you sign.", c: "border-[#fde68a] bg-need-soft/60", ic: "bg-need" },
              { i: Ban, t: "Never does", d: "Breach a limit or buy with a governance red flag open. If bad news lands before you sign, it withdraws the proposal.", c: "border-[#fecaca] bg-block-soft/60", ic: "bg-block" },
            ].map((x, k) => (
              <Reveal key={x.t} delay={120 + k * 120}>
                <div className={cn("h-full rounded-xl border p-6", x.c)}>
                  <span className={cn("grid h-10 w-10 place-items-center rounded-lg text-white", x.ic)}><x.i size={19} /></span>
                  <div className="mt-4 text-[19px] font-semibold">{x.t}</div>
                  <p className="mt-1.5 text-[15px] leading-relaxed text-ink/75">{x.d}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* How it decides */}
      <section className="border-t border-line bg-card">
        <div className="mx-auto max-w-[1180px] px-8 py-24">
          <Reveal><div className="text-[12px] font-semibold uppercase tracking-[0.18em] text-muted">How every run works</div></Reveal>
          <Reveal delay={80}><h2 className="mt-4 text-[34px] font-semibold tracking-[-0.02em]">From policy to a decision with a name on it.</h2></Reveal>
          <div className="mt-12 grid gap-4 md:grid-cols-3 lg:grid-cols-6">
            {FLOW.map((f, k) => (
              <Reveal key={f.t} delay={100 + k * 90}>
                <div className="relative h-full rounded-xl border border-line bg-paper p-5">
                  <div className="num absolute right-4 top-4 text-xs text-muted">{k + 1}</div>
                  <f.icon size={20} className="text-accent" />
                  <div className="mt-3 text-[15px] font-semibold">{f.t}</div>
                  <p className="mt-1 text-[13px] leading-relaxed text-ink/70">{f.d}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Built on */}
      <section className="border-t border-line">
        <div className="mx-auto grid max-w-[1180px] gap-10 px-8 py-24 lg:grid-cols-2">
          <Reveal>
            <div className="text-[12px] font-semibold uppercase tracking-[0.18em] text-muted">Built on</div>
            <h2 className="mt-4 text-[32px] font-semibold tracking-[-0.02em]">Real data. Real news. Real rules.</h2>
            <p className="mt-3 max-w-[480px] text-[16px] leading-relaxed text-ink/70">Investment rules informed by practitioners with decades of fund-management experience, enforced by an agent that shows its work.</p>
          </Reveal>
          <div className="grid grid-cols-2 gap-3">
            {[
              [Database, "MongoDB Atlas", "Policy, portfolio, proposals and the audit trail"],
              [Newspaper, "You.com", "Live, sourced news before every decision"],
              [Sparkles, "Gemini", "News labelling and investment memos"],
              [Brain, "Cognee", "Fund memory of past decisions and mistakes (integration ready)"],
            ].map(([I, t, d], k) => {
              const Icon = I as typeof Database;
              return (
                <Reveal key={t as string} delay={100 + k * 90}>
                  <div className="h-full rounded-xl border border-line bg-card p-5">
                    <Icon size={18} className="text-accent" />
                    <div className="mt-2.5 font-semibold">{t as string}</div>
                    <div className="mt-0.5 text-[13px] text-ink/65">{d as string}</div>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      <section className="border-t border-line bg-ink text-white">
        <div className="mx-auto flex max-w-[1180px] flex-wrap items-center justify-between gap-6 px-8 py-16">
          <div>
            <div className="text-[30px] font-semibold tracking-[-0.02em]">Bold enough to act. Safe enough to trust.</div>
            <div className="mt-1 text-white/60">Every dollar it moves has a rule and a name next to it.</div>
          </div>
          <Link href="/" className="inline-flex h-11 items-center gap-2 rounded-lg bg-white px-5 text-[15px] font-medium text-ink hover:bg-white/90">Open the desk <ArrowRight size={16} /></Link>
        </div>
      </section>
    </div>
  );
}
