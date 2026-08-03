"use client";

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

const stageStyle: Record<string, string> = {
  APPLIED: "border-slate-300",
  SCREENING: "border-blue-300",
  INTERVIEW: "border-purple-300",
  OFFER: "border-amber-300",
  HIRED: "border-green-400",
  REJECTED: "border-red-300",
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
        <div className="py-8 text-center text-sm text-slate-400">Loading pipeline…</div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3 lg:grid-cols-6">
          {pipeline?.map((col) => (
            <div key={col.stage} className="rounded-xl border border-border bg-slate-50 p-2">
              <div className="mb-2 flex items-center justify-between px-1">
                <span className="text-xs font-semibold">{col.stage}</span>
                <span className="rounded-full bg-white px-2 py-0.5 text-xs text-slate-500">{col.count}</span>
              </div>
              <div className="space-y-2">
                {col.candidates.length === 0 ? (
                  <p className="px-1 py-3 text-xs text-slate-400">Empty</p>
                ) : col.candidates.map((c) => (
                  <div key={c.id} className={`rounded-lg border-l-4 bg-white p-2 shadow-sm ${stageStyle[c.stage]}`}>
                    <div className="flex items-center gap-2">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-[10px] font-medium">{c.initials}</span>
                      <Link href={`/recruitment/candidates/${c.id}`} className="text-xs font-medium hover:underline">{c.name}</Link>
                    </div>
                    <div className="mt-1 text-[11px] text-slate-500">{c.requirement?.title}</div>
                    {c.rating && <div className="mt-0.5 text-[11px] text-amber-600">{"★".repeat(c.rating)}</div>}
                    {!["HIRED", "REJECTED"].includes(c.stage) && (
                      <div className="mt-2 flex gap-1">
                        {nextStage[c.stage] === "HIRED" ? (
                          <button onClick={() => setHireTarget(c)} className="rounded bg-green-600 px-2 py-0.5 text-[11px] text-white">Hire</button>
                        ) : nextStage[c.stage] ? (
                          <button onClick={() => setMoveTarget({ candidate: c, toStage: nextStage[c.stage]! })} className="rounded bg-primary px-2 py-0.5 text-[11px] text-primary-foreground">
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
          onSave={(v) => createCandidate.mutate(v, { onSuccess: () => setAddOpen(false) })}
          isPending={createCandidate.isPending}
          error={(createCandidate.error as Error)?.message}
        />
      )}
    </div>
  );
}
