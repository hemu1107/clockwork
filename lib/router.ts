// The agent. Risk-reducing actions run on their own when the mandate pre-approves them.
// Risk-adding actions become proposals that a named person must sign. Rule breaches are blocked.
import type { Holding, LedgerEntry, Mandate, Portfolio, Proposal, ScanResult, Stock } from "./types";
import { AGENT_NAME, isQuotePage } from "./fund";
import {
  addLedger, getMandate, getPortfolio, getStocks, listLedger, listProposals, newId, putPortfolio, saveProposal,
} from "./store";
import { labelNews, writeMemo } from "./gemini";
import { fetchNews } from "./youcom";
import { setNews } from "./store";
import { recall, remember } from "./cognee";

export const DEFAULT_SIZE_PCT = 5;
const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

// ---------- pure helpers (unit-testable)
/** A business only counts as "ahead" if neither of its trend signals is deteriorating. */
export const trendsIntact = (s: Stock) =>
  !s.valueClock.signals.some((x) => (x.key === "roe_trend" || x.key === "margin_trend") && x.pass === false);

const NEWS_TTL_MS = 6 * 60 * 60 * 1000;

/** Fetch and label fresh news for a stock before the agent judges it, so vetoes and sources are real. */
async function refreshNews(s: Stock, m: Mandate): Promise<Stock> {
  const fresh = s.newsUpdatedAt && Date.now() - new Date(s.newsUpdatedAt).getTime() < NEWS_TTL_MS;
  if (fresh || !(process.env.YOU_API_KEY || process.env.YDC_API_KEY)) return s;
  try {
    const labelled = await labelNews(s, await fetchNews(s.ticker, s.name), m);
    const news = [...(s.news || []).filter((n) => n.simulated), ...labelled];
    await setNews(s.ticker, news);
    return { ...s, news, newsUpdatedAt: new Date().toISOString() };
  } catch (e) {
    console.error(`News refresh skipped for ${s.ticker}:`, e);
    return s;
  }
}

export const drawdownPct = (h: Holding) => (h.peakPrice > 0 ? ((h.peakPrice - h.price) / h.peakPrice) * 100 : 0);

export function sectorExposure(p: Portfolio): Record<string, number> {
  const out: Record<string, number> = {};
  for (const h of p.holdings) out[h.sector] = +((out[h.sector] || 0) + h.weightPct).toFixed(2);
  return out;
}

export function vetoHit(stock: Stock, m: Mandate) {
  for (const n of stock.news || []) {
    const text = `${n.title} ${n.summary ?? ""}`.toLowerCase();
    const kw = m.vetoKeywords.find((k) => text.includes(k.toLowerCase()));
    if (kw) return { news: n, reason: `Veto keyword "${kw}" found in news` };
    if (n.label === "red_flag") return { news: n, reason: "Red-flag news item" };
  }
  return null;
}

function entry(tier: LedgerEntry["tier"], ticker: string, action: string, rule: string, owner: string, detail: string,
  sources: LedgerEntry["sources"] = [], approvedBy?: string): LedgerEntry {
  return { id: newId(), ts: new Date().toISOString(), tier, ticker, action, rule, owner, approvedBy, sources, detail };
}

