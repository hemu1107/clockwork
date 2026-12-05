"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpenCheck, Briefcase, FileSignature, Home, LayoutList, PlayCircle, ScrollText } from "lucide-react";
import { api, type Status } from "@/lib/api";
import { ago, useLive } from "@/lib/hooks/useLive";
import { cn } from "./ui";

const NAV = [
  { group: "Desk", items: [
    { href: "/", label: "Overview", icon: Home },
    { href: "/approvals", label: "Approvals", icon: FileSignature, badge: true },
  ] },
  { group: "Research", items: [
    { href: "/universe", label: "Universe", icon: LayoutList },
  ] },
  { group: "Fund", items: [
    { href: "/portfolio", label: "Portfolio", icon: Briefcase },
    { href: "/policy", label: "Investment Policy", icon: ScrollText },
    { href: "/audit", label: "Audit trail", icon: BookOpenCheck },
  ] },
];

export function Logo({ size = 24, dark = false }: { size?: number; dark?: boolean }) {
  const v = (name: string) => `var(--color-${name})`;
  return (
    <svg width={size} height={size} viewBox="0 0 26 26" aria-hidden>
      <circle cx="13" cy="13" r="11.5" fill={dark ? v("vault-2") : "#fff"} stroke={dark ? v("brass") : v("ink")} strokeWidth="1.5" />
      <path d="M13 13 L24.5 13 A11.5 11.5 0 0 1 13 24.5 Z" fill={dark ? v("accent") : v("accent-soft")} fillOpacity={dark ? 0.33 : 1} />
      <line x1="13" y1="13" x2="13" y2="6" stroke={v("slate")} strokeWidth="2" strokeLinecap="round" />
      <line x1="13" y1="13" x2="19.6" y2="19.6" stroke={dark ? v("signal") : v("accent")} strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="13" cy="13" r="1.6" fill={dark ? v("brass") : v("ink")} />
    </svg>
  );
}

export default function Sidebar() {
  const path = usePathname();
  const { data: proposals } = useLive(api.proposals);
  const { data: status } = useLive(api.status);
  const { data: ledger } = useLive(api.ledger);
  const pending = proposals?.filter((p) => p.status === "pending").length ?? 0;

  return (
    <aside className="sticky top-0 flex h-screen w-[240px] shrink-0 flex-col border-r border-line bg-card">
      <Link href="/" aria-label="Clockwork overview" className="flex h-16 items-center gap-3 px-5">
        <Logo size={26} />
        <div className="leading-tight">
          <div className="text-lead font-semibold tracking-tight">Clockwork</div>
          <div className="text-caption text-muted">Fund desk</div>
        </div>
      </Link>

      <nav aria-label="Main" className="flex-1 space-y-7 overflow-y-auto px-3 pt-4">
        {NAV.map((g) => (
          <div key={g.group}>
            <div className="px-3 pb-1.5 text-label text-muted">{g.group}</div>
            <div className="space-y-0.5">
              {g.items.map(({ href, label, icon: Icon, badge }) => {
                const active = href === "/" ? path === "/" : path.startsWith(href);
                return (
                  <Link key={href} href={href} aria-current={active ? "page" : undefined}
                    className={cn("group relative flex items-center gap-3 rounded-lg px-3 py-2 text-body-sm transition-colors",
                      active ? "bg-paper font-medium text-ink" : "text-ink/70 hover:bg-paper hover:text-ink")}>
                                        <Icon size={16} aria-hidden strokeWidth={active ? 2 : 1.7} className={cn(active && "text-accent")} />
                    <span className="flex-1">{label}</span>
                    {badge && pending > 0 && (
                      <span className="num min-w-5 rounded-full bg-need px-1.5 text-center text-micro font-semibold leading-5 text-white" aria-label={`${pending} waiting`}>{pending}</span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="space-y-3 p-3">
        <Link href="/story" className="flex items-center gap-3 rounded-lg px-3 py-2 text-small text-muted transition-colors hover:bg-paper hover:text-ink">
          <PlayCircle size={16} aria-hidden strokeWidth={1.7} /> The story
        </Link>
        <OnDuty status={status} last={ledger?.[0]?.ts} />
      </div>
    </aside>
  );
}

function OnDuty({ status, last }: { status?: Status | null; last?: string }) {
  const rows: [string, boolean][] = status ? [
    ["MongoDB Atlas", status.mongo],
    ["You.com news", status.youcom],
    ["Gemini analyst", status.gemini],
    ["Cognee memory", status.cognee],
  ] : [];
  const core = status ? [status.mongo, status.youcom, status.gemini].every(Boolean) : false;
  return (
    <details className="group rounded-xl border border-line bg-paper px-3.5 py-3">
      <summary className="flex cursor-pointer list-none items-center gap-2.5">
        <span aria-hidden className={cn("breathe h-2 w-2 shrink-0 rounded-full", core ? "bg-act" : "bg-need")} />
        <div className="min-w-0 flex-1 leading-tight">
          <div className="text-meta font-medium text-ink">{core ? "Agent on duty" : "Running on sample data"}</div>
          <div className="text-caption text-muted">Last run {ago(last)}</div>
        </div>
      </summary>
      <div className="mt-3 space-y-1.5 border-t border-line pt-3 text-caption">
        {rows.map(([label, on]) => (
          <div key={label} className="flex items-center justify-between">
            <span className="text-muted">{label}</span>
            <span className={on ? "text-act" : "text-muted/60"}>{on ? "Connected" : "Off"}</span>
          </div>
        ))}
      </div>
    </details>
  );
}
