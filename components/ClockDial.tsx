"use client";
import { useEffect, useId, useState } from "react";
import type { Phase } from "@/lib/types";

// Four phases read clockwise from twelve: I Break, II Value emerging (the target), III Growth, IV Euphoria.
// Long blued-steel hand = business (value clock); short graphite hand = market (price clock).

type Size = "xs" | "sm" | "lg" | "hero";
const PX: Record<Size, number> = { xs: 34, sm: 68, lg: 232, hero: 420 };
const NUMERALS = ["I", "II", "III", "IV"];
const NAMES = ["Break", "Value emerging", "Growth", "Euphoria"];

// Instrument-specific greys and enamel tones; brand colours come from theme tokens.
const INK = {
  accent: "var(--color-accent)",
  ink: "var(--color-ink)",
  muted: "var(--color-muted)",
  graphite: "var(--color-graphite)",
  brassLight: "var(--color-brass-light)",
  brass: "var(--color-brass)",
  brassDark: "var(--color-brass-dark)",
  parchment: "var(--color-parchment)",
  face: "#eef0ec",
  rim: "#c6cac3",
  rimSmall: "#dcdfda",
  bezelLine: "#d6d9d3",
  bezelLineHero: "#d9cfbb",
  tick: "#9aa09a",
  phaseName: "#8a9089",
  handSmall: "#8f958f",
  steelDark: "#1a2c8f",
  steelLight: "#5470f0",
  lume: "#f7f8fb",
};

export const phaseAngle = (p: Phase) => (p - 1) * 90 + 45;

function polar(c: number, r: number, deg: number) {
  const a = ((deg - 90) * Math.PI) / 180;
  return [c + r * Math.cos(a), c + r * Math.sin(a)] as const;
}

function sector(c: number, r: number, a0: number, a1: number) {
  const [x0, y0] = polar(c, r, a0);
  const [x1, y1] = polar(c, r, a1);
  return `M ${c} ${c} L ${x0} ${y0} A ${r} ${r} 0 0 1 ${x1} ${y1} Z`;
}

/** Tapered hand drawn at 12 o'clock; rotation is applied by CSS so it can animate. */
function handPath(c: number, len: number, base: number, tail: number) {
  return `M ${c - base} ${c + tail} L ${c - base * 0.35} ${c - len} L ${c} ${c - len - base * 0.9} L ${c + base * 0.35} ${c - len} L ${c + base} ${c + tail} Z`;
}

