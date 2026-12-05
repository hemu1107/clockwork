"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Ban, Bot, Database, Newspaper, PenTool, Sparkles, Brain } from "lucide-react";
import type { Phase } from "@/lib/types";
import ClockDial from "@/components/ClockDial";
import CountUp from "@/components/CountUp";
import { Logo } from "@/components/Sidebar";
import { cn } from "@/components/ui";
import { useReveal, useScrollProgress } from "@/lib/hooks/useReveal";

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
    <figure className="relative flex flex-col items-center">
      {/* Decorative rings orbit the dial; the dial itself carries the meaning. */}
      <svg aria-hidden viewBox="0 0 600 600" className="pointer-events-none absolute left-1/2 top-[44%] w-[560px] -translate-x-1/2 -translate-y-1/2 sm:w-[640px]">
        <g className="spin-slow" style={{ transformOrigin: "300px 300px" }}>
          <circle cx="300" cy="300" r="280" fill="none" stroke="rgba(255,255,255,.08)" strokeDasharray="2 10" />
          <circle cx="300" cy="20" r="4" fill="var(--color-brass)" />
        </g>
        <g className="spin-slower" style={{ transformOrigin: "300px 300px" }}>
          <circle cx="300" cy="300" r="248" fill="none" stroke="rgba(127,151,255,.18)" />
          <circle cx="548" cy="300" r="3" fill="var(--color-signal)" />
        </g>
      </svg>
      <div className="relative w-[300px] drop-shadow-[0_30px_60px_rgba(0,0,0,.45)] sm:w-[380px] lg:w-[440px] [&>svg]:h-auto [&>svg]:w-full">
        <ClockDial value={s.v} price={s.p} size="hero" animate={false} />
      </div>
      <figcaption className="relative mt-6 h-12 max-w-[400px] text-center text-lead leading-snug text-white/60">
        <span key={i} className="rise inline-block">{s.line}</span>
      </figcaption>
    </figure>
  );
}

const PROOF = [
  { value: "20", label: "New York companies watched" },
  { value: "6", label: "steps on every run, in order" },
  { value: "0", label: "trades that add risk without your signature" },
];

const WHY = [
  { t: "Agents can already execute.", d: "Research, trading and rebalancing are solved problems for software." },
  { t: "Funds still won't let them.", d: "With too little authority an agent is useless. With too much it is dangerous." },
  { t: "What's missing is accountability.", d: "Every dollar moved needs a rule it followed and a person who owns it." },
];

const OUTCOMES = [
  { icon: Bot, title: "Acts on its own", body: "Only to reduce risk, and only in ways you approved in advance: selling past the exit line, trimming a position that has grown too large.", tone: "act" as const },
  { icon: PenTool, title: "Asks for your signature", body: "Anything that adds risk arrives as a memo with sources and three signals that would prove it wrong. Nothing moves until you sign.", tone: "need" as const },
  { icon: Ban, title: "Refuses", body: "Breaching a limit, or buying while a governance red flag is open. If bad news lands before you sign, it withdraws its own proposal.", tone: "block" as const },
];

const TONE = {
  act: { chip: "text-act bg-act-soft", stroke: "var(--color-act)" },
  need: { chip: "text-need bg-need-soft", stroke: "var(--color-need)" },
  block: { chip: "text-block bg-block-soft", stroke: "var(--color-block)" },
};

const RUN = [
  ["Reads your signed policy", "Position and sector limits, drawdown lines, banned situations."],
  ["Reads two clocks", "One for the business, one for the market, for every company it covers."],
  ["Checks live news", "Fresh, sourced coverage from You.com for each candidate."],
  ["Drafts a memo", "Gemini writes the thesis and three measurable kill signals."],
  ["Applies signing limits", "Act alone, ask you, or refuse, citing the rule."],
  ["Records who owns it", "Every decision stored in MongoDB with a name beside it."],
];

// Roadmap, in the order it would ship.
const NEXT = [
  ["Broker execution", "Signed trades routed to a paper, then live, brokerage account. Same signatures, real orders."],
  ["Kill-signal alerts", "The agent checks each signed kill signal on every run and asks you to review the moment one trips."],
  ["Tiered signing authority", "Analysts sign small trades, the PM signs larger ones, two signatures above a set size."],
  ["Learning memory", "Cognee recalls past decisions and mistakes, so each new memo cites what the fund learned."],
];

