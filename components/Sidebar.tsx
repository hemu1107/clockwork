"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpenCheck, Briefcase, FileSignature, Home, LayoutList, PlayCircle, ScrollText } from "lucide-react";
import { api, type Status } from "@/lib/api";
import { useLive } from "@/lib/hooks/useLive";
import { cn } from "./ui";

const NAV = [
  { group: "Workspace", items: [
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

export function Logo({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 26 26" aria-hidden>
      <circle cx="13" cy="13" r="12" fill="#fff" stroke="#111827" strokeWidth="1.5" />
      <path d="M13 13 L25 13 A12 12 0 0 1 13 25 Z" fill="#EEF2FF" />
      <line x1="13" y1="13" x2="19.5" y2="19.5" stroke="#1E3A8A" strokeWidth="2.2" strokeLinecap="round" />
      <line x1="13" y1="13" x2="13" y2="6.5" stroke="#9CA3AF" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export default function Sidebar() {
  const path = usePathname();
  const { data: proposals } = useLive(api.proposals);
  const { data: status } = useLive(api.status);
  const pending = proposals?.filter((p) => p.status === "pending").length ?? 0;

  return (
    <aside className="sticky top-0 flex h-screen w-60 shrink-0 flex-col border-r border-line bg-card">
      <Link href="/" className="flex h-14 items-center gap-2.5 border-b border-line px-5">
        <Logo />
        <span className="text-[15px] font-semibold tracking-tight">Clockwork</span>
      </Link>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
        {NAV.map((g) => (
          <div key={g.group}>
            <div className="px-2.5 pb-1.5 text-[11px] font-medium uppercase tracking-wider text-muted/80">{g.group}</div>
            <div className="space-y-0.5">
              {g.items.map(({ href, label, icon: Icon, badge }) => {
                const active = href === "/" ? path === "/" : path.startsWith(href);
                return (
                  <Link key={href} href={href}
                    className={cn("flex items-center gap-2.5 rounded-md px-2.5 py-[7px] text-[13.5px] transition",
                      active ? "bg-accent-soft font-medium text-accent" : "text-ink/75 hover:bg-black/[0.04] hover:text-ink")}>
                    <Icon size={15} strokeWidth={active ? 2.2 : 1.8} />
                    <span className="flex-1">{label}</span>
                    {badge && pending > 0 && (
                      <span className="num min-w-5 rounded-full bg-need px-1.5 text-center text-[11px] font-medium leading-5 text-white">{pending}</span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <Link href="/story" className="mx-3 mb-3 flex items-center gap-2 rounded-md px-2.5 py-[7px] text-[13px] text-muted hover:bg-black/[0.04] hover:text-ink">
        <PlayCircle size={15} strokeWidth={1.8} /> The story
      </Link>
      {status && <Systems status={status} />}
    </aside>
  );
}

function Systems({ status }: { status: Status }) {
  const rows: [string, boolean][] = [
    ["Data · MongoDB", status.mongo],
    ["News · You.com", status.youcom],
    ["Analyst · Gemini", status.gemini],
    ["Memory · Cognee", status.cognee],
  ];
  const core = rows.slice(0, 3).every(([, v]) => v);
  return (
    <details className="border-t border-line px-5 py-3.5 text-[12px] text-muted">
      <summary className="flex cursor-pointer list-none items-center gap-2">
        <span className={cn("h-1.5 w-1.5 rounded-full", core ? "bg-act" : "bg-need")} />
        {core ? "Systems connected" : "Some systems offline"}
      </summary>
      <div className="mt-2.5 space-y-1.5">
        {rows.map(([label, on]) => (
          <div key={label} className="flex items-center justify-between">
            <span>{label}</span>
            <span className={cn("text-[11px]", on ? "text-act" : "text-muted/70")}>{on ? "Connected" : "Off"}</span>
          </div>
        ))}
        {!status.mongo && <p className="pt-1 text-[11px] leading-snug">Running on sample data.</p>}
      </div>
    </details>
  );
}
