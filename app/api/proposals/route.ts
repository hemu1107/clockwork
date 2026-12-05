import { handle } from "@/lib/http";
import { listProposals } from "@/lib/store";

export const dynamic = "force-dynamic";
export const GET = () => handle(listProposals);
