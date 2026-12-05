"use client";
import { useEffect, useState } from "react";

const NUMBER = /^([^\d−-]*)([−-]?)(\d+(?:\.\d+)?)(.*)$/;

/** Animates the leading number in a string ("45%", "−18.0%", "12") from 0 to its value. */
export default function CountUp({ value, ms = 700 }: { value: string; ms?: number }) {
  const m = value.match(NUMBER);
  const animatable = m !== null;
  const [t, setT] = useState(0);

  useEffect(() => {
    if (!animatable) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setT(1);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / ms);
      setT(1 - Math.pow(1 - p, 3));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, ms, animatable]);

  if (!m) return <>{value}</>;
  const [, pre, sign, num, post] = m;
  const decimals = num.includes(".") ? num.split(".")[1].length : 0;
  return <>{pre}{sign}{(parseFloat(num) * t).toFixed(decimals)}{post}</>;
}
