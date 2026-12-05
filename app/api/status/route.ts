import { handle } from "@/lib/http";
import { usingMongo } from "@/lib/store";
import { geminiEnabled } from "@/lib/gemini";

export const dynamic = "force-dynamic";
export const GET = () =>
  handle(async () => ({
    mongo: usingMongo(),
    youcom: Boolean(process.env.YOU_API_KEY || process.env.YDC_API_KEY),
    gemini: geminiEnabled(),
    owner: process.env.OWNER_NAME || "Portfolio Manager",
  }));
