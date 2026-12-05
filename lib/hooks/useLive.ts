"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { REFRESH } from "@/lib/api";

/** Loads once, then reloads whenever the app emits a refresh (agent run, signature, stress test). */
export function useLive<T>(loader: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Loaders are module-level api functions, but a ref keeps `load` stable even if a caller passes an inline one.
  const loaderRef = useRef(loader);
  loaderRef.current = loader;
  const alive = useRef(true);

  const load = useCallback(async () => {
    try {
      const next = await loaderRef.current();
      if (!alive.current) return;
      setData(next);
      setError(null);
    } catch (e) {
      if (alive.current) setError(e instanceof Error ? e.message : String(e));
    }
  }, []);

  useEffect(() => {
    alive.current = true;
    load();
    window.addEventListener(REFRESH, load);
    return () => {
      alive.current = false;
      window.removeEventListener(REFRESH, load);
    };
  }, [load]);

  return { data, error, loading: data === null && error === null, reload: load };
}

export const ago = (iso?: string) => {
  if (!iso) return "never";
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return `${Math.floor(s / 86400)} d ago`;
};
