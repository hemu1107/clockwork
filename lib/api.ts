"use client";
import type { LedgerEntry, Mandate, Portfolio, Proposal, ScanResult, Stock } from "./types";

export type PortfolioView = Omit<Portfolio, "holdings"> & {
  holdings: (Portfolio["holdings"][number] & { drawdownPct: number })[];
  sectorExposure: Record<string, number>;
};
export type Status = { mongo: boolean; youcom: boolean; gemini: boolean; cognee: boolean; owner: string };

async function req<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { cache: "no-store", ...init, headers: { "Content-Type": "application/json", ...(init?.headers || {}) } });
  const data: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const msg = data && typeof data === "object" && "error" in data ? String((data as { error: unknown }).error) : "";
    throw new Error(msg || `Request failed (${res.status})`);
  }
  return data as T;
}
const post = <T,>(url: string, body?: unknown) => req<T>(url, { method: "POST", body: body ? JSON.stringify(body) : undefined });

export const api = {
  status: () => req<Status>("/api/status"),
  stocks: () => req<Stock[]>("/api/stocks"),
  stock: (t: string) => req<Stock>(`/api/stock?t=${t}`),
  news: (t: string) => post<Stock>(`/api/news?t=${t}`),
  scan: () => post<ScanResult>("/api/scan"),
  proposals: () => req<Proposal[]>("/api/proposals"),
  approve: (id: string, signer: string) => post<LedgerEntry>("/api/approve", { id, signer }),
  reject: (id: string, signer: string, reason: string) => post<LedgerEntry>("/api/reject", { id, signer, reason }),
  ledger: () => req<LedgerEntry[]>("/api/ledger"),
  portfolio: () => req<PortfolioView>("/api/portfolio"),
  mandate: () => req<Mandate>("/api/mandate"),
  putMandate: (m: Partial<Mandate> & { signer: string }) => req<Mandate>("/api/mandate", { method: "PUT", body: JSON.stringify(m) }),
  simulate: (body: { type: "shock" | "headline" | "reset"; ticker?: string; pct?: number; text?: string }) => post<{ ok: boolean }>("/api/simulate", body),
};

// Lightweight cross-component refresh signal (scan, simulation, approvals).
export const REFRESH = "cw:refresh";
export const emitRefresh = () => window.dispatchEvent(new Event(REFRESH));
