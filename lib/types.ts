export type Phase = 1 | 2 | 3 | 4;
export const PHASE_NAMES: Record<Phase, string> = {
  1: "Break",
  2: "Value emerging",
  3: "Growth",
  4: "Euphoria",
};

export type Signal = { key: string; label: string; pass: boolean | null; value: string };

export type NewsLabel = "catalyst" | "red_flag" | "noise";
export type NewsItem = {
  title: string;
  url: string;
  source: string;
  date?: string;
  label: NewsLabel;
  summary?: string;
  simulated?: boolean;
};

export type Gap = "value_ahead" | "aligned" | "price_ahead";

export type Stock = {
  ticker: string;
  name: string;
  sector: string;
  industry?: string;
  marketCap?: number;
  price: number;
  change1d: number;
  valueClock: { phase: Phase; phaseName: string; score: number; signalsAvailable?: number; signals: Signal[] };
  priceClock: {
    phase: Phase;
    phaseName: string;
    signals: Signal[];
    drawdownPct: number;
    ma200?: number;
    high52?: number;
    rangePos?: number;
  };
  gap: Gap;
  news: NewsItem[];
  newsUpdatedAt?: string;
  updatedAt?: string;
};

export type Mandate = {
  owner: string;
  coreAllocationPct: [number, number];
  satelliteAllocationPct: [number, number];
  maxPositionPct: number;
  maxSectorPct: number;
  reviewDrawdownPct: number;
  autoExitDrawdownPct: number;
  maxDebtToEbitda: number;
  vetoKeywords: string[];
  preApprovedAutoActions: string[];
  approvedBy: string;
  approvedAt: string;
};

export type Holding = {
  ticker: string;
  bucket: "core" | "satellite";
  weightPct: number;
  costBasis: number;
  peakPrice: number;
  price: number;
  sector: string;
  openedAt?: string;
};

export type Portfolio = { cashPct: number; holdings: Holding[]; updatedAt?: string };

export type ProposalAction = "buy" | "add" | "review";
export type Proposal = {
  id: string;
  ticker: string;
  action: ProposalAction;
  sizePct: number;
  bucket: "core" | "satellite";
  thesis: string;
  killSignals: string[];
  sources: { title: string; url: string }[];
  status: "pending" | "approved" | "rejected";
  createdAt: string;
  decidedBy?: string;
  decidedAt?: string;
  reason?: string;
  aiGenerated?: boolean;
  memory?: string | null;
};

export type Tier = "act" | "propose" | "block" | "sign";
export type LedgerEntry = {
  id: string;
  ts: string;
  tier: Tier;
  ticker: string;
  action: string;
  rule: string;
  owner: string;
  approvedBy?: string;
  sources: { title: string; url: string }[];
  detail: string;
};

export type ScanResult = { acted: LedgerEntry[]; proposed: Proposal[]; blocked: LedgerEntry[] };
