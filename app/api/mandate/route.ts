import { NextRequest } from "next/server";
import { fail, handle } from "@/lib/http";
import { getMandate, putMandate } from "@/lib/store";

export const dynamic = "force-dynamic";
export const GET = () => handle(getMandate);

export async function PUT(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body?.signer?.trim()) return fail("Changing the mandate requires a typed signature", 400);
  return handle(async () => {
    const cur = await getMandate();
    const num = (v: unknown, d: number) => (typeof v === "number" && v > 0 && v <= 100 ? v : d);
    const next = {
      ...cur,
      maxPositionPct: num(body.maxPositionPct, cur.maxPositionPct),
      maxSectorPct: num(body.maxSectorPct, cur.maxSectorPct),
      reviewDrawdownPct: num(body.reviewDrawdownPct, cur.reviewDrawdownPct),
      autoExitDrawdownPct: num(body.autoExitDrawdownPct, cur.autoExitDrawdownPct),
      vetoKeywords: Array.isArray(body.vetoKeywords) ? body.vetoKeywords.map(String).filter(Boolean) : cur.vetoKeywords,
      preApprovedAutoActions: Array.isArray(body.preApprovedAutoActions) ? body.preApprovedAutoActions.map(String) : cur.preApprovedAutoActions,
      approvedBy: body.signer.trim(),
      approvedAt: new Date().toISOString(),
    };
    await putMandate(next);
    return next;
  });
}
