"use client";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Activity, Loader2, Play } from "lucide-react";
import { toast } from "sonner";
import { api, emitRefresh } from "@/lib/api";
import { ago, useLive } from "@/lib/hooks/useLive";
import { Button } from "./ui";
import StressTest from "./StressTest";

const TITLES: Record<string, string> = {
  "/": "Overview",
  "/approvals": "Approvals",
  "/universe": "Universe",
  "/portfolio": "Portfolio",
  "/policy": "Investment Policy",
  "/audit": "Audit trail",
};

export async function runAgent() {
  const r = await api.scan();
  const parts = [
    r.acted.length && `${r.acted.length} acted`,
    r.proposed.length && `${r.proposed.length} awaiting signature`,
    r.blocked.length && `${r.blocked.length} blocked`,
  ].filter(Boolean);
  toast.success(parts.length ? `Agent run complete · ${parts.join(" · ")}` : "Agent run complete · nothing new");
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
    <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b border-line bg-paper/90 px-8 backdrop-blur">
      <h1 className="whitespace-nowrap text-[15px] font-semibold">{title}</h1>
      <span className="hidden whitespace-nowrap rounded border border-line bg-card px-1.5 py-0.5 text-[10.5px] font-medium uppercase tracking-wider text-muted sm:inline">Paper portfolio</span>

      <div className="ml-auto flex items-center gap-2">
        <span className="mr-2 hidden items-center gap-1.5 whitespace-nowrap text-[12.5px] text-muted xl:flex">
          <Activity size={13} /> Last agent run <span className="num text-ink/80">{ago(last)}</span>
        </span>
        <Button variant="outline" size="sm" onClick={() => setStress(true)}>Stress test</Button>
        <Button size="sm" onClick={run} disabled={running}>
          {running ? <Loader2 size={14} className="animate-spin" /> : <Play size={13} />} Run agent
        </Button>
        {owner && (
          <div className="ml-2 flex items-center gap-2 border-l border-line pl-4">
            <span className="grid h-7 w-7 place-items-center rounded-full bg-ink text-[11px] font-semibold text-white">{initials}</span>
            <div className="hidden whitespace-nowrap leading-tight xl:block">
              <div className="text-[12.5px] font-medium">{owner}</div>
              <div className="text-[11px] text-muted">Portfolio Manager</div>
            </div>
          </div>
        )}
      </div>
      <StressTest open={stress} onClose={() => setStress(false)} />
    </header>
  );
}
