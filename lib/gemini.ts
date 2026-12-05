// Gemini: labels news and writes proposal memos. Every call has a deterministic fallback so the demo never breaks.
// Uses the Interactions API: newer Gemini API keys get 404 from models.generateContent.
import { GoogleGenAI } from "@google/genai";
import type { Mandate, NewsItem, NewsLabel, Stock } from "./types";
import type { RawNews } from "./youcom";

const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

function client() {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;
  return new GoogleGenAI({ apiKey: key });
}

/** One structured-JSON call to Gemini. Returns the raw JSON text. */
async function generateJson(ai: GoogleGenAI, input: string, schema: Record<string, unknown>): Promise<string> {
  const res = await ai.interactions.create({
    model: MODEL,
    input,
    response_format: { type: "text", mime_type: "application/json", schema },
  });
  return res.output_text ?? "";
}

export const geminiEnabled = () => Boolean(process.env.GEMINI_API_KEY);

function keywordLabel(text: string, veto: string[]): NewsLabel {
  const t = text.toLowerCase();
  if (veto.some((k) => t.includes(k.toLowerCase()))) return "red_flag";
  if (/(lawsuit|probe|investigation|downgrade|recall|guidance cut|layoff|default|delist)/.test(t)) return "red_flag";
  if (/(upgrade|beat|raises guidance|new ceo|launch|buyback|acquisition|partnership|record)/.test(t)) return "catalyst";
  return "noise";
}

export async function labelNews(stock: Stock, raw: RawNews[], mandate: Mandate): Promise<NewsItem[]> {
  const fallback = () =>
    raw.map((r) => ({ ...r, label: keywordLabel(`${r.title} ${r.snippet}`, mandate.vetoKeywords), summary: r.snippet }));
  const ai = client();
  if (!ai || raw.length === 0) return fallback();

  try {
    const text = await generateJson(
      ai,
      `You are a buy-side analyst. For each news item about ${stock.name} (${stock.ticker}), label it:
"catalyst" = could improve the business or its valuation (new management, product, guidance raise, margin improvement, buyback, favorable regulation);
"red_flag" = ONLY governance, legal, accounting, regulatory-enforcement or solvency risk (fraud, restatement, auditor issues, SEC/DOJ action, lawsuits with material exposure, covenant breach, going-concern doubt), or anything matching: ${mandate.vetoKeywords.join(", ")};
"noise" = price commentary, technical analysis, analyst opinions or price targets, "is the stock headed lower" style pieces, routine earnings previews, or unrelated items. A falling share price alone is never a red flag.
Write a one-sentence factual summary. Return items in the same order.

${raw.map((r, i) => `[${i}] ${r.title}\n${r.snippet}`).join("\n\n")}`,
      {
        type: "array",
        items: {
          type: "object",
          properties: {
            index: { type: "integer" },
            label: { type: "string", enum: ["catalyst", "red_flag", "noise"] },
            summary: { type: "string" },
          },
          required: ["index", "label", "summary"],
        },
      },
    );
    const parsed = JSON.parse(text || "[]") as { index: number; label: NewsLabel; summary: string }[];
    return raw.map((r, i) => {
      const p = parsed.find((x) => x.index === i);
      return { ...r, label: p?.label ?? keywordLabel(r.title, mandate.vetoKeywords), summary: p?.summary ?? r.snippet };
    });
  } catch (e) {
    console.error("labelNews fallback:", e);
    return fallback();
  }
}

export type Memo = { thesis: string; killSignals: string[]; aiGenerated: boolean };

