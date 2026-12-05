import { NextRequest } from "next/server";
import { fail, handle } from "@/lib/http";
import { getProposal } from "@/lib/store";
import { reject } from "@/lib/router";

export const dynamic = "force-dynamic";
export async function POST(req: NextRequest) {
  const { id, signer, reason } = await req.json().catch(() => ({}));
  if (!id || !signer?.trim()) return fail("A proposal id and a typed signature are required", 400);
  return handle(async () => {
    const p = await getProposal(id);
    if (!p) throw new Error("Proposal not found");
    if (p.status !== "pending") throw new Error(`Proposal already ${p.status}`);
    return reject(p, signer.trim(), reason || "");
  });
}
