"use client";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { BookOpenCheck, Briefcase, CornerDownLeft, FileSignature, Home, LayoutList, Play, ScrollText, Search } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useLive } from "@/lib/hooks/useLive";
import { runAgent } from "@/lib/run";
import ClockDial from "./ClockDial";
import StockSheet from "./StockSheet";
import { cn, errMessage } from "./ui";

export const OPEN_COMMANDS = "cw:commands";

type Item = { id: string; group: "Actions" | "Go to" | "Companies"; label: string; hint?: string; icon?: React.ReactNode; run: () => void };

const PAGES = [
  { href: "/", label: "Overview", icon: Home },
  { href: "/approvals", label: "Approvals", icon: FileSignature },
  { href: "/universe", label: "Universe", icon: LayoutList },
  { href: "/portfolio", label: "Portfolio", icon: Briefcase },
  { href: "/policy", label: "Investment Policy", icon: ScrollText },
  { href: "/audit", label: "Audit trail", icon: BookOpenCheck },
];

/** ⌘K / Ctrl+K: jump anywhere, open any company, or run the agent without leaving the keyboard. */
export default function CommandBar() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const [ticker, setTicker] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const { data: stocks } = useLive(api.stocks);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen((o) => !o); }
      else if (e.key === "Escape") setOpen(false);
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_COMMANDS, onOpen);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener(OPEN_COMMANDS, onOpen); };
  }, []);

  useEffect(() => { if (open) { setQ(""); setActive(0); setTimeout(() => input.current?.focus(), 0); } }, [open]);

  const items = useMemo<Item[]>(() => {
    const close = () => setOpen(false);
    const all: Item[] = [
      { id: "run", group: "Actions", label: "Run the agent", hint: "Scan, draft memos, apply limits", icon: <Play size={15} fill="currentColor" />,
        run: () => { close(); runAgent().catch((e) => toast.error(errMessage(e))); } },
      ...PAGES.map((p) => ({ id: p.href, group: "Go to" as const, label: p.label, icon: <p.icon size={15} />, run: () => { close(); router.push(p.href); } })),
      ...(stocks ?? []).map((s) => ({
        id: s.ticker, group: "Companies" as const, label: `${s.ticker}  ${s.name}`,
        hint: s.gap === "value_ahead" ? "Business ahead of price" : `${s.valueClock.phaseName} / ${s.priceClock.phaseName}`,
        icon: <ClockDial value={s.valueClock.phase} price={s.priceClock.phase} size="xs" animate={false} />,
        run: () => { close(); setTicker(s.ticker); },
      })),
    ];
    const t = q.trim().toLowerCase();
    return t ? all.filter((i) => i.label.toLowerCase().includes(t) || i.hint?.toLowerCase().includes(t)).slice(0, 12) : all.slice(0, 10);
  }, [q, stocks, router]);

  const pick = (i: number) => items[i]?.run();

  return (
    <>
      {open && (
        <div className="fixed inset-0 z-[70] flex items-start justify-center px-4 pt-[14vh]">
          <div aria-hidden className="fade-in absolute inset-0 bg-ink/30 backdrop-blur-[2px]" onClick={() => setOpen(false)} />
          <div role="dialog" aria-modal="true" aria-label="Command bar" className="rise relative w-full max-w-[600px] overflow-hidden rounded-2xl border border-line bg-card shadow-[0_40px_100px_-20px_rgba(13,22,37,.45)]">
            <div className="flex items-center gap-3 border-b border-line px-5">
              <Search size={17} aria-hidden className="text-muted" />
              <input ref={input} value={q} onChange={(e) => { setQ(e.target.value); setActive(0); }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, items.length - 1)); }
                  if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
                  if (e.key === "Enter") { e.preventDefault(); pick(active); }
                }}
                role="combobox" aria-expanded aria-controls="cw-commands" aria-activedescendant={items[active] ? `cmd-${items[active].id}` : undefined}
                placeholder="Search companies, pages, or run the agent" className="h-14 flex-1 bg-transparent text-lead outline-none placeholder:text-muted/70 focus-visible:outline-none" />
              <kbd className="rounded border border-line px-1.5 text-micro text-muted">esc</kbd>
            </div>
            <ul id="cw-commands" role="listbox" className="max-h-[52vh] overflow-y-auto p-2">
              {items.length === 0 && <li className="px-3 py-6 text-center text-sm text-muted">No matches for &ldquo;{q}&rdquo;.</li>}
              {items.map((it, i) => (
                <li key={it.id} id={`cmd-${it.id}`} role="option" aria-selected={i === active}>
                  {(i === 0 || items[i - 1].group !== it.group) && <div className="px-3 pb-1 pt-2.5 text-caption font-medium text-muted">{it.group}</div>}
                  <button type="button" onMouseEnter={() => setActive(i)} onClick={() => pick(i)}
                    className={cn("flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-body", i === active ? "bg-accent-soft text-ink" : "text-ink/85")}>
                    <span className={cn("grid h-7 w-7 shrink-0 place-items-center rounded-md", it.group === "Actions" ? "bg-accent text-white" : "bg-paper text-ink/70")}>{it.icon}</span>
                    <span className="num flex-1 truncate whitespace-pre">{it.label}</span>
                    {it.hint && <span className="truncate text-label text-muted">{it.hint}</span>}
                    {i === active && <CornerDownLeft size={14} aria-hidden className="text-muted" />}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
      <StockSheet ticker={ticker} onClose={() => setTicker(null)} />
    </>
  );
}