// ---------- scan
export async function scan(): Promise<ScanResult> {
  const [stocks, mandate, portfolio, proposals, ledger] = await Promise.all([getStocks(), getMandate(), getPortfolio(), listProposals(), listLedger()]);
  const priorBlocks = new Set(ledger.filter((e) => e.tier === "block").map((e) => `${e.ticker}:${e.rule}`));
  const pending = new Set(proposals.filter((p) => p.status === "pending").map((p) => `${p.ticker}:${p.action}`));
  const result: ScanResult = { acted: [], proposed: [], blocked: [] };
  const preApproval = `pre-approved by ${mandate.approvedBy} on ${fmtDate(mandate.approvedAt)}`;

  // 1. Holdings: risk-reducing actions
  const keep: Holding[] = [];
  for (const h of portfolio.holdings) {
    const dd = drawdownPct(h);
    if (dd >= mandate.autoExitDrawdownPct && mandate.preApprovedAutoActions.includes("exit_on_drawdown")) {
      const e = entry("act", h.ticker, `Exited ${h.weightPct}% position`,
        `Auto-exit at -${mandate.autoExitDrawdownPct}% drawdown (${preApproval})`, mandate.owner,
        `Drawdown from peak reached -${dd.toFixed(1)}% ($${h.peakPrice.toFixed(2)} → $${h.price.toFixed(2)}). Capital returned to cash.`,
        [], mandate.approvedBy);
      result.acted.push(e);
      continue; // drop holding
    }
    if (h.weightPct > mandate.maxPositionPct && mandate.preApprovedAutoActions.includes("trim_over_max_position")) {
      const from = h.weightPct;
      h.weightPct = mandate.maxPositionPct;
      result.acted.push(entry("act", h.ticker, `Trimmed ${from}% → ${h.weightPct}%`,
        `Single position capped at ${mandate.maxPositionPct}% (${preApproval})`, mandate.owner,
        `Position exceeded the limit, trimmed back to the cap.`, [], mandate.approvedBy));
    }
    if (dd >= mandate.reviewDrawdownPct && dd < mandate.autoExitDrawdownPct && !pending.has(`${h.ticker}:review`)) {
      const p: Proposal = {
        id: newId(), ticker: h.ticker, action: "review", sizePct: h.weightPct, bucket: h.bucket,
        thesis: `${h.ticker} is ${dd.toFixed(1)}% below its peak, past the -${mandate.reviewDrawdownPct}% review line. The mandate requires a human to re-confirm or change the thesis before the -${mandate.autoExitDrawdownPct}% automatic exit.`,
        killSignals: [`Price reaches -${mandate.autoExitDrawdownPct}% from peak (automatic exit)`, "Original thesis signal has failed", "A better opportunity needs the capital"],
        sources: [], status: "pending", createdAt: new Date().toISOString(),
      };
      result.proposed.push(p);
      pending.add(`${h.ticker}:review`);
    }
    keep.push(h);
  }
  if (result.acted.length) await putPortfolio({ ...portfolio, holdings: keep });

  // 2. Candidates: risk-adding actions
  const held = new Set(keep.map((h) => h.ticker));
  const exposure = sectorExposure({ ...portfolio, holdings: keep });
  const ranked = stocks
    .filter((s) => s.gap === "value_ahead" && !held.has(s.ticker) && trendsIntact(s))
    .sort((a, b) => b.valueClock.phase - b.priceClock.phase - (a.valueClock.phase - a.priceClock.phase) || b.valueClock.score - a.valueClock.score)
    .slice(0, 4);
  // Pull live news for every candidate in parallel before deciding.
  const candidates = await Promise.all(ranked.map((s) => refreshNews(s, mandate)));

  // A red flag on a stock with a pending buy withdraws that proposal before anyone can sign it.
  for (const p of proposals.filter((x) => x.status === "pending" && x.action === "buy")) {
    const s = stocks.find((x) => x.ticker === p.ticker);
    const veto = s && vetoHit(s, mandate);
    if (!veto) continue;
    await saveProposal({ ...p, status: "rejected", decidedBy: AGENT_NAME, decidedAt: new Date().toISOString(), reason: veto.reason });
    pending.delete(`${p.ticker}:buy`);
    result.blocked.push(entry("block", p.ticker, `Withdrew pending buy of ${p.sizePct}%`,
      `Governance veto: ${veto.reason}`, mandate.owner,
      `New information arrived before signature: "${veto.news.title}". The proposal was withdrawn automatically.`,
      [{ title: veto.news.title, url: veto.news.url }]));
    priorBlocks.add(`${p.ticker}:Governance veto: ${veto.reason}`);
  }

  for (const s of candidates) {
    if (pending.has(`${s.ticker}:buy`)) continue;
    const veto = vetoHit(s, mandate);
    if (veto) {
      if (priorBlocks.has(`${s.ticker}:Governance veto: ${veto.reason}`)) continue;
      result.blocked.push(entry("block", s.ticker, `Blocked buy of ${DEFAULT_SIZE_PCT}%`,
        `Governance veto: ${veto.reason}`, mandate.owner,
        `Value clock is ahead of price, but the mandate forbids buying with this flag open: "${veto.news.title}".`,
        [{ title: veto.news.title, url: veto.news.url }]));
      continue;
    }
    const after = (exposure[s.sector] || 0) + DEFAULT_SIZE_PCT;
    if (after > mandate.maxSectorPct) {
      if (priorBlocks.has(`${s.ticker}:Sector limit: ${s.sector} would reach ${after}% (max ${mandate.maxSectorPct}%)`)) continue;
      result.blocked.push(entry("block", s.ticker, `Blocked buy of ${DEFAULT_SIZE_PCT}%`,
        `Sector limit: ${s.sector} would reach ${after}% (max ${mandate.maxSectorPct}%)`, mandate.owner,
        `Current ${s.sector} exposure is ${exposure[s.sector] || 0}%.`));
      continue;
    }
    const memory = await recall(
      `What past Clockwork decisions, outcomes or mistakes are relevant to buying ${s.name} (${s.ticker}, ${s.sector})? Include other ${s.sector} stocks bought when value was ahead of price, and any that were exited on drawdown or blocked.`,
    );
    const memo = await writeMemo(s, DEFAULT_SIZE_PCT, memory);
    const sources = (s.news || [])
      .filter((n) => n.label !== "red_flag" && n.url.startsWith("http") && !isQuotePage(n.url, n.title))
      .sort((a, b) => Number(b.label === "catalyst") - Number(a.label === "catalyst"))
      .slice(0, 3)
      .map((n) => ({ title: n.title, url: n.url }));
    result.proposed.push({
      id: newId(), ticker: s.ticker, action: "buy", sizePct: DEFAULT_SIZE_PCT, bucket: "satellite",
      thesis: memo.thesis, killSignals: memo.killSignals, sources, status: "pending",
      createdAt: new Date().toISOString(), aiGenerated: memo.aiGenerated, memory,
    });
  }

  // 3. Persist
  for (const p of result.proposed) {
    await saveProposal(p);
    await addLedger(entry("propose", p.ticker,
      p.action === "review" ? "Requested thesis review" : `Proposed ${p.action} of ${p.sizePct}%`,
      p.action === "review" ? `Review at -${mandate.reviewDrawdownPct}% drawdown` : "Adds risk: requires signed approval",
      mandate.owner, "Waiting for signature in the Inbox.", p.sources));
  }
  for (const e of [...result.acted, ...result.blocked]) {
    await addLedger(e);
    await remember(memoryRecord(e));
  }
  return result;
}

