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
import { PageHeader, Metric, Panel, Avatar, StatusPill, EmptyRow, ConfirmDialog } from "@/components/ui";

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
      <PageHeader
        title="Recruitment"
        subtitle="Job postings, candidates, and your hiring pipeline."
        actions={<Link href="/dashboard" className="btn-secondary">← Dashboard</Link>}
      />

      {view !== "dashboard" && <SummaryCards />}

      <div className="mb-[19px] flex flex-wrap gap-[7px] rounded-[11px] border border-line bg-white p-3.5">
        {(["dashboard", "jobs", "pipeline", "candidates", "tasks"] as const).map((v) => (
          <button
            key={v}
            onClick={() => setView(v)}
            className={`rounded-full border px-[13px] py-2 text-[12.5px] font-semibold capitalize transition-colors ${
              view === v ? "border-blue bg-blue text-white" : "border-line bg-white text-[#526176] hover:bg-[#f3f6fb]"
            }`}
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
    <section className="mb-[21px] grid grid-cols-2 gap-3.5 md:grid-cols-5">
      {cards.map((c) => (
        <Metric key={c.label} label={c.label.toUpperCase()} value={c.value ?? "…"} />
      ))}
    </section>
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
      <section className="filters">
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search job title or ID" className="input min-w-[220px] flex-1" />
        <select value={department} onChange={(e) => setDepartment(e.target.value)} className="input min-w-[150px]">
          <option value="">All departments</option>
          {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="input min-w-[150px]">
          <option value="">All statuses</option>
          {JOB_STATUSES.map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
        </select>
        <button onClick={() => setDialogMode("add")} className="btn-primary">＋ Post a Job</button>
      </section>

      {deleteError && <div className="rounded-lg bg-bad-bg px-3 py-2.5 text-[13px] font-semibold text-bad">{deleteError}</div>}

      <section className="panel">
        <div className="overflow-auto">
        <table className="data-table min-w-[900px]">
          <thead>
            <tr>
              {["Job ID", "Title", "Department", "Type", "Salary range", "Filled", "Candidates", "Status", "Actions"].map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <EmptyRow colSpan={9} message="Loading…" />
            ) : !data?.items.length ? (
              <EmptyRow colSpan={9} message="No job postings yet — click Post a Job to create one." />
            ) : data.items.map((j) => (
              <tr key={j.id}>
                <td className="font-mono text-[12px]">{j.jobCode}</td>
                <td className="font-bold">{j.title}</td>
                <td>{j.department}</td>
                <td>{j.employment.replace("_", " ")}</td>
                <td>
                  {Number(j.salaryMin) > 0 || Number(j.salaryMax) > 0 ? `${money(Number(j.salaryMin))} – ${money(Number(j.salaryMax))}` : "—"}
                </td>
                <td>{j.hiredCount} / {j.openings}</td>
                <td>{j._count.candidates}</td>
                <td><StatusPill status={j.status} /></td>
                <td>
                  <div className="flex flex-wrap gap-1.5">
                    <button onClick={() => { setActive(j); setDialogMode("edit"); }} className="icon-btn">Edit</button>
                    <button onClick={() => { setDeleteError(null); setDeleteTarget(j); }} className="icon-btn-danger">Delete</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </section>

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
        <ConfirmDialog
          title="Delete job posting"
          message={`Delete ${deleteTarget.title}?`}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => deleteJob.mutate(deleteTarget.id, {
            onSuccess: () => setDeleteTarget(null),
            onError: (e: any) => { setDeleteError(e.message); setDeleteTarget(null); },
          })}
          isPending={deleteJob.isPending}
        />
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
      <section className="filters">
        <select value={jobFilter} onChange={(e) => setJobFilter(e.target.value)} className="input min-w-[150px]">
          <option value="">All job postings</option>
          {jobs?.items.map((j) => <option key={j.id} value={j.id}>{j.title}</option>)}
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
              {["Candidate", "Applying for", "Current role", "Source", "Experience", "Expected", "Stage", "Actions"].map((h) => (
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
                <td>{c.jobPosting?.title ?? "—"}</td>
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
