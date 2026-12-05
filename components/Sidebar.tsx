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

/** Brand mark: a dial with the business hand ahead of the market hand. */
export function Logo({ size = 24, dark = false }: { size?: number; dark?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 26 26" aria-hidden>
      <circle cx="13" cy="13" r="11.5" fill={dark ? "#16223a" : "#fff"} stroke={dark ? "#b8975a" : "#0d1625"} strokeWidth="1.5" />
      <path d="M13 13 L24.5 13 A11.5 11.5 0 0 1 13 24.5 Z" fill={dark ? "#2f4fe055" : "#edf0fd"} />
      <line x1="13" y1="13" x2="13" y2="6" stroke={dark ? "#8b95a7" : "#8b95a7"} strokeWidth="2" strokeLinecap="round" />
      <line x1="13" y1="13" x2="19.6" y2="19.6" stroke={dark ? "#7f97ff" : "#2f4fe0"} strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="13" cy="13" r="1.6" fill={dark ? "#b8975a" : "#0d1625"} />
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
    <aside className="grain sticky top-0 flex h-screen w-[248px] shrink-0 flex-col bg-vault text-white">
      <Link href="/" className="flex h-16 items-center gap-3 px-5">
        <Logo size={26} dark />
        <div className="leading-tight">
          <div className="text-[15px] font-semibold tracking-tight">Clockwork</div>
          <div className="text-[11.5px] text-white/45">Fund desk</div>
        </div>
      </Link>

      <nav className="flex-1 space-y-7 overflow-y-auto px-3 pt-4">
        {NAV.map((g) => (
          <div key={g.group}>
            <div className="px-3 pb-2 text-[12px] text-white/35">{g.group}</div>
            <div className="space-y-0.5">
              {g.items.map(({ href, label, icon: Icon, badge }) => {
                const active = href === "/" ? path === "/" : path.startsWith(href);
                return (
                  <Link key={href} href={href}
                    className={cn("group relative flex items-center gap-3 rounded-lg px-3 py-2 text-[13.5px] transition-colors",
                      active ? "bg-white/[0.08] text-white" : "text-white/60 hover:bg-white/[0.04] hover:text-white")}>
                    {active && <span className="absolute -left-3 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-[#7f97ff]" />}
                    <Icon size={16} strokeWidth={active ? 2 : 1.7} className={active ? "text-[#9fb0ff]" : ""} />
                    <span className="flex-1">{label}</span>
                    {badge && pending > 0 && (
                      <span className="num min-w-5 rounded-full bg-need px-1.5 text-center text-[11px] font-semibold leading-5 text-white">{pending}</span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="space-y-3 p-3">
        <Link href="/story" className="flex items-center gap-3 rounded-lg px-3 py-2 text-[13px] text-white/55 transition-colors hover:bg-white/[0.04] hover:text-white">
          <PlayCircle size={16} strokeWidth={1.7} /> The story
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
    <details className="group rounded-xl border border-vault-line bg-vault-2/70 px-3.5 py-3">
      <summary className="flex cursor-pointer list-none items-center gap-2.5">
        <span className="relative grid h-2 w-2 place-items-center">
          <span className={cn("breathe absolute h-2 w-2 rounded-full", core ? "bg-[#34d399]" : "bg-[#f5b04c]")} />
        </span>
        <div className="min-w-0 flex-1 leading-tight">
          <div className="text-[12.5px] font-medium text-white/90">{core ? "Agent on duty" : "Running on sample data"}</div>
          <div className="text-[11.5px] text-white/45">Last run {ago(last)}</div>
        </div>
      </summary>
      <div className="mt-3 space-y-1.5 border-t border-vault-line pt-3 text-[11.5px]">
        {rows.map(([label, on]) => (
          <div key={label} className="flex items-center justify-between">
            <span className="text-white/55">{label}</span>
            <span className={on ? "text-[#6ee7b7]" : "text-white/30"}>{on ? "Connected" : "Off"}</span>
          </div>
        ))}
      </div>
    </details>
  );
}
