// SAMPLE DATA, used only when MONGODB_URI is not set (local preview, broken connection).
// Numbers are illustrative placeholders, not market data. The UI shows a "Sample data" banner.
import type { Mandate, Portfolio, Phase, Signal, Stock } from "./types";
import { PHASE_NAMES } from "./types";

const META: [string, string, string, number][] = [
  ["JPM", "JPMorgan Chase & Co.", "Financial Services", 245],
  ["MS", "Morgan Stanley", "Financial Services", 128],
  ["GS", "The Goldman Sachs Group", "Financial Services", 590],
  ["BLK", "BlackRock", "Financial Services", 980],
  ["MCO", "Moody's Corporation", "Financial Services", 470],
  ["SPGI", "S&P Global", "Financial Services", 505],
  ["MSCI", "MSCI Inc.", "Financial Services", 560],
  ["PFE", "Pfizer", "Healthcare", 26],
  ["VZ", "Verizon Communications", "Communication Services", 41],
  ["CL", "Colgate-Palmolive", "Consumer Defensive", 88],
  ["EL", "The Estée Lauder Companies", "Consumer Defensive", 72],
  ["TPR", "Tapestry", "Consumer Cyclical", 78],
  ["RL", "Ralph Lauren", "Consumer Cyclical", 265],
  ["TTWO", "Take-Two Interactive", "Communication Services", 205],
  ["DDOG", "Datadog", "Technology", 132],
  ["ETSY", "Etsy", "Consumer Cyclical", 52],
  ["PTON", "Peloton Interactive", "Consumer Cyclical", 7.4],
  ["OSCR", "Oscar Health", "Healthcare", 15],
  ["LMND", "Lemonade", "Financial Services", 34],
  ["MDB", "MongoDB", "Technology", 270],
];

// value phase, price phase, drawdown %, 1d change: hand-picked so every phase and gap appears
const SHAPE: Record<string, [Phase, Phase, number, number]> = {
  JPM: [3, 3, 4, 0.6], MS: [3, 3, 6, 0.4], GS: [4, 4, 2, 1.1], BLK: [3, 3, 7, -0.2],
  MCO: [4, 3, 8, 0.3], SPGI: [3, 3, 9, -0.4], MSCI: [3, 2, 16, -0.8], PFE: [2, 1, 34, -1.2],
  VZ: [3, 2, 12, 0.2], CL: [3, 2, 14, -0.3], EL: [2, 1, 48, -2.1], TPR: [4, 4, 3, 1.4],
  RL: [4, 4, 1, 0.9], TTWO: [3, 3, 5, 0.7], DDOG: [3, 2, 21, -1.6], ETSY: [3, 2, 27, -0.9],
  PTON: [2, 1, 41, -3.2], OSCR: [3, 2, 31, -2.4], LMND: [2, 3, 10, 2.2], MDB: [3, 2, 24, -1.1],
};

function valueSignals(phase: Phase): Signal[] {
  const passes = phase === 1 ? 1 : phase === 2 ? 2 : phase === 3 ? 4 : 5;
  const base: Omit<Signal, "pass">[] = [
    { key: "roe_trend", label: "Return on equity rising (3y)", value: "sample" },
    { key: "margin_trend", label: "Operating margin flat or rising (3q)", value: "sample" },
    { key: "fcf", label: "Free cash flow positive", value: "sample" },
    { key: "debt_trend", label: "Debt falling (YoY)", value: "sample" },
    { key: "cash_conversion", label: "Cash conversion > 0.75", value: "sample" },
  ];
  return base.map((s, i) => ({ ...s, pass: i < passes }));
}

function priceSignals(dd: number, phase: Phase): Signal[] {
  return [
    { key: "drawdown", label: "Distance from 52-week high", pass: dd < 20, value: `-${dd.toFixed(1)}%` },
    { key: "ma200", label: "Above 200-day average", pass: phase >= 3, value: "sample" },
    { key: "range5y", label: "Position in 5-year range", pass: phase >= 3, value: "sample" },
    { key: "inst", label: "Institutional ownership", pass: null, value: "sample" },
    { key: "ret3m", label: "3-month return", pass: phase >= 3, value: "sample" },
  ];
}

export function sampleStocks(): Stock[] {
  return META.map(([ticker, name, sector, price]) => {
    const [vp, pp, dd, chg] = SHAPE[ticker];
    const gap = vp > pp ? "value_ahead" : vp === pp ? "aligned" : "price_ahead";
    const vs = valueSignals(vp);
    return {
      ticker, name, sector, price, change1d: chg,
      valueClock: { phase: vp, phaseName: PHASE_NAMES[vp], score: vs.filter((s) => s.pass).length, signals: vs },
      priceClock: { phase: pp, phaseName: PHASE_NAMES[pp], signals: priceSignals(dd, pp), drawdownPct: dd },
      gap, news: [],
    } as Stock;
  });
}

export function sampleMandate(owner: string): Mandate {
  return {
    owner,
    coreAllocationPct: [50, 70],
    satelliteAllocationPct: [20, 50],
    maxPositionPct: 15,
    maxSectorPct: 40,
    reviewDrawdownPct: 15,
    autoExitDrawdownPct: 30,
    maxDebtToEbitda: 2,
    vetoKeywords: ["auditor resign", "restatement", "sec investigation", "fraud", "accounting irregular", "going concern"],
    preApprovedAutoActions: ["exit_on_drawdown", "trim_over_max_position"],
    approvedBy: owner,
    approvedAt: new Date().toISOString(),
  };
}

export function samplePortfolio(stocks: Stock[]): Portfolio {
  const seed: [string, "core" | "satellite", number][] = [
    ["JPM", "core", 14], ["SPGI", "core", 12], ["MCO", "core", 10], ["CL", "core", 9], ["PTON", "satellite", 6],
  ];
  const holdings = seed.map(([t, bucket, w]) => {
    const s = stocks.find((x) => x.ticker === t)!;
    return { ticker: t, bucket, weightPct: w, costBasis: s.price, peakPrice: s.price, price: s.price, sector: s.sector };
  });
  return { cashPct: 100 - holdings.reduce((a, h) => a + h.weightPct, 0), holdings };
}
