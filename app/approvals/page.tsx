"use client";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { useLive } from "@/lib/hooks/useLive";
import Memo from "@/components/approvals/Memo";
import ProposalList from "@/components/approvals/ProposalList";
import { Empty, ErrorState, Spinner, Tabs } from "@/components/ui";

type Tab = "pending" | "decided";

export default function Page() {
  // useSearchParams needs a Suspense boundary for static rendering.
  return <Suspense fallback={<Spinner />}><Approvals /></Suspense>;
}

function Approvals() {
  const proposals = useLive(api.proposals);
  const { data: mandate } = useLive(api.mandate);
  const { data: portfolio } = useLive(api.portfolio);
  const { data: stocks } = useLive(api.stocks);
  const params = useSearchParams();
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("pending");

  const all = proposals.data ?? [];
  const pending = all.filter((p) => p.status === "pending");
  const decided = all.filter((p) => p.status !== "pending");
  const list = tab === "pending" ? pending : decided;
  const selectedId = params.get("id");
  const selected = list.find((p) => p.id === selectedId) ?? list[0] ?? null;

  // Drop a stale ?id= (e.g. a proposal withdrawn by the agent) so the URL matches what is shown.
  useEffect(() => {
    if (selectedId && proposals.data && !proposals.data.some((p) => p.id === selectedId)) router.replace("/approvals");
  }, [selectedId, proposals.data, router]);

  const changeTab = (t: Tab) => { setTab(t); router.replace("/approvals"); };

  return (
    <div className="elev mx-auto flex h-[calc(100vh-8rem)] max-w-[1320px] overflow-hidden rounded-2xl border border-line bg-card">
      <nav aria-label="Proposals" className="flex w-[340px] shrink-0 flex-col border-r border-line bg-surface">
        <Tabs className="px-5" value={tab} onChange={changeTab} tabs={[
          { k: "pending", label: "Needs signature", n: pending.length },
          { k: "decided", label: "Decided", n: decided.length },
        ]} />
        {proposals.data && (
          <ProposalList items={list} selectedId={selected?.id} onSelect={(id) => router.replace(`/approvals?id=${id}`)}
            emptyText={tab === "pending" ? "Nothing needs your signature." : "No decisions yet."} />
        )}
      </nav>

      <div className="flex-1 overflow-y-auto">
        {proposals.error && !proposals.data ? (
          <div className="p-10"><ErrorState message={proposals.error} onRetry={proposals.reload} /></div>
        ) : !proposals.data ? (
          <Spinner className="h-full" />
        ) : !selected ? (
          <div className="p-10"><Empty title="Nothing selected" sub="New proposals appear here after each agent run." /></div>
        ) : (
          <Memo key={selected.id} p={selected} mandate={mandate} portfolio={portfolio} stock={stocks?.find((s) => s.ticker === selected.ticker)} />
        )}
      </div>
    </div>
  );
}
