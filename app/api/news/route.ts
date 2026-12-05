import { NextRequest } from "next/server";
import { fail, handle } from "@/lib/http";
import { getMandate, getStock, setNews } from "@/lib/store";
import { fetchNews } from "@/lib/youcom";
import { labelNews } from "@/lib/gemini";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  const t = req.nextUrl.searchParams.get("t")?.toUpperCase();
  if (!t) return fail("Missing ?t=TICKER", 400);
  return handle(async () => {
    const [stock, mandate] = await Promise.all([getStock(t), getMandate()]);
    if (!stock) throw new Error(`Unknown ticker ${t}`);
    const raw = await fetchNews(stock.ticker, stock.name);
    const labelled = await labelNews(stock, raw, mandate);
    const simulated = (stock.news || []).filter((n) => n.simulated);
    const news = [...simulated, ...labelled];
    await setNews(t, news);
    return { ...stock, news };
  });
}
