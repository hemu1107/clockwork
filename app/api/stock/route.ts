import { NextRequest } from "next/server";
import { fail, handle } from "@/lib/http";
import { getStock } from "@/lib/store";

export const dynamic = "force-dynamic";
export async function GET(req: NextRequest) {
  const t = req.nextUrl.searchParams.get("t")?.toUpperCase();
  if (!t) return fail("Missing ?t=TICKER", 400);
  return handle(async () => {
    const s = await getStock(t);
    if (!s) throw new Error(`Unknown ticker ${t}`);
    return s;
  });
}