const STACK = [
  { icon: Database, t: "MongoDB Atlas", d: "Policy, portfolio, proposals and the full audit trail." },
  { icon: Newspaper, t: "You.com", d: "Live, sourced news before every decision." },
  { icon: Sparkles, t: "Gemini", d: "News triage and investment memos as structured output." },
  { icon: Brain, t: "Cognee", d: "Memory of past decisions. Integration ready." },
];

export default function Story() {
  const scroller = useRef<HTMLDivElement>(null);
  const page = useReveal<HTMLDivElement>();
  const [runRef, runProgress] = useScrollProgress<HTMLOListElement>(scroller);

  return (
    <div ref={scroller} className="fixed inset-0 z-50 overflow-y-auto bg-paper text-ink">
      <div ref={page}>
        <header className="sticky top-0 z-20 border-b border-white/[0.06] bg-vault text-white">
          <div className="mx-auto flex h-16 max-w-[1160px] items-center gap-3 px-6 md:px-8">
            <Logo size={26} dark /><span className="text-lead font-semibold">Clockwork</span>
            <Link href="/" className="press ml-auto inline-flex h-9 items-center rounded-lg bg-white px-4 text-sm font-medium text-vault transition hover:bg-white/90">Open the desk</Link>
          </div>
        </header>

        <section className="relative overflow-hidden bg-vault text-white">
          <div aria-hidden className="hero-grid absolute inset-0" />
          <div aria-hidden className="glow absolute -right-40 top-10 h-[620px] w-[620px] rounded-full bg-[radial-gradient(circle,rgba(47,79,224,.45),transparent_65%)] blur-2xl" />
          <div aria-hidden className="glow absolute -left-40 bottom-[-200px] h-[480px] w-[480px] rounded-full bg-[radial-gradient(circle,rgba(184,151,90,.18),transparent_65%)] blur-2xl [animation-delay:-6s]" />

          <div className="relative mx-auto grid min-h-[calc(100vh-4rem)] max-w-[1160px] items-center gap-14 px-6 py-16 md:px-8 lg:grid-cols-[1fr_auto]">
            <div className="max-w-[580px]">
              <div className="rise mb-7 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-meta text-white/60">
                <span className="h-1.5 w-1.5 rounded-full bg-brass" /> An AI analyst and risk officer for small funds
              </div>
              <h1 className="serif rise text-[56px] leading-[0.98] md:text-[84px]">Signing limits for AI&nbsp;agents.</h1>
              <p className="rise delay-2 mt-7 text-[19px] leading-[1.55] text-white/65 md:text-[20px]">
                Clockwork cuts risk on its own, and it never adds risk without your name on it. Every decision carries a rule, a source and an owner.
              </p>
              <div className="rise delay-3 mt-10 flex flex-wrap items-center gap-6">
                <Link href="/" className="press inline-flex h-12 items-center rounded-lg bg-white px-6 text-lead font-medium text-vault shadow-[0_10px_30px_-10px_rgba(127,151,255,.6)] transition hover:bg-white/90">Open the desk</Link>
                <a href="#why" className="text-lead text-white/60 underline decoration-white/20 underline-offset-[6px] transition hover:text-white hover:decoration-white/50">Why this matters</a>
              </div>
              <dl className="rise delay-3 mt-14 grid max-w-[520px] grid-cols-3 gap-6 border-t border-white/10 pt-6">
                {PROOF.map((x) => (
                  <div key={x.label}>
                    <dt className="sr-only">{x.label}</dt>
                    <dd className="serif text-[38px] leading-none text-white"><CountUp value={x.value} ms={1200} /></dd>
                    <dd className="mt-2 text-small leading-snug text-white/50">{x.label}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className="rise delay-2 justify-self-center"><HeroDial /></div>
          </div>
        </section>

        <section id="why" className="border-t border-line bg-card">
          <div className="mx-auto max-w-[1160px] px-6 py-24 md:px-8 md:py-32">
            <blockquote className="reveal max-w-[900px]">
              <p className="serif text-[40px] italic leading-[1.15] md:text-[56px]">&ldquo;Nobody wants to lose a large sum and have no one to blame.&rdquo;</p>
              <footer className="mt-5 text-lead text-muted">A friend in finance, on why agents still don&apos;t manage money.</footer>
            </blockquote>
            <div className="mt-20 grid gap-6 md:grid-cols-3">
              {WHY.map((w, i) => (
                <div key={w.t} className="reveal lift rounded-2xl border border-line bg-paper/60 p-7" style={{ ["--d" as string]: `${i * 120}ms` }}>
                  <span aria-hidden className="mb-5 block h-8 w-8 rounded-full border border-line bg-card shadow-[inset_0_0_0_6px_var(--color-paper)]" />
                  <h3 className="text-[19px] font-semibold tracking-[-0.01em]">{w.t}</h3>
                  <p className="mt-2 text-[15.5px] leading-relaxed text-ink/65">{w.d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="relative overflow-hidden border-t border-line">
          <div aria-hidden className="absolute inset-0 bg-[radial-gradient(900px_400px_at_50%_0%,rgba(47,79,224,.06),transparent_70%)]" />
          <div className="relative mx-auto max-w-[1160px] px-6 py-24 md:px-8 md:py-32">
            <h2 className="serif reveal max-w-[860px] text-[40px] leading-[1.08] md:text-[52px]">We give junior analysts signing limits. Clockwork gives them to an agent.</h2>
            <FlowDiagram />
            <div className="mt-6 grid gap-5 md:grid-cols-3">
              {OUTCOMES.map((a, i) => (
                <div key={a.title} className="reveal lift rounded-2xl border border-line bg-card p-7 elev" style={{ ["--d" as string]: `${200 + i * 140}ms` }}>
                  <span className={cn("grid h-11 w-11 place-items-center rounded-full", TONE[a.tone].chip)}><a.icon size={19} aria-hidden /></span>
                  <h3 className="mt-6 text-[20px] font-semibold tracking-[-0.01em]">{a.title}</h3>
                  <p className="mt-2.5 text-[15.5px] leading-relaxed text-ink/70">{a.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="border-t border-line bg-card">
          <div className="mx-auto grid max-w-[1160px] gap-14 px-6 py-24 md:px-8 md:py-32 lg:grid-cols-[360px_1fr]">
            <div className="reveal lg:sticky lg:top-28 lg:self-start">
              <h2 className="serif text-[40px] leading-tight">What happens when it runs</h2>
              <p className="mt-4 text-[16px] leading-relaxed text-ink/65">Six steps, every time, in the same order. You can watch each one in the app.</p>
            </div>
            <ol ref={runRef} className="relative ml-3">
              <span aria-hidden className="absolute bottom-0 left-0 top-0 w-px bg-line" />
              <span aria-hidden className="absolute left-0 top-0 w-px bg-accent transition-[height] duration-150" style={{ height: `${runProgress * 100}%` }} />
              {RUN.map(([t, d], k) => {
                const lit = runProgress >= (k + 0.5) / RUN.length;
                return (
                  <li key={t} className="reveal relative pb-10 pl-10 last:pb-0" style={{ ["--d" as string]: `${k * 60}ms` }}>
                    <span className={cn("absolute -left-[14px] top-0 grid h-7 w-7 place-items-center rounded-full border text-meta font-semibold transition-colors duration-300",
                      lit ? "border-accent bg-accent text-white" : "border-line bg-card text-muted")}>{k + 1}</span>
                    <h3 className="text-[18px] font-semibold leading-7">{t}</h3>
                    <p className="mt-1 text-lead text-ink/65">{d}</p>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        <section className="border-t border-line">
          <div className="mx-auto max-w-[1160px] px-6 py-24 md:px-8">
            <h2 className="serif reveal text-[34px]">Built on</h2>
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {STACK.map(({ icon: Icon, t, d }, i) => (
                <div key={t} className="reveal lift rounded-2xl border border-line bg-card p-6" style={{ ["--d" as string]: `${i * 90}ms` }}>
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-paper text-ink/80"><Icon size={18} aria-hidden /></span>
                  <p className="mt-5 text-[16px] font-semibold">{t}</p>
                  <p className="mt-1.5 text-[14.5px] leading-relaxed text-ink/65">{d}</p>
                </div>
              ))}
            </div>
            <p className="reveal mt-14 max-w-[640px] text-lead leading-relaxed text-muted">The investment rules come from practitioners with decades of fund-management experience. The agent enforces them and shows its work.</p>
          </div>
        </section>

        <section className="border-t border-line bg-card">
          <div className="mx-auto max-w-[1160px] px-6 py-24 md:px-8">
            <h2 className="serif reveal text-[34px]">What&apos;s next</h2>
            <p className="reveal mt-3 max-w-[640px] text-lead text-ink/65">The signing model stays the same. What it can touch grows.</p>
            <ol className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {NEXT.map(([t, d], i) => (
                <li key={t} className="reveal lift relative rounded-2xl border border-line bg-paper/60 p-6" style={{ ["--d" as string]: `${i * 90}ms` }}>
                  <span className="num text-meta font-semibold text-accent">{String(i + 1).padStart(2, "0")}</span>
                  <p className="mt-3 text-[16px] font-semibold">{t}</p>
                  <p className="mt-1.5 text-[14.5px] leading-relaxed text-ink/65">{d}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="relative overflow-hidden bg-vault text-white">
          <div aria-hidden className="hero-grid absolute inset-0 opacity-60" />
          <div aria-hidden className="glow absolute left-1/2 top-1/2 h-[420px] w-[820px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(ellipse,rgba(47,79,224,.35),transparent_65%)] blur-2xl" />
          <div className="relative mx-auto flex max-w-[1160px] flex-wrap items-center justify-between gap-8 px-6 py-24 md:px-8">
            <p className="serif reveal max-w-[640px] text-[40px] leading-[1.1] md:text-[52px]">Bold enough to act. Safe enough to trust.</p>
            <Link href="/" className="press reveal inline-flex h-12 items-center rounded-lg bg-white px-6 text-lead font-medium text-vault transition hover:bg-white/90">Open the desk</Link>
          </div>
        </section>
      </div>
    </div>
  );
}

/** Event in, policy check in the middle, three possible outcomes out; arrows animate to show direction. */
function FlowDiagram() {
  const out = [
    { y: 50, label: "Acts on its own", tone: TONE.act.stroke },
    { y: 130, label: "Asks for your signature", tone: TONE.need.stroke },
    { y: 210, label: "Refuses, citing the rule", tone: TONE.block.stroke },
  ];
  return (
    <div className="reveal mt-14 overflow-x-auto rounded-2xl border border-line bg-card p-6 elev" style={{ ["--d" as string]: "120ms" }}>
      <svg viewBox="0 0 1000 260" role="img" aria-label="A market event goes to Clockwork, which checks your signed policy and then acts, asks you, or refuses" className="min-w-[720px]">
        <defs>
          <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 z" fill="var(--color-slate)" />
          </marker>
        </defs>
        <g>
          <rect x="10" y="100" width="220" height="60" rx="14" fill="var(--color-paper)" stroke="var(--color-line)" />
          <text x="120" y="126" textAnchor="middle" fontSize="15" fontWeight="600" fill="var(--color-ink)">Market event</text>
          <text x="120" y="146" textAnchor="middle" fontSize="12.5" fill="var(--color-muted)">price move, news, new idea</text>
        </g>
        <path d="M232 130 H368" stroke="var(--color-slate)" strokeWidth="1.5" fill="none" className="flow-dash" markerEnd="url(#arrow)" />
        <g>
          <rect x="370" y="88" width="250" height="84" rx="16" fill="var(--color-vault)" />
          <circle cx="400" cy="130" r="11" fill="none" stroke="var(--color-brass)" strokeWidth="1.5" />
          <line x1="400" y1="130" x2="407" y2="137" stroke="var(--color-signal)" strokeWidth="2" strokeLinecap="round" />
          <text x="508" y="124" textAnchor="middle" fontSize="15" fontWeight="600" fill="#fff">Clockwork</text>
          <text x="508" y="145" textAnchor="middle" fontSize="12.5" fill="rgba(255,255,255,.6)">checks your signed policy</text>
        </g>
        {out.map((o) => (
          <g key={o.label}>
            <path d={`M622 130 C 690 130, 690 ${o.y + 20}, 758 ${o.y + 20}`} stroke={o.tone} strokeWidth="1.6" fill="none" className="flow-dash" markerEnd="url(#arrow)" />
            <rect x="760" y={o.y} width="230" height="40" rx="12" fill="var(--color-card)" stroke={o.tone} strokeOpacity=".45" />
            <circle cx="782" cy={o.y + 20} r="5" fill={o.tone} />
            <text x="796" y={o.y + 25} fontSize="14" fontWeight="500" fill="var(--color-ink)">{o.label}</text>
          </g>
        ))}
      </svg>
    </div>
  );
}
