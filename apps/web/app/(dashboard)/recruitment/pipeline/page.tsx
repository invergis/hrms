"use client";

import { buildPayload, CANDIDATE_PAYLOAD } from "@/lib/build-payload";

import { useState } from "react";
import Link from "next/link";
import {
  usePipeline, useCandidates, useCreateCandidate, useUpdateCandidate,
  useMoveStage, useHireCandidate, useDeleteCandidate,
  type Candidate, type CandidateStage,
} from "@/hooks/use-recruitment";
import { useRequirementList } from "@/hooks/use-requirements";
import { CandidateDialog, MoveStageDialog, HireDialog } from "@/components/recruitment-dialogs";
import { RecruitmentTabs } from "@/components/recruitment-tabs";
import { PageHeader, Panel, Avatar, EmptyRow, ConfirmDialog } from "@/components/ui";

const money = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n || 0);

// Left-edge accent per pipeline stage, so a column reads at a glance.
const stageStyle: Record<string, string> = {
  APPLIED: "border-l-[#c9d5e6]",
  SCREENING: "border-l-blue-bright",
  INTERVIEW: "border-l-[#a78bfa]",
  OFFER: "border-l-expense",
  HIRED: "border-l-good",
  REJECTED: "border-l-bad",
};

export default function PipelinePage() {
  return (
    <div>
      <PageHeader title="Pipeline" subtitle="Move candidates through your hiring stages." />
      <RecruitmentTabs />
      <PipelineView />
    </div>
  );
}

function PipelineView() {
  const [jobFilter, setJobFilter] = useState("");
  const [moveTarget, setMoveTarget] = useState<{ candidate: Candidate; toStage: CandidateStage } | null>(null);
  const [hireTarget, setHireTarget] = useState<Candidate | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  const { data: pipeline, isLoading } = usePipeline(jobFilter || undefined);
  const { data: requirements } = useRequirementList({ pageSize: 200 });
  const moveStage = useMoveStage();
  const hire = useHireCandidate();
  const createCandidate = useCreateCandidate();

  const nextStage: Record<string, CandidateStage | null> = {
    APPLIED: "SCREENING", SCREENING: "INTERVIEW", INTERVIEW: "OFFER", OFFER: "HIRED", HIRED: null, REJECTED: null,
  };

  return (
    <div className="space-y-3">
      <section className="filters">
        <select value={jobFilter} onChange={(e) => setJobFilter(e.target.value)} className="input min-w-[150px]">
          <option value="">All requirements</option>
          {requirements?.items.map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}
        </select>
        <button onClick={() => setAddOpen(true)} className="btn-primary ml-auto">＋ Add Candidate</button>
      </section>

      {isLoading ? (
        <div className="py-8 text-center text-muted">Loading pipeline…</div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3 lg:grid-cols-6">
          {pipeline?.map((col) => (
            <div key={col.stage} className="flex max-h-[calc(100vh-260px)] flex-col rounded-[12px] border border-line/70 bg-[#f6f8fc] p-2.5">
              <div className="mb-2 flex shrink-0 items-center justify-between px-1">
                <span className="text-[11.5px] font-bold uppercase tracking-[.3px] text-muted">{col.stage}</span>
                <span className="rounded-full border border-line bg-white px-2 py-0.5 text-[11px] font-bold text-ink">{col.count}</span>
              </div>
              <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-0.5">
                {col.candidates.length === 0 ? (
                  <p className="px-1 py-4 text-center text-[11.5px] text-muted">No candidates</p>
                ) : col.candidates.map((c) => (
                  <div key={c.id} className={`rounded-[10px] border border-line/70 border-l-[3px] bg-white p-2.5 transition-shadow hover:shadow-[0_4px_14px_rgba(16,36,61,.10)] ${stageStyle[c.stage]}`}>
                    <div className="flex items-center gap-2">
                      <span className="grid h-7 w-7 place-items-center rounded-full bg-blue-soft text-[10px] font-bold text-blue">{c.initials}</span>
                      <Link href={`/recruitment/candidates/${c.id}`} className="text-[12.5px] font-semibold text-ink hover:text-blue">{c.name}</Link>
                    </div>
                    <div className="mt-1 text-[11px] text-slate-500">{c.requirement?.title}</div>
                    {c.rating && <div className="mt-0.5 text-[11px] text-amber-600">{"★".repeat(c.rating)}</div>}
                    {!["HIRED", "REJECTED"].includes(c.stage) && (
                      <div className="mt-2 flex gap-1">
                        {nextStage[c.stage] === "HIRED" ? (
                          <button onClick={() => setHireTarget(c)} className="rounded-[6px] bg-good px-2 py-1 text-[11px] font-semibold text-white">Hire</button>
                        ) : nextStage[c.stage] ? (
                          <button onClick={() => setMoveTarget({ candidate: c, toStage: nextStage[c.stage]! })} className="rounded-[6px] bg-blue px-2 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-blue-dark">
                            → {nextStage[c.stage]}
                          </button>
                        ) : null}
                        <button onClick={() => setMoveTarget({ candidate: c, toStage: "REJECTED" })} className="rounded border border-red-300 px-2 py-0.5 text-[11px] text-red-600">Reject</button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {moveTarget && (
        <MoveStageDialog
          candidate={moveTarget.candidate}
          toStage={moveTarget.toStage}
          onCancel={() => setMoveTarget(null)}
          onConfirm={(d) => moveStage.mutate({ id: moveTarget.candidate.id, ...d }, { onSuccess: () => setMoveTarget(null) })}
          isPending={moveStage.isPending}
          error={(moveStage.error as Error)?.message}
        />
      )}

      {hireTarget && (
        <HireDialog
          candidate={hireTarget}
          onCancel={() => setHireTarget(null)}
          onConfirm={(d) => hire.mutate({ id: hireTarget.id, ...d }, { onSuccess: () => setHireTarget(null) })}
          isPending={hire.isPending}
          error={(hire.error as Error)?.message}
        />
      )}

      {addOpen && (
        <CandidateDialog
          title="Add candidate"
          defaultJobId={jobFilter || undefined}
          onCancel={() => setAddOpen(false)}
          onSave={(v) => createCandidate.mutate(buildPayload(v, CANDIDATE_PAYLOAD) as any, { onSuccess: () => setAddOpen(false) })}
          isPending={createCandidate.isPending}
          error={(createCandidate.error as Error)?.message}
        />
      )}
    </div>
  );
}
