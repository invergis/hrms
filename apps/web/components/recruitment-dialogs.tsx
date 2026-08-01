"use client";

import { useState } from "react";
import { useEmployees } from "@/hooks/use-employees";
import { useJobs, useRecruitmentMeta, type Candidate, type CandidateStage } from "@/hooks/use-recruitment";

const DEPARTMENTS = ["Engineering", "Operations", "Finance", "Sales"];
const EMPLOYMENT = [
  { value: "FULL_TIME", label: "Full-time" },
  { value: "PART_TIME", label: "Part-time" },
  { value: "CONTRACT", label: "Contract" },
  { value: "INTERN", label: "Intern" },
];
const JOB_STATUSES = ["DRAFT", "OPEN", "ON_HOLD", "CLOSED"];

const inputClass = "mt-1 w-full rounded-md border border-border px-3 py-2 text-sm";
const labelClass = "text-xs font-medium text-slate-500";

function Shell({ title, onCancel, children, footer }: { title: string; onCancel: () => void; children: React.ReactNode; footer: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-8 overflow-y-auto">
      <div className="w-full max-w-2xl rounded-xl bg-white p-6 shadow-lg max-h-[90vh] overflow-y-auto">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold">{title}</h2>
          <button onClick={onCancel} className="text-slate-400 hover:text-slate-600">×</button>
        </div>
        {children}
        <div className="mt-4 flex justify-end gap-2">{footer}</div>
      </div>
    </div>
  );
}

// ---------------- Job posting dialog ----------------

