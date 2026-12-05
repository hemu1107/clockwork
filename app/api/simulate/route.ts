import { NextRequest } from "next/server";
import { fail, handle } from "@/lib/http";
import { addNews, getPortfolio, getStock, putPortfolio, resetSimulation } from "@/lib/store";

export const dynamic = "force-dynamic";

// Simulation only: lets the demo trigger every authority level on demand. Clearly labelled in the UI.
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const type = body?.type;
  return handle(async () => {
    if (type === "reset") {
      await resetSimulation();
      return { ok: true };
    }
    const ticker = String(body.ticker || "").toUpperCase();
    if (type === "shock") {
      const pct = Number(body.pct);
      if (!(pct > 0 && pct < 100)) throw new Error("pct must be between 0 and 100");
      const p = await getPortfolio();
      const h = p.holdings.find((x) => x.ticker === ticker);
      if (!h) throw new Error(`${ticker} is not in the portfolio`);
      h.price = +(h.peakPrice * (1 - pct / 100)).toFixed(2);
      await putPortfolio(p);
      return { ok: true, holding: h };
    }
    if (type === "headline") {
      const s = await getStock(ticker);
      if (!s) throw new Error(`Unknown ticker ${ticker}`);
      const text = String(body.text || "").trim();
      if (!text) throw new Error("Headline text is required");
      await addNews(ticker, {
        title: text, url: "#simulated", source: "Simulation", date: new Date().toISOString(),
        label: "red_flag", summary: "Injected by the simulation panel.", simulated: true,
      });
      return { ok: true };
    }
    throw new Error("Unknown simulation type");
  }).catch(() => fail("Simulation failed"));
}
