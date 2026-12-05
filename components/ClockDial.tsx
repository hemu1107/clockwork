"use client";
import { useEffect, useState } from "react";
import type { Phase } from "@/lib/types";

// Four phases around the face, clockwise from 12 o'clock:
// 1 Break · 2 Value emerging (target zone, tinted) · 3 Growth · 4 Euphoria.
// Blue hand = value clock (business reality). Gray hand = price clock (market behaviour).
const angleFor = (p: Phase) => (p - 1) * 90 + 45; // middle of each quadrant, degrees from 12 o'clock

function arc(cx: number, cy: number, r: number, a0: number, a1: number) {
  const rad = (a: number) => ((a - 90) * Math.PI) / 180;
  const x0 = cx + r * Math.cos(rad(a0)), y0 = cy + r * Math.sin(rad(a0));
  const x1 = cx + r * Math.cos(rad(a1)), y1 = cy + r * Math.sin(rad(a1));
  return `M ${cx} ${cy} L ${x0} ${y0} A ${r} ${r} 0 0 1 ${x1} ${y1} Z`;
}

export default function ClockDial({ value, price, size = "sm" }: { value: Phase; price: Phase; size?: "xs" | "sm" | "lg" }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);
  const S = size === "lg" ? 220 : size === "xs" ? 34 : 68;
  const c = S / 2;
  const r = c - (size === "lg" ? 26 : size === "xs" ? 1.5 : 4);
  const labels = ["1", "2", "3", "4"];
  const names = ["Break", "Value emerging", "Growth", "Euphoria"];
  const vA = mounted ? angleFor(value) : 0;
  const pA = mounted ? angleFor(price) : 0;

  return (
    <svg width={S} height={S} viewBox={`0 0 ${S} ${S}`} role="img" aria-label={`Value phase ${value}, price phase ${price}`}>
      <circle cx={c} cy={c} r={r} fill="#fff" stroke="#E5E7EB" />
      <path d={arc(c, c, r, 90, 180)} fill="#EEF2FF" />
      {[0, 90, 180, 270].map((a) => {
        const rad = ((a - 90) * Math.PI) / 180;
        return <line key={a} x1={c} y1={c} x2={c + r * Math.cos(rad)} y2={c + r * Math.sin(rad)} stroke="#E5E7EB" />;
      })}
      {size === "lg" &&
        labels.map((l, i) => {
          const a = ((i * 90 + 45 - 90) * Math.PI) / 180;
          const lx = c + (r + 14) * Math.cos(a), ly = c + (r + 14) * Math.sin(a);
          const ix = c + r * 0.62 * Math.cos(a), iy = c + r * 0.62 * Math.sin(a);
          return (
            <g key={l}>
              <text x={lx} y={ly + 4} textAnchor="middle" fontSize="11" fill="#6B7280" className="num">{l}</text>
              <text x={ix} y={iy + 3} textAnchor="middle" fontSize="9.5" fill="#9CA3AF">{names[i]}</text>
            </g>
          );
        })}
      {/* price hand (gray, shorter) */}
      <g className="hand" style={{ transform: `rotate(${pA}deg)` }}>
        <line x1={c} y1={c} x2={c} y2={c - r * 0.55} stroke="#9CA3AF" strokeWidth={size === "lg" ? 4 : size === "xs" ? 2 : 2.5} strokeLinecap="round" />
      </g>
      {/* value hand (blue, longer) */}
      <g className="hand" style={{ transform: `rotate(${vA}deg)` }}>
        <line x1={c} y1={c} x2={c} y2={c - r * 0.85} stroke="#1E3A8A" strokeWidth={size === "lg" ? 4 : size === "xs" ? 2 : 2.5} strokeLinecap="round" />
      </g>
      <circle cx={c} cy={c} r={size === "lg" ? 5 : size === "xs" ? 1.6 : 2.5} fill="#111827" />
    </svg>
  );
}

export function DialLegend() {
  return (
    <div className="flex items-center gap-4 text-xs text-muted">
      <span className="flex items-center gap-1.5"><span className="h-0.5 w-4 rounded bg-accent" /> Value clock (business)</span>
      <span className="flex items-center gap-1.5"><span className="h-0.5 w-4 rounded bg-[#9CA3AF]" /> Price clock (market)</span>
      <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm bg-accent-soft border border-line" /> Phase 2 target zone</span>
    </div>
  );
}
