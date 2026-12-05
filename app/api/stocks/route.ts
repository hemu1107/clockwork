import { handle } from "@/lib/http";
import { getStocks } from "@/lib/store";

export const dynamic = "force-dynamic";
export const GET = () => handle(getStocks);
