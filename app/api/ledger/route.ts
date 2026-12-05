import { handle } from "@/lib/http";
import { listLedger } from "@/lib/store";

export const dynamic = "force-dynamic";
export const GET = () => handle(listLedger);
