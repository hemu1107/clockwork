"use client";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Activity, Loader2, Play } from "lucide-react";
import { toast } from "sonner";
import { api, emitRefresh } from "@/lib/api";
import { ago, useLive } from "@/lib/hooks/useLive";
import { Button } from "./ui";
import StressTest from "./StressTest";
import { RUN_EVENT, type RunDetail } from "./RunTheater";

const TITLES: Record<string, string> = {
  "/": "Overview",
  "/approvals": "Approvals",
  "/universe": "Universe",
  "/portfolio": "Portfolio",
  "/policy": "Investment Policy",
  "/audit": "Audit trail",
};

export async function runAgent(context?: string) {
  const promise = api.scan();
  window.dispatchEvent(new CustomEvent<RunDetail>(RUN_EVENT, { detail: { promise, context } }));
  await promise;
  emitRefresh();
}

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
      toast.error((e as Error).message);
    } finally {
      setRunning(false);
    }
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-card/85 px-6 backdrop-blur-md lg:px-10">
      <span className="hidden text-[13.5px] text-muted md:inline">{owner ? `${owner.split(" ")[0]}'s fund` : "Fund"}</span>
      <span className="hidden text-[13.5px] text-line md:inline">/</span>
      <h1 className="whitespace-nowrap text-[14.5px] font-semibold">{title}</h1>
      <span className="ml-1 hidden items-center gap-1.5 whitespace-nowrap rounded-full border border-line bg-paper px-2.5 py-0.5 text-[11.5px] text-muted sm:inline-flex">
        <span className="h-1.5 w-1.5 rounded-full bg-brass" /> Paper trading
      </span>

      <div className="ml-auto flex items-center gap-2.5">
        <span className="mr-1 hidden items-center gap-1.5 whitespace-nowrap text-[12.5px] text-muted 2xl:flex">
          <Activity size={13} /> Last run <span className="num text-ink/80">{ago(last)}</span>
        </span>
        <Button variant="outline" size="sm" className="h-9" onClick={() => setStress(true)}>Stress test</Button>
        <Button size="sm" className="h-9 px-4" onClick={run} disabled={running}>
          {running ? <Loader2 size={14} className="animate-spin" /> : <Play size={13} fill="currentColor" />} Run agent
        </Button>
        {owner && (
          <div className="ml-2 flex items-center gap-2.5 border-l border-line pl-4">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-vault text-[11.5px] font-semibold text-white ring-2 ring-brass/40 ring-offset-2 ring-offset-card">{initials}</span>
            <div className="hidden whitespace-nowrap leading-tight xl:block">
              <div className="text-[13px] font-medium">{owner}</div>
              <div className="text-[11.5px] text-muted">Portfolio manager</div>
            </div>
          </div>
        )}
      </div>
      <StressTest open={stress} onClose={() => setStress(false)} />
    </header>
  );
}
