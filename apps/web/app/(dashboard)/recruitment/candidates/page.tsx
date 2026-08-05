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
import { PageHeader, Panel, Avatar, StatusPill, EmptyRow, ConfirmDialog } from "@/components/ui";

const money = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n || 0);

const stageStyle: Record<string, string> = {
  APPLIED: "border-line",
  SCREENING: "border-blue-300",
  INTERVIEW: "border-purple-300",
  OFFER: "border-amber-300",
  HIRED: "border-green-400",
  REJECTED: "border-red-300",
};

export default function CandidatesPage() {
  return (
    <div>
      <PageHeader title="Candidates" subtitle="Everyone in your recruitment database." />
      <RecruitmentTabs />
      <CandidatesView />
    </div>
  );
}

function CandidatesView() {
  const [search, setSearch] = useState("");
  const [stage, setStage] = useState("");
  const [dialogMode, setDialogMode] = useState<"add" | "edit" | null>(null);
  const [active, setActive] = useState<Candidate | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Candidate | null>(null);

  const { data, isLoading } = useCandidates({ search, stage, pageSize: 50 });
  const createCandidate = useCreateCandidate();
  const updateCandidate = useUpdateCandidate(active?.id ?? "");
  const deleteCandidate = useDeleteCandidate();

  return (
    <div className="space-y-3">
      <section className="filters">
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, email, or employer" className="input min-w-[220px] flex-1" />
        <select value={stage} onChange={(e) => setStage(e.target.value)} className="input min-w-[150px]">
          <option value="">All stages</option>
          {["APPLIED", "SCREENING", "INTERVIEW", "OFFER", "HIRED", "REJECTED"].map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <button onClick={() => setDialogMode("add")} className="btn-primary">＋ Add Candidate</button>
      </section>

      <section className="panel">
        <div className="overflow-auto">
        <table className="data-table min-w-[900px]">
          <thead>
            <tr>
              {["Candidate", "Requirement", "Current role", "Source", "Experience", "Expected", "Stage", "Actions"].map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <EmptyRow colSpan={8} message="Loading…" />
            ) : !data?.items.length ? (
              <EmptyRow colSpan={8} message="No candidates yet." />
            ) : data.items.map((c) => (
              <tr key={c.id}>
                <td>
                  <div className="flex items-center gap-2">
                    <span className="avatar-sm">{c.initials}</span>
                    <div>
                      <Link href={`/recruitment/candidates/${c.id}`} className="font-bold text-ink hover:text-blue hover:underline">{c.name}</Link>
                      <div className="text-[12px] text-muted">{c.email}</div>
                    </div>
                  </div>
                </td>
                <td>{c.requirement?.title ?? "—"}</td>
                <td>{c.currentTitle ? `${c.currentTitle}${c.currentEmployer ? " @ " + c.currentEmployer : ""}` : "—"}</td>
                <td>{c.source ?? "—"}</td>
                <td>{c.yearsExperience ? `${Number(c.yearsExperience)} yrs` : "—"}</td>
                <td>{Number(c.expectedSalary) > 0 ? money(Number(c.expectedSalary)) : "—"}</td>
                <td><StatusPill status={c.stage} /></td>
                <td>
                  <div className="flex flex-wrap gap-1.5">
                    <button onClick={() => { setActive(c); setDialogMode("edit"); }} className="icon-btn">Edit</button>
                    <button onClick={() => setDeleteTarget(c)} className="icon-btn-danger">Delete</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </section>

      {dialogMode && (
        <CandidateDialog
          title={dialogMode === "edit" ? "Edit candidate" : "Add candidate"}
          initial={dialogMode === "edit" && active ? {
            ...active,
            yearsExperience: Number(active.yearsExperience ?? 0),
            expectedSalary: Number(active.expectedSalary ?? 0),
          } : undefined}
          onCancel={() => { setDialogMode(null); setActive(null); }}
          onSave={(v) => {
            if (dialogMode === "edit" && active) updateCandidate.mutate(v, { onSuccess: () => { setDialogMode(null); setActive(null); } });
            else createCandidate.mutate(v, { onSuccess: () => setDialogMode(null) });
          }}
          isPending={createCandidate.isPending || updateCandidate.isPending}
          error={(createCandidate.error as Error)?.message || (updateCandidate.error as Error)?.message}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="Delete candidate"
          message={`Delete ${deleteTarget.name}?`}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => deleteCandidate.mutate(deleteTarget.id, { onSuccess: () => setDeleteTarget(null) })}
          isPending={deleteCandidate.isPending}
        />
      )}
    </div>
  );
}
