"use client";

import { useState } from "react";
import {
  useJobs, useCreateJob, useUpdateJob, useDeleteJob,
  usePipeline, useCandidates, useCreateCandidate, useUpdateCandidate,
  useMoveStage, useHireCandidate, useDeleteCandidate, useRecruitmentSummary,
  type JobPosting, type Candidate, type CandidateStage,
} from "@/hooks/use-recruitment";
import { JobDialog, CandidateDialog, MoveStageDialog, HireDialog } from "@/components/recruitment-dialogs";
import { TasksView, AnalyticsView } from "@/components/recruitment-extras";
import Link from "next/link";

const money = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n || 0);
const DEPARTMENTS = ["Engineering", "Operations", "Finance", "Sales"];
const JOB_STATUSES = ["DRAFT", "OPEN", "ON_HOLD", "CLOSED"];

const jobStatusStyle: Record<string, string> = {
  DRAFT: "bg-slate-200 text-slate-600",
  OPEN: "bg-green-100 text-green-700",
  ON_HOLD: "bg-amber-100 text-amber-700",
  CLOSED: "bg-slate-300 text-slate-700",
};

const stageStyle: Record<string, string> = {
  APPLIED: "border-slate-300",
  SCREENING: "border-blue-300",
  INTERVIEW: "border-purple-300",
  OFFER: "border-amber-300",
  HIRED: "border-green-400",
  REJECTED: "border-red-300",
};

export default function RecruitmentPage() {
  const [view, setView] = useState<"dashboard" | "jobs" | "pipeline" | "candidates" | "tasks">("dashboard");

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-semibold">Recruitment</h1>
        <p className="text-sm text-slate-500">Job postings, candidates, and your hiring pipeline.</p>
      </div>

      {view !== "dashboard" && <SummaryCards />}

      <div className="flex gap-1 border-b border-border">
        {(["dashboard", "jobs", "pipeline", "candidates", "tasks"] as const).map((v) => (
          <button
            key={v}
            onClick={() => setView(v)}
            className={`px-3 py-2 text-sm capitalize ${view === v ? "border-b-2 border-primary font-medium text-primary" : "text-slate-500 hover:text-slate-700"}`}
          >
            {v === "jobs" ? "Job postings" : v}
          </button>
        ))}
      </div>

      {view === "dashboard" && <AnalyticsView />}
      {view === "jobs" && <JobsView />}
      {view === "pipeline" && <PipelineView />}
      {view === "candidates" && <CandidatesView />}
      {view === "tasks" && <TasksView />}
    </div>
  );
}

function SummaryCards() {
  const { data } = useRecruitmentSummary();
  const cards = [
    { label: "Open jobs", value: data?.openJobs },
    { label: "Total openings", value: data?.totalOpenings },
    { label: "Candidates", value: data?.totalCandidates },
    { label: "In pipeline", value: data?.inPipeline },
    { label: "Hired", value: data?.hired },
  ];
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
      {cards.map((c) => (
        <div key={c.label} className="rounded-xl border border-border bg-white p-3">
          <div className="text-xs text-slate-500">{c.label}</div>
          <div className="mt-1 text-lg font-semibold">{c.value ?? "…"}</div>
        </div>
      ))}
    </div>
  );
}