function templateMemo(stock: Stock): Memo {
  const passed = stock.valueClock.signals.filter((s) => s.pass).map((s) => `${s.label.toLowerCase()} (${s.value})`);
  return {
    thesis: `${stock.name}'s fundamentals read ${stock.valueClock.phaseName.toLowerCase()} (${stock.valueClock.score} of 5 checks passing: ${passed.slice(0, 3).join("; ") || "see signals"}). The market still prices it as ${stock.priceClock.phaseName.toLowerCase()}, ${stock.priceClock.drawdownPct.toFixed(1)}% below its 52-week high. The risk is that the improvement stalls before the price recovers; the kill signals below cover that.`,
    killSignals: [
      "Operating margin falls for 2 consecutive quarters",
      "Free cash flow turns negative or debt rises year on year",
      `Price falls more than 15% below entry without new information`,
    ],
    aiGenerated: false,
  };
}

export async function writeMemo(stock: Stock, sizePct: number, memory?: string | null): Promise<Memo> {
  const ai = client();
  if (!ai) return templateMemo(stock);
  try {
    const signals = [...stock.valueClock.signals, ...stock.priceClock.signals]
      .map((s) => `- ${s.label}: ${s.value} (${s.pass === null ? "n/a" : s.pass ? "pass" : "fail"})`)
      .join("\n");
    const news = (stock.news || [])
      .slice(0, 5)
      .map((n) => `- [${n.label}] ${n.title} (${n.source})`)
      .join("\n");
    const text = await generateJson(
      ai,
      `You are a disciplined buy-side analyst writing a proposal memo for a portfolio manager who must sign it.
Stock: ${stock.name} (${stock.ticker}), sector ${stock.sector}.
Value clock (business reality): phase ${stock.valueClock.phase} ${stock.valueClock.phaseName}, score ${stock.valueClock.score}/5.
Price clock (market behaviour): phase ${stock.priceClock.phase} ${stock.priceClock.phaseName}, ${stock.priceClock.drawdownPct.toFixed(1)}% below 52-week high.
Signals:
${signals}
Recent news:
${news || "- none fetched"}
Proposed position: ${sizePct}% of portfolio (satellite).
Fund memory of past decisions (from Cognee): ${memory || "none relevant"}
If the memory shows a similar past mistake, say so in the thesis and make one kill signal guard against repeating it.

Write the way a senior analyst writes to their PM: plain, specific, no sales language.
"thesis" = 3 short sentences, under 75 words in total. Sentence 1: what is improving in the business, with 2 numbers. Sentence 2: what the price implies instead, with 1 number. Sentence 3: the main risk or what could make this wrong.
Format numbers the way a PM reads them: $0.9B, $128.29, 36.4%. Never write "percent", "dollars" or "billion dollars". Write distance from the high as "36.4% below its 52-week high", never "-36.4% below".
A negative return on equity or negative margin is a weakness, not an improvement: describe it as still negative. Describe the price only as strongly as the figures support, and say what the price implies, never what it does not imply. Do not mention cash conversion ratios.
Only quote metrics a PM recognises (free cash flow, operating margin, return on equity, debt, revenue growth, distance from 52-week high, 200-day average). Do not quote ratios that look implausible or obscure (for example a cash conversion ratio above 3, institutional ownership above 100%, or return on equity on negative equity). Do not invent figures.
Banned phrases: "attractive entry point", "capitalize", "dislocation", "mispriced by the market", "robust", "stellar", "compelling", "poised". If a value signal shows the business deteriorating, say so plainly.
"killSignals" = exactly 3 measurable conditions that would prove the thesis wrong, each under 15 words.`,
      {
        type: "object",
        properties: {
          thesis: { type: "string" },
          killSignals: { type: "array", items: { type: "string" }, minItems: 3, maxItems: 3 },
        },
        required: ["thesis", "killSignals"],
      },
    );
    const p = JSON.parse(text || "{}");
    if (!p.thesis || !Array.isArray(p.killSignals)) return templateMemo(stock);
    return { thesis: p.thesis, killSignals: p.killSignals.slice(0, 3), aiGenerated: true };
  } catch (e) {
    console.error("writeMemo fallback:", e);
    return templateMemo(stock);
  }
}
