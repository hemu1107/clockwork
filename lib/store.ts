// Data layer. Uses MongoDB when MONGODB_URI is set, otherwise an in-memory store seeded with sample data.
import { MongoClient, type Db } from "mongodb";
import type { Holding, LedgerEntry, Mandate, NewsItem, Portfolio, Proposal, Stock } from "./types";
import { sampleMandate, samplePortfolio, sampleStocks } from "./sample";

const OWNER = process.env.OWNER_NAME || "Portfolio Manager";

type Mem = {
  stocks: Stock[];
  basePrices: Record<string, number>;
  mandate: Mandate;
  portfolio: Portfolio;
  proposals: Proposal[];
  ledger: LedgerEntry[];
};

// Cached on globalThis so dev hot-reloads and warm serverless invocations reuse one client.
const g = globalThis as typeof globalThis & { __cwMongo?: Promise<MongoClient>; __cwMem?: Mem };

type Singleton<T> = T & { _id: string };
const DEFAULT_ID = "default";

export const usingMongo = () => Boolean(process.env.MONGODB_URI);

async function db(): Promise<Db> {
  if (!g.__cwMongo) g.__cwMongo = new MongoClient(process.env.MONGODB_URI!).connect();
  return (await g.__cwMongo).db(process.env.MONGODB_DB || "clockwork");
}

function mem(): Mem {
  if (!g.__cwMem) {
    const stocks = sampleStocks();
    g.__cwMem = {
      stocks,
      basePrices: Object.fromEntries(stocks.map((s) => [s.ticker, s.price])),
      mandate: sampleMandate(OWNER),
      portfolio: samplePortfolio(stocks),
      proposals: [],
      ledger: [],
    };
  }
  return g.__cwMem;
}

const strip = <T,>(d: unknown): T => {
  if (!d || typeof d !== "object") return d as T;
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { _id, ...rest } = d as Record<string, unknown>;
  return rest as T;
};

export const newId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

export async function getStocks(): Promise<Stock[]> {
  if (!usingMongo()) return mem().stocks;
  const docs = await (await db()).collection("stocks").find({}).sort({ ticker: 1 }).toArray();
  return docs.map((d) => strip<Stock>(d));
}

export async function getStock(ticker: string): Promise<Stock | null> {
  if (!usingMongo()) return mem().stocks.find((s) => s.ticker === ticker) ?? null;
  const d = await (await db()).collection("stocks").findOne({ ticker });
  return d ? strip<Stock>(d) : null;
}

export async function setNews(ticker: string, news: NewsItem[]) {
  if (!usingMongo()) {
    const s = mem().stocks.find((x) => x.ticker === ticker);
    if (s) {
      s.news = news;
      s.newsUpdatedAt = new Date().toISOString();
    }
    return;
  }
  await (await db()).collection("stocks").updateOne({ ticker }, { $set: { news, newsUpdatedAt: new Date().toISOString() } });
}

export async function addNews(ticker: string, item: NewsItem) {
  const s = await getStock(ticker);
  if (!s) return;
  await setNews(ticker, [item, ...(s.news || [])]);
}

export async function getMandate(): Promise<Mandate> {
  if (!usingMongo()) return mem().mandate;
  const d = await (await db()).collection<Singleton<Mandate>>("mandate").findOne({ _id: DEFAULT_ID });
  return d ? strip<Mandate>(d) : sampleMandate(OWNER);
}

export async function putMandate(m: Mandate) {
  if (!usingMongo()) {
    mem().mandate = m;
    return;
  }
  await (await db()).collection<Singleton<Mandate>>("mandate").replaceOne({ _id: DEFAULT_ID }, m, { upsert: true });
}

export async function getPortfolio(): Promise<Portfolio> {
  if (!usingMongo()) return mem().portfolio;
  const d = await (await db()).collection<Singleton<Portfolio>>("portfolio").findOne({ _id: DEFAULT_ID });
  return d ? strip<Portfolio>(d) : { cashPct: 100, holdings: [] };
}

export async function putPortfolio(p: Portfolio) {
  p.cashPct = Math.max(0, +(100 - p.holdings.reduce((a, h) => a + h.weightPct, 0)).toFixed(2));
  p.updatedAt = new Date().toISOString();
  if (!usingMongo()) {
    mem().portfolio = p;
    return;
  }
  await (await db()).collection<Singleton<Portfolio>>("portfolio").replaceOne({ _id: DEFAULT_ID }, p, { upsert: true });
}

export async function basePrice(ticker: string): Promise<number | null> {
  const s = await getStock(ticker);
  return s ? s.price : null;
}

export async function resetSimulation() {
  if (!usingMongo()) {
    const m = mem();
    m.stocks.forEach((s) => (s.news = (s.news || []).filter((n) => !n.simulated)));
    m.portfolio.holdings.forEach((h: Holding) => {
      h.price = m.basePrices[h.ticker] ?? h.price;
      h.peakPrice = Math.max(h.peakPrice, h.price);
    });
    return;
  }
  const d = await db();
  await d.collection<Stock>("stocks").updateMany({}, { $pull: { news: { simulated: true } } });
  const p = await getPortfolio();
  for (const h of p.holdings) {
    const bp = await basePrice(h.ticker);
    if (bp) h.price = bp;
  }
  await putPortfolio(p);
}

export async function listProposals(): Promise<Proposal[]> {
  const all = !usingMongo()
    ? [...mem().proposals]
    : (await (await db()).collection("proposals").find({}).toArray()).map((d) => strip<Proposal>(d));
  return all.sort((a, b) =>
    a.status === b.status ? b.createdAt.localeCompare(a.createdAt) : a.status === "pending" ? -1 : b.status === "pending" ? 1 : 0,
  );
}

export async function getProposal(id: string): Promise<Proposal | null> {
  if (!usingMongo()) return mem().proposals.find((p) => p.id === id) ?? null;
  const d = await (await db()).collection("proposals").findOne({ id });
  return d ? strip<Proposal>(d) : null;
}

export async function saveProposal(p: Proposal) {
  if (!usingMongo()) {
    const arr = mem().proposals;
    const i = arr.findIndex((x) => x.id === p.id);
    if (i >= 0) arr[i] = p;
    else arr.push(p);
    return;
  }
  await (await db()).collection("proposals").replaceOne({ id: p.id }, p, { upsert: true });
}

export async function listLedger(): Promise<LedgerEntry[]> {
  const all = !usingMongo()
    ? [...mem().ledger]
    : (await (await db()).collection("ledger").find({}).toArray()).map((d) => strip<LedgerEntry>(d));
  return all.sort((a, b) => b.ts.localeCompare(a.ts));
}

export async function addLedger(e: LedgerEntry) {
  if (!usingMongo()) {
    mem().ledger.push(e);
    return;
  }
  await (await db()).collection("ledger").insertOne({ ...e });
}
