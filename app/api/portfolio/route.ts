import { handle } from "@/lib/http";
import { getPortfolio } from "@/lib/store";
import { drawdownPct, sectorExposure } from "@/lib/router";

export const dynamic = "force-dynamic";
export const GET = () =>
  handle(async () => {
    const p = await getPortfolio();
    return {
      ...p,
      holdings: p.holdings.map((h) => ({ ...h, drawdownPct: +drawdownPct(h).toFixed(2) })),
      sectorExposure: sectorExposure(p),
    };
  });
