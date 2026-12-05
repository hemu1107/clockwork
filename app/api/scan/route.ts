import { handle } from "@/lib/http";
import { scan } from "@/lib/router";

export const dynamic = "force-dynamic";
export const maxDuration = 60;
export const POST = () => handle(scan);