function JobsView() {
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("");
  const [status, setStatus] = useState("");
  const [dialogMode, setDialogMode] = useState<"add" | "edit" | null>(null);
  const [active, setActive] = useState<JobPosting | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<JobPosting | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const { data, isLoading } = useJobs({ search, department, status, pageSize: 50 });
  const createJob = useCreateJob();
  const updateJob = useUpdateJob(active?.id ?? "");
  const deleteJob = useDeleteJob();

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search job title or ID" className="flex-1 min-w-[200px] rounded-md border border-border px-3 py-2 text-sm" />
        <select value={department} onChange={(e) => setDepartment(e.target.value)} className="rounded-md border border-border px-3 py-2 text-sm">
          <option value="">All departments</option>
          {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-md border border-border px-3 py-2 text-sm">
          <option value="">All statuses</option>
          {JOB_STATUSES.map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
        </select>
        <button onClick={() => setDialogMode("add")} className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">+ Post a Job</button>
      </div>

      {deleteError && <div className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{deleteError}</div>}

      <div className="overflow-x-auto rounded-xl border border-border bg-white">
        <table className="w-full text-sm">
          <thead className="border-b border-border bg-slate-50">
            <tr>
              {["Job ID", "Title", "Department", "Type", "Salary range", "Filled", "Candidates", "Status", "Actions"].map((h) => (
                <th key={h} className="px-3 py-2 text-left text-xs font-medium text-slate-500">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan={9} className="px-3 py-8 text-center text-slate-400">Loading…</td></tr>
            ) : !data?.items.length ? (
              <tr><td colSpan={9} className="px-3 py-8 text-center text-slate-400">No job postings yet. Click "Post a Job" to create one.</td></tr>
            ) : data.items.map((j) => (
              <tr key={j.id} className="border-b border-border last:border-0 hover:bg-slate-50">
                <td className="px-3 py-2 font-mono text-xs">{j.jobCode}</td>
                <td className="px-3 py-2 font-medium">{j.title}</td>
                <td className="px-3 py-2">{j.department}</td>
                <td className="px-3 py-2">{j.employment.replace("_", " ")}</td>
                <td className="px-3 py-2">
                  {Number(j.salaryMin) > 0 || Number(j.salaryMax) > 0 ? `${money(Number(j.salaryMin))} – ${money(Number(j.salaryMax))}` : "—"}
                </td>
                <td className="px-3 py-2">{j.hiredCount} / {j.openings}</td>
                <td className="px-3 py-2">{j._count.candidates}</td>
                <td className="px-3 py-2"><span className={`rounded-full px-2 py-0.5 text-xs ${jobStatusStyle[j.status]}`}>{j.status.replace("_", " ")}</span></td>
                <td className="px-3 py-2">
                  <div className="flex gap-2 text-xs">
                    <button onClick={() => { setActive(j); setDialogMode("edit"); }} className="text-primary hover:underline">Edit</button>
                    <button onClick={() => { setDeleteError(null); setDeleteTarget(j); }} className="text-red-600 hover:underline">Delete</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {dialogMode && (
        <JobDialog
          title={dialogMode === "edit" ? "Edit job posting" : "Post a job"}
          initial={dialogMode === "edit" && active ? {
            ...active,
            salaryMin: Number(active.salaryMin ?? 0),
            salaryMax: Number(active.salaryMax ?? 0),
            closingDate: active.closingDate ? active.closingDate.slice(0, 10) : "",
            hiringManagerId: active.hiringManager?.id ?? "",
          } : undefined}
          onCancel={() => { setDialogMode(null); setActive(null); }}
          onSave={(v) => {
            if (dialogMode === "edit" && active) updateJob.mutate(v, { onSuccess: () => { setDialogMode(null); setActive(null); } });
            else createJob.mutate(v, { onSuccess: () => setDialogMode(null) });
          }}
          isPending={createJob.isPending || updateJob.isPending}
          error={(createJob.error as Error)?.message || (updateJob.error as Error)?.message}
        />
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-lg">
            <h2 className="mb-2 text-base font-semibold">Delete job posting</h2>
            <p className="text-sm text-slate-600">Delete {deleteTarget.title}? This cannot be undone.</p>
            <div className="mt-4 flex justify-end gap-2">
              <button onClick={() => setDeleteTarget(null)} className="rounded-md border border-border px-4 py-2 text-sm">Cancel</button>
              <button
                onClick={() => deleteJob.mutate(deleteTarget.id, {
                  onSuccess: () => setDeleteTarget(null),
                  onError: (e: any) => { setDeleteError(e.message); setDeleteTarget(null); },
                })}
                disabled={deleteJob.isPending}
                className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
              >
                {deleteJob.isPending ? "Deleting…" : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function PipelineView() {
  const [jobFilter, setJobFilter] = useState("");
  const [moveTarget, setMoveTarget] = useState<{ candidate: Candidate; toStage: CandidateStage } | null>(null);
  const [hireTarget, setHireTarget] = useState<Candidate | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  const { data: pipeline, isLoading } = usePipeline(jobFilter || undefined);
  const { data: jobs } = useJobs({ pageSize: 100 });
  const moveStage = useMoveStage();
  const hire = useHireCandidate();
  const createCandidate = useCreateCandidate();

  const nextStage: Record<string, CandidateStage | null> = {
    APPLIED: "SCREENING", SCREENING: "INTERVIEW", INTERVIEW: "OFFER", OFFER: "HIRED", HIRED: null, REJECTED: null,
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <select value={jobFilter} onChange={(e) => setJobFilter(e.target.value)} className="rounded-md border border-border px-3 py-2 text-sm">
          <option value="">All job postings</option>
          {jobs?.items.map((j) => <option key={j.id} value={j.id}>{j.title}</option>)}
        </select>
        <button onClick={() => setAddOpen(true)} className="ml-auto rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">+ Add Candidate</button>
      </div>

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
                    <div className="mt-1 text-[11px] text-slate-500">{c.jobPosting?.title}</div>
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
      <div className="flex flex-wrap items-center gap-2">
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, email, or employer" className="flex-1 min-w-[200px] rounded-md border border-border px-3 py-2 text-sm" />
        <select value={stage} onChange={(e) => setStage(e.target.value)} className="rounded-md border border-border px-3 py-2 text-sm">
          <option value="">All stages</option>
          {["APPLIED", "SCREENING", "INTERVIEW", "OFFER", "HIRED", "REJECTED"].map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <button onClick={() => setDialogMode("add")} className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">+ Add Candidate</button>
      </div>

      <div className="overflow-x-auto rounded-xl border border-border bg-white">
        <table className="w-full text-sm">
          <thead className="border-b border-border bg-slate-50">
            <tr>
              {["Candidate", "Applying for", "Current role", "Source", "Experience", "Expected", "Stage", "Actions"].map((h) => (
                <th key={h} className="px-3 py-2 text-left text-xs font-medium text-slate-500">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan={8} className="px-3 py-8 text-center text-slate-400">Loading…</td></tr>
            ) : !data?.items.length ? (
              <tr><td colSpan={8} className="px-3 py-8 text-center text-slate-400">No candidates yet.</td></tr>
            ) : data.items.map((c) => (
              <tr key={c.id} className="border-b border-border last:border-0 hover:bg-slate-50">
                <td className="px-3 py-2">
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-xs font-medium">{c.initials}</span>
                    <div>
                      <Link href={`/recruitment/candidates/${c.id}`} className="font-medium hover:underline">{c.name}</Link>
                      <div className="text-xs text-slate-400">{c.email}</div>
                    </div>
                  </div>
                </td>
                <td className="px-3 py-2">{c.jobPosting?.title ?? "—"}</td>
                <td className="px-3 py-2">{c.currentTitle ? `${c.currentTitle}${c.currentEmployer ? " @ " + c.currentEmployer : ""}` : "—"}</td>
                <td className="px-3 py-2">{c.source ?? "—"}</td>
                <td className="px-3 py-2">{c.yearsExperience ? `${Number(c.yearsExperience)} yrs` : "—"}</td>
                <td className="px-3 py-2">{Number(c.expectedSalary) > 0 ? money(Number(c.expectedSalary)) : "—"}</td>
                <td className="px-3 py-2"><span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs">{c.stage}</span></td>
                <td className="px-3 py-2">
                  <div className="flex gap-2 text-xs">
                    <button onClick={() => { setActive(c); setDialogMode("edit"); }} className="text-primary hover:underline">Edit</button>
                    <button onClick={() => setDeleteTarget(c)} className="text-red-600 hover:underline">Delete</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-lg">
            <h2 className="mb-2 text-base font-semibold">Delete candidate</h2>
            <p className="text-sm text-slate-600">Delete {deleteTarget.name}? This cannot be undone.</p>
            <div className="mt-4 flex justify-end gap-2">
              <button onClick={() => setDeleteTarget(null)} className="rounded-md border border-border px-4 py-2 text-sm">Cancel</button>
              <button onClick={() => deleteCandidate.mutate(deleteTarget.id, { onSuccess: () => setDeleteTarget(null) })} disabled={deleteCandidate.isPending} className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-60">
                {deleteCandidate.isPending ? "Deleting…" : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