export default function ClockDial({ value, price, size = "sm", animate = true }: { value: Phase; price: Phase; size?: Size; animate?: boolean }) {
  const uid = useId().replace(/:/g, "");
  const [mounted, setMounted] = useState(!animate);
  useEffect(() => {
    if (!animate) return;
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, [animate]);

  const S = PX[size];
  const c = S / 2;
  const big = size === "lg" || size === "hero";
  const hero = size === "hero";
  const r = big ? c - (hero ? 40 : 30) : c - 1.5;
  // When both clocks read the same phase, splay the hands so neither hides the other.
  const splay = value === price ? (big ? 11 : 14) : 0;
  const vA = mounted ? phaseAngle(value) + splay : -40;
  const pA = mounted ? phaseAngle(price) - splay : -40;
  const ahead = value > price;
  const handT = "transform 1100ms cubic-bezier(.22,1.2,.36,1)";

  return (
    <svg width={S} height={S} viewBox={`0 0 ${S} ${S}`} role="img" className="shrink-0 overflow-visible"
      aria-label={`Business in phase ${value} (${NAMES[value - 1]}), market in phase ${price} (${NAMES[price - 1]})`}>
      <defs>
        <radialGradient id={`face-${uid}`} cx="50%" cy="40%" r="68%">
          <stop offset="0%" stopColor="#fff" />
          <stop offset="100%" stopColor={INK.face} />
        </radialGradient>
        <linearGradient id={`blued-${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={INK.steelDark} />
          <stop offset="50%" stopColor={INK.steelLight} />
          <stop offset="100%" stopColor={INK.steelDark} />
        </linearGradient>
      </defs>

      {hero && (
        <>
          <defs>
            <linearGradient id={`brass-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={INK.brassLight} />
              <stop offset="45%" stopColor={INK.brass} />
              <stop offset="100%" stopColor={INK.brassDark} />
            </linearGradient>
          </defs>
          <circle cx={c} cy={c} r={r + 20} fill="none" stroke={`url(#brass-${uid})`} strokeWidth="6" />
          <circle cx={c} cy={c} r={r + 16.5} fill={INK.parchment} />
        </>
      )}
      {big && <circle cx={c} cy={c} r={r + (hero ? 14 : 9)} fill="none" stroke={hero ? INK.bezelLineHero : INK.bezelLine} strokeWidth={1} />}
      <circle cx={c} cy={c} r={r} fill={big ? `url(#face-${uid})` : "#fff"} stroke={big ? INK.rim : INK.rimSmall} strokeWidth={big ? 1.25 : 1} />

      <path d={sector(c, r, 90, 180)} fill={INK.accent} fillOpacity={ahead ? 0.09 : 0.05} style={{ transition: "fill-opacity 600ms" }} />

      {big && Array.from({ length: 60 }).map((_, i) => {
        const major = i % 15 === 0;
        const mid = i % 5 === 0;
        const inner = r - (major ? (hero ? 16 : 11) : mid ? (hero ? 10 : 7) : (hero ? 5 : 3.5));
        const [x0, y0] = polar(c, inner, i * 6);
        const [x1, y1] = polar(c, r - 2, i * 6);
        return <line key={i} x1={x0} y1={y0} x2={x1} y2={y1} stroke={major ? INK.ink : INK.tick} strokeWidth={major ? 1.6 : mid ? 1 : 0.6} />;
      })}
      {!big && [0, 90, 180, 270].map((a) => {
        const [x0, y0] = polar(c, r * 0.72, a);
        const [x1, y1] = polar(c, r, a);
        return <line key={a} x1={x0} y1={y0} x2={x1} y2={y1} stroke={INK.rim} strokeWidth="1" />;
      })}

      {big && NUMERALS.map((n, k) => {
        const [x, y] = polar(c, r + (hero ? 7 : 19), k * 90 + 45);
        return <text key={n} x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize={hero ? 14 : 13}
          fontFamily="var(--font-sign)" fill={k === 1 ? INK.accent : INK.muted}>{n}</text>;
      })}

      {/* Phase names engraved along the chapter ring; bottom names run the other way so they read upright. */}
      {big && NAMES.map((name, k) => {
        const fs = hero ? 12 : 8.5;
        const top = k === 0 || k === 3;
        const R = top ? r - (hero ? 32 : 24) : r - (hero ? 32 : 24) + fs * 0.78;
        const a0 = k * 90 + 6, a1 = k * 90 + 84;
        const [x0, y0] = polar(c, R, top ? a0 : a1);
        const [x1, y1] = polar(c, R, top ? a1 : a0);
        const id = `ring-${uid}-${k}`;
        return (
          <g key={name}>
            <path id={id} d={`M ${x0} ${y0} A ${R} ${R} 0 0 ${top ? 1 : 0} ${x1} ${y1}`} fill="none" />
            <text fontSize={fs} letterSpacing={hero ? 0.6 : 0.3} fill={k === 1 ? INK.accent : INK.phaseName} fontWeight={k === 1 ? 600 : 450}>
              <textPath href={`#${id}`} startOffset="50%" textAnchor="middle">{name}</textPath>
            </text>
          </g>
        );
      })}

      <g style={{ transform: `rotate(${pA}deg)`, transformOrigin: `${c}px ${c}px`, transition: handT }}>
        {big
          ? <path d={handPath(c, r * (hero ? 0.48 : 0.42), hero ? 6 : 4, hero ? 22 : 14)} fill={INK.graphite} />
          : <line x1={c} y1={c} x2={c} y2={c - r * 0.55} stroke={INK.handSmall} strokeWidth={size === "xs" ? 2 : 2.5} strokeLinecap="round" />}
      </g>

      <g style={{ transform: `rotate(${vA}deg)`, transformOrigin: `${c}px ${c}px`, transition: handT, transitionDelay: "90ms" }}>
        {big ? (
          <>
            <path d={handPath(c, r * (hero ? 0.74 : 0.62), hero ? 5 : 3.4, hero ? 30 : 18)} fill={`url(#blued-${uid})`} />
            <circle cx={c} cy={c - r * (hero ? 0.56 : 0.47)} r={hero ? 3.2 : 2.2} fill={INK.lume} stroke={INK.steelDark} strokeWidth="0.8" />
          </>
        ) : <line x1={c} y1={c} x2={c} y2={c - r * 0.86} stroke={INK.accent} strokeWidth={size === "xs" ? 2 : 2.5} strokeLinecap="round" />}
      </g>

      <circle cx={c} cy={c} r={big ? (hero ? 9 : 6) : size === "xs" ? 1.8 : 2.6} fill={INK.ink} />
      {big && <circle cx={c} cy={c} r={hero ? 3 : 2} fill={INK.rim} />}
    </svg>
  );
}

export function DialLegend() {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-meta text-muted">
      <span className="flex items-center gap-2"><span className="h-[3px] w-5 rounded-full bg-accent" /> Business</span>
      <span className="flex items-center gap-2"><span className="h-[3px] w-4 rounded-full bg-graphite" /> Market</span>
      <span className="flex items-center gap-2"><span className="h-3 w-3 rounded-sm border border-line bg-accent-soft" /> Phase II, where the agent looks</span>
    </div>
  );
}
