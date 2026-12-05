import { handle } from "@/lib/http";
import { usingMongo } from "@/lib/store";
import { geminiEnabled } from "@/lib/gemini";
import { cogneeEnabled } from "@/lib/cognee";

export const dynamic = "force-dynamic";
export const GET = () =>
  handle(async () => ({
    mongo: usingMongo(),
    youcom: Boolean(process.env.YOU_API_KEY || process.env.YDC_API_KEY),
    gemini: geminiEnabled(),
    cognee: cogneeEnabled(),
    owner: process.env.OWNER_NAME || "Portfolio Manager",
  }));
