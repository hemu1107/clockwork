"use client";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Activity, Loader2, Play, Search } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { ago, useLive } from "@/lib/hooks/useLive";
import { Button, errMessage } from "./ui";
import StressTest from "./StressTest";
import { OPEN_COMMANDS } from "./CommandBar";
import { FUND_NAV_USD, usd } from "@/lib/fund";
import { runAgent } from "@/lib/run";

const TITLES: Record<string, string> = {
  "/": "Overview",
  "/approvals": "Approvals",
  "/universe": "Universe",
  "/portfolio": "Portfolio",
  "/policy": "Investment Policy",
  "/audit": "Audit trail",
};


export default function Topbar() {
  const path = usePathname();
  const title = TITLES[Object.keys(TITLES).filter((k) => (k === "/" ? path === "/" : path.startsWith(k))).pop() ?? "/"];
  const { data: ledger } = useLive(api.ledger);
  const { data: mandate } = useLive(api.mandate);
  const [running, setRunning] = useState(false);
  const [stress, setStress] = useState(false);
  const last = ledger?.[0]?.ts;
  const owner = mandate?.owner ?? "";
  const initials = owner.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();

  const run = async () => {
    setRunning(true);
    try {
      await runAgent();
    } catch (e) {
      toast.error(errMessage(e));
    } finally {
      setRunning(false);
    }
  };

  return (
    <>
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-card/85 px-6 backdrop-blur-md lg:px-10">
      <span className="hidden text-body-sm text-muted md:inline">{owner ? `${owner.split(" ")[0]}'s fund` : "Fund"}</span>
      <span aria-hidden className="hidden text-body-sm text-line md:inline">/</span>
      <h1 className="whitespace-nowrap text-ui font-semibold">{title}</h1>
      <span className="ml-1 hidden items-center gap-1.5 whitespace-nowrap rounded-full border border-line bg-paper px-2.5 py-0.5 text-caption text-muted sm:inline-flex">
        <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-brass" /> Paper fund, {usd(FUND_NAV_USD)}
      </span>

      <button type="button" onClick={() => window.dispatchEvent(new Event(OPEN_COMMANDS))}
        className="ml-auto hidden h-9 w-[260px] items-center gap-2 rounded-lg border border-line bg-paper px-3 text-small text-muted transition hover:border-line-strong lg:flex">
        <Search size={14} aria-hidden /> Search or run a command
        <kbd className="ml-auto rounded border border-line bg-card px-1.5 text-micro">⌘K</kbd>
      </button>
      <div className="flex items-center gap-2.5 max-lg:ml-auto">
        <span className="mr-1 hidden items-center gap-1.5 whitespace-nowrap text-meta text-muted 2xl:flex">
          <Activity size={13} aria-hidden /> Last run <span className="num text-ink/80">{ago(last)}</span>
        </span>
        <Button variant="outline" size="sm" className="h-9" onClick={() => setStress(true)}>Stress test</Button>
        <Button size="sm" className="h-9 px-4" onClick={run} disabled={running}>
          {running ? <Loader2 size={14} aria-hidden className="animate-spin" /> : <Play size={13} aria-hidden fill="currentColor" />} Run agent
        </Button>
        {owner && (
          <div className="ml-2 flex items-center gap-2.5 border-l border-line pl-4">
            <span aria-hidden className="grid h-8 w-8 place-items-center rounded-full bg-vault text-caption font-semibold text-white ring-2 ring-brass/40 ring-offset-2 ring-offset-card">{initials}</span>
            <div className="hidden whitespace-nowrap leading-tight xl:block">
              <div className="text-small font-medium">{owner}</div>
              <div className="text-caption text-muted">Portfolio manager</div>
            </div>
          </div>
        )}
      </div>
    </header>
    {/* Rendered outside the header: its backdrop-filter would otherwise trap the fixed panel inside the bar. */}
    {stress && <StressTest onClose={() => setStress(false)} />}
    </>
  );
}