// One plain-language line per decision, so Cognee can connect tickers, sectors, rules and people.
export const memoryRecord = (e: LedgerEntry, extra = "") =>
  `${e.ts.slice(0, 10)}: Clockwork ${e.tier === "act" ? "acted automatically" : e.tier === "block" ? "blocked an action" : e.tier === "sign" ? "recorded a signed decision" : "proposed an action"} on ${e.ticker}. Action: ${e.action}. Rule: ${e.rule}. ${e.detail} Accountable: ${e.approvedBy || e.owner}. ${extra}`.trim();

// ---------- decisions
export async function approve(p: Proposal, signer: string): Promise<LedgerEntry> {
  const [mandate, portfolio, stocks] = await Promise.all([getMandate(), getPortfolio(), getStocks()]);
  const now = new Date().toISOString();
  let action = "";
  if (p.action === "buy" || p.action === "add") {
    const s = stocks.find((x) => x.ticker === p.ticker);
    if (s) {
      const existing = portfolio.holdings.find((h) => h.ticker === p.ticker);
      if (existing) existing.weightPct += p.sizePct;
      else portfolio.holdings.push({ ticker: s.ticker, bucket: p.bucket, weightPct: p.sizePct, costBasis: s.price, peakPrice: s.price, price: s.price, sector: s.sector, openedAt: now });
      await putPortfolio(portfolio);
    }
    action = `Bought ${p.sizePct}% (${p.bucket})`;
  } else {
    action = "Thesis re-confirmed, position kept";
  }
  await saveProposal({ ...p, status: "approved", decidedBy: signer, decidedAt: now });
  const e = entry("sign", p.ticker, action, "Signed approval", mandate.owner, `Approved by ${signer}. Kill signals on file for review: ${p.killSignals.join("; ")}`, p.sources, signer);
  await addLedger(e);
  await remember(memoryRecord(e, `Thesis: ${p.thesis}`));
  return e;
}

export async function reject(p: Proposal, signer: string, reason: string): Promise<LedgerEntry> {
  const mandate = await getMandate();
  const now = new Date().toISOString();
  await saveProposal({ ...p, status: "rejected", decidedBy: signer, decidedAt: now, reason });
  const e = entry("sign", p.ticker, `Rejected ${p.action}`, "Signed rejection", mandate.owner, reason || "No reason given.", p.sources, signer);
  await addLedger(e);
  await remember(memoryRecord(e, `Rejected thesis: ${p.thesis}`));
  return e;
}