export function JobDialog({ title, initial, onCancel, onSave, isPending, error }: {
  title: string; initial?: any; onCancel: () => void; onSave: (v: any) => void; isPending?: boolean; error?: string;
}) {
  const [v, setV] = useState<any>({
    jobCode: "", title: "", department: "", location: "", employment: "FULL_TIME", openings: 1,
    salaryMin: 0, salaryMax: 0, description: "", requirements: "", status: "OPEN", closingDate: "", hiringManagerId: "",
    ...initial,
  });
  const { data: employees } = useEmployees({ pageSize: 200 });
  const set = (k: string) => (e: any) => setV({ ...v, [k]: e.target.type === "number" ? Number(e.target.value) : e.target.value });

  return (
    <Shell title={title} onCancel={onCancel} footer={
      <>
        <button onClick={onCancel} className="rounded-md border border-border px-4 py-2 text-sm">Cancel</button>
        <button onClick={() => onSave(v)} disabled={isPending || !v.title || !v.department} className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-60">
          {isPending ? "Saving…" : "Save job"}
        </button>
      </>
    }>
      {error && <div className="mb-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <label className={labelClass}>JOB TITLE<input className={inputClass} value={v.title} onChange={set("title")} placeholder="e.g. Senior Developer" /></label>
        <label className={labelClass}>JOB ID<input className={inputClass} value={v.jobCode} onChange={set("jobCode")} placeholder="Auto-generated if blank" /></label>
        <label className={labelClass}>DEPARTMENT
          <select className={inputClass} value={v.department} onChange={set("department")}>
            <option value="">Select…</option>
            {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </label>
        <label className={labelClass}>LOCATION<input className={inputClass} value={v.location ?? ""} onChange={set("location")} placeholder="e.g. San Francisco / Remote" /></label>
        <label className={labelClass}>EMPLOYMENT TYPE
          <select className={inputClass} value={v.employment} onChange={set("employment")}>
            {EMPLOYMENT.map((e) => <option key={e.value} value={e.value}>{e.label}</option>)}
          </select>
        </label>
        <label className={labelClass}>OPENINGS<input type="number" min={1} className={inputClass} value={v.openings} onChange={set("openings")} /></label>
        <label className={labelClass}>SALARY MIN<input type="number" step="0.01" className={inputClass} value={v.salaryMin ?? 0} onChange={set("salaryMin")} /></label>
        <label className={labelClass}>SALARY MAX<input type="number" step="0.01" className={inputClass} value={v.salaryMax ?? 0} onChange={set("salaryMax")} /></label>
        <label className={labelClass}>STATUS
          <select className={inputClass} value={v.status} onChange={set("status")}>
            {JOB_STATUSES.map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
          </select>
        </label>
        <label className={labelClass}>CLOSING DATE<input type="date" className={inputClass} value={v.closingDate ?? ""} onChange={set("closingDate")} /></label>
        <label className={`${labelClass} md:col-span-2`}>HIRING MANAGER
          <select className={inputClass} value={v.hiringManagerId ?? ""} onChange={set("hiringManagerId")}>
            <option value="">Unassigned</option>
            {employees?.items.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
          </select>
        </label>
        <label className={`${labelClass} md:col-span-2`}>DESCRIPTION<textarea rows={3} className={inputClass} value={v.description ?? ""} onChange={set("description")} /></label>
        <label className={`${labelClass} md:col-span-2`}>REQUIREMENTS<textarea rows={3} className={inputClass} value={v.requirements ?? ""} onChange={set("requirements")} /></label>
      </div>
    </Shell>
  );
}

// ---------------- Candidate dialog ----------------

export function CandidateDialog({ title, initial, defaultJobId, onCancel, onSave, isPending, error }: {
  title: string; initial?: any; defaultJobId?: string; onCancel: () => void; onSave: (v: any) => void; isPending?: boolean; error?: string;
}) {
  const [v, setV] = useState<any>({
    candidateCode: "", jobPostingId: defaultJobId ?? "", name: "", email: "", phone: "", location: "",
    source: "", currentTitle: "", currentEmployer: "", yearsExperience: 0, expectedSalary: 0,
    noticePeriod: "", linkedinUrl: "", portfolioUrl: "", notes: "", rating: undefined,
    currentSalary: 0, skills: [], tags: [], visaStatus: "", workAuthorized: false, recruiterId: "",
    ...initial,
  });
  const { data: jobs } = useJobs({ pageSize: 100 });
  const { data: meta } = useRecruitmentMeta();
  const { data: employees } = useEmployees({ pageSize: 200 });
  const set = (k: string) => (e: any) => setV({ ...v, [k]: e.target.type === "number" ? Number(e.target.value) : e.target.value });

  return (
    <Shell title={title} onCancel={onCancel} footer={
      <>
        <button onClick={onCancel} className="rounded-md border border-border px-4 py-2 text-sm">Cancel</button>
        <button onClick={() => onSave(v)} disabled={isPending || !v.name || !v.jobPostingId} className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-60">
          {isPending ? "Saving…" : "Save candidate"}
        </button>
      </>
    }>
      {error && <div className="mb-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <label className={labelClass}>FULL NAME<input className={inputClass} value={v.name} onChange={set("name")} /></label>
        <label className={labelClass}>CANDIDATE ID<input className={inputClass} value={v.candidateCode} onChange={set("candidateCode")} placeholder="Auto-generated if blank" /></label>
        <label className={`${labelClass} md:col-span-2`}>APPLYING FOR
          <select className={inputClass} value={v.jobPostingId} onChange={set("jobPostingId")}>
            <option value="">Select a job posting…</option>
            {jobs?.items.map((j) => <option key={j.id} value={j.id}>{j.title} ({j.jobCode})</option>)}
          </select>
        </label>
        <label className={labelClass}>EMAIL<input type="email" className={inputClass} value={v.email ?? ""} onChange={set("email")} /></label>
        <label className={labelClass}>PHONE<input className={inputClass} value={v.phone ?? ""} onChange={set("phone")} /></label>
        <label className={labelClass}>LOCATION<input className={inputClass} value={v.location ?? ""} onChange={set("location")} /></label>
        <label className={labelClass}>SOURCE
          <select className={inputClass} value={v.source ?? ""} onChange={set("source")}>
            <option value="">Select…</option>
            {meta?.sources.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
        <label className={labelClass}>CURRENT TITLE<input className={inputClass} value={v.currentTitle ?? ""} onChange={set("currentTitle")} /></label>
        <label className={labelClass}>CURRENT EMPLOYER<input className={inputClass} value={v.currentEmployer ?? ""} onChange={set("currentEmployer")} /></label>
        <label className={labelClass}>YEARS EXPERIENCE<input type="number" step="0.5" min={0} className={inputClass} value={v.yearsExperience ?? 0} onChange={set("yearsExperience")} /></label>
        <label className={labelClass}>EXPECTED SALARY<input type="number" step="0.01" min={0} className={inputClass} value={v.expectedSalary ?? 0} onChange={set("expectedSalary")} /></label>
        <label className={labelClass}>NOTICE PERIOD<input className={inputClass} value={v.noticePeriod ?? ""} onChange={set("noticePeriod")} placeholder="e.g. 30 days" /></label>
        <label className={labelClass}>RATING (1-5)<input type="number" min={1} max={5} className={inputClass} value={v.rating ?? ""} onChange={set("rating")} /></label>
        <label className={labelClass}>CURRENT SALARY<input type="number" step="0.01" min={0} className={inputClass} value={v.currentSalary ?? 0} onChange={set("currentSalary")} /></label>
        <label className={labelClass}>VISA / WORK AUTHORIZATION
          <select className={inputClass} value={v.visaStatus ?? ""} onChange={set("visaStatus")}>
            <option value="">Select…</option>
            {["Citizen", "Permanent Resident", "H-1B", "L-1", "OPT / CPT", "Requires sponsorship", "Other"].map((x) => <option key={x} value={x}>{x}</option>)}
          </select>
        </label>
        <label className="mt-6 flex items-center gap-2 text-sm md:col-span-2">
          <input type="checkbox" checked={!!v.workAuthorized} onChange={(e) => setV({ ...v, workAuthorized: e.target.checked })} />
          Authorized to work without sponsorship
        </label>
        <label className={labelClass}>LINKEDIN URL<input className={inputClass} value={v.linkedinUrl ?? ""} onChange={set("linkedinUrl")} /></label>
        <label className={labelClass}>PORTFOLIO URL<input className={inputClass} value={v.portfolioUrl ?? ""} onChange={set("portfolioUrl")} /></label>
        <label className={`${labelClass} md:col-span-2`}>RECRUITER ASSIGNED
          <select className={inputClass} value={v.recruiterId ?? ""} onChange={set("recruiterId")}>
            <option value="">Unassigned</option>
            {employees?.items.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
          </select>
        </label>
        <label className={`${labelClass} md:col-span-2`}>SKILLS (comma-separated)
          <input className={inputClass} value={(v.skills ?? []).join(", ")}
            onChange={(e) => setV({ ...v, skills: e.target.value.split(",").map((x: string) => x.trim()).filter(Boolean) })}
            placeholder="e.g. React, TypeScript, PostgreSQL" />
        </label>
        <label className={`${labelClass} md:col-span-2`}>TAGS (comma-separated)
          <input className={inputClass} value={(v.tags ?? []).join(", ")}
            onChange={(e) => setV({ ...v, tags: e.target.value.split(",").map((x: string) => x.trim()).filter(Boolean) })}
            placeholder="e.g. senior, remote-ok, referral" />
        </label>
        <label className={`${labelClass} md:col-span-2`}>NOTES<textarea rows={3} className={inputClass} value={v.notes ?? ""} onChange={set("notes")} /></label>
      </div>
    </Shell>
  );
}

// ---------------- Move stage dialog ----------------

export function MoveStageDialog({ candidate, toStage, onCancel, onConfirm, isPending, error }: {
  candidate: Candidate; toStage: CandidateStage; onCancel: () => void;
  onConfirm: (d: { toStage: CandidateStage; note?: string; rejectedReason?: string }) => void;
  isPending?: boolean; error?: string;
}) {
  const [note, setNote] = useState("");
  const [reason, setReason] = useState("");
  const isReject = toStage === "REJECTED";

  return (
    <Shell title={isReject ? "Reject candidate" : `Move to ${toStage}`} onCancel={onCancel} footer={
      <>
        <button onClick={onCancel} className="rounded-md border border-border px-4 py-2 text-sm">Cancel</button>
        <button
          onClick={() => onConfirm({ toStage, note: note || undefined, rejectedReason: isReject ? reason : undefined })}
          disabled={isPending || (isReject && !reason.trim())}
          className={`rounded-md px-4 py-2 text-sm font-medium text-white disabled:opacity-60 ${isReject ? "bg-red-600" : "bg-primary"}`}
        >
          {isPending ? "Saving…" : isReject ? "Reject" : "Move"}
        </button>
      </>
    }>
      {error && <div className="mb-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
      <p className="text-sm text-slate-600">
        Move <b>{candidate.name}</b> from {candidate.stage} to {toStage}.
      </p>
      {isReject ? (
        <label className={`${labelClass} mt-4 block`}>REASON FOR REJECTION
          <textarea rows={3} className={inputClass} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Required" />
        </label>
      ) : (
        <label className={`${labelClass} mt-4 block`}>NOTE (OPTIONAL)
          <textarea rows={3} className={inputClass} value={note} onChange={(e) => setNote(e.target.value)} />
        </label>
      )}
    </Shell>
  );
}

// ---------------- Hire dialog ----------------

export function HireDialog({ candidate, onCancel, onConfirm, isPending, error }: {
  candidate: Candidate; onCancel: () => void;
  onConfirm: (d: { employeeCode: string; startDate: string; annualSalary: number; title?: string }) => void;
  isPending?: boolean; error?: string;
}) {
  const [v, setV] = useState({
    employeeCode: "",
    startDate: "",
    annualSalary: Number(candidate.expectedSalary ?? 0),
    title: candidate.jobPosting?.title ?? "",
  });

  return (
    <Shell title="Hire candidate" onCancel={onCancel} footer={
      <>
        <button onClick={onCancel} className="rounded-md border border-border px-4 py-2 text-sm">Cancel</button>
        <button
          onClick={() => onConfirm(v)}
          disabled={isPending || !v.employeeCode.trim() || !v.startDate}
          className="rounded-md bg-green-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
        >
          {isPending ? "Hiring…" : "Confirm hire"}
        </button>
      </>
    }>
      {error && <div className="mb-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
      <p className="text-sm text-slate-600">
        This creates an employee record for <b>{candidate.name}</b> and marks the candidate as Hired.
      </p>
      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        <label className={labelClass}>EMPLOYEE ID<input className={inputClass} value={v.employeeCode} onChange={(e) => setV({ ...v, employeeCode: e.target.value })} placeholder="e.g. INV-109" /></label>
        <label className={labelClass}>START DATE<input type="date" className={inputClass} value={v.startDate} onChange={(e) => setV({ ...v, startDate: e.target.value })} /></label>
        <label className={labelClass}>JOB TITLE<input className={inputClass} value={v.title} onChange={(e) => setV({ ...v, title: e.target.value })} /></label>
        <label className={labelClass}>ANNUAL SALARY<input type="number" step="0.01" min={0} className={inputClass} value={v.annualSalary} onChange={(e) => setV({ ...v, annualSalary: Number(e.target.value) })} /></label>
      </div>
    </Shell>
  );
}
