"use client";

import { useState } from "react";
import { useEmployees } from "@/hooks/use-employees";
import { useRecruitmentMeta, type Candidate, type CandidateStage } from "@/hooks/use-recruitment";
import { useRequirementList } from "@/hooks/use-requirements";

const DEPARTMENTS = ["Engineering", "Operations", "Finance", "Sales"];
const EMPLOYMENT = [
  { value: "FULL_TIME", label: "Full-time" },
  { value: "PART_TIME", label: "Part-time" },
  { value: "CONTRACT", label: "Contract" },
  { value: "INTERN", label: "Intern" },
];

const inputClass = "mt-1 w-full rounded-[7px] border border-[#d5dce6] bg-white px-[9px] py-2 text-[#263449]";
const labelClass = "text-[12px] font-semibold text-[#526176]";

function Shell({ title, onCancel, children, footer }: { title: string; onCancel: () => void; children: React.ReactNode; footer: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#0d2f4acc] px-4 py-8">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[13px] bg-white p-6 shadow-[0_24px_70px_#0d2f4a55]">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="m-0 text-[16px] font-semibold">{title}</h2>
          <button onClick={onCancel} className="cursor-pointer border-0 bg-transparent px-1 text-[21px] text-muted hover:text-ink">×</button>
        </div>
        {children}
        <div className="mt-4 flex justify-end gap-2">{footer}</div>
      </div>
    </div>
  );
}

// ---------------- Candidate dialog ----------------

export function CandidateDialog({ title, initial, defaultJobId, onCancel, onSave, isPending, error }: {
  title: string; initial?: any; defaultJobId?: string; onCancel: () => void; onSave: (v: any) => void; isPending?: boolean; error?: string;
}) {
  const [v, setV] = useState<any>({
    candidateCode: "", requirementId: defaultJobId ?? "", name: "", email: "", phone: "", location: "",
    source: "", currentTitle: "", currentEmployer: "", yearsExperience: 0, expectedSalary: 0,
    noticePeriod: "", linkedinUrl: "", portfolioUrl: "", notes: "", rating: undefined,
    currentSalary: 0, skills: [], tags: [], visaStatus: "", workAuthorized: false, recruiterId: "",
    ...initial,
  });
  const { data: requirements } = useRequirementList({ pageSize: 200 });
  const { data: meta } = useRecruitmentMeta();
  const { data: employees } = useEmployees({ pageSize: 200 });
  const set = (k: string) => (e: any) => setV({ ...v, [k]: e.target.type === "number" ? Number(e.target.value) : e.target.value });

  return (
    <Shell title={title} onCancel={onCancel} footer={
      <>
        <button onClick={onCancel} className="btn-secondary">Cancel</button>
        <button onClick={() => onSave(v)} disabled={isPending || !v.name || !v.requirementId} className="btn-primary disabled:opacity-60">
          {isPending ? "Saving…" : "Save candidate"}
        </button>
      </>
    }>
      {error && <div className="mb-3 rounded-lg bg-bad-bg px-3 py-2.5 text-[13px] font-semibold text-bad">{error}</div>}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <label className={labelClass}>FULL NAME<input className={inputClass} value={v.name} onChange={set("name")} /></label>
        <label className={labelClass}>CANDIDATE ID<input className={inputClass} value={v.candidateCode} onChange={set("candidateCode")} placeholder="Auto-generated if blank" /></label>
        <label className={`${labelClass} md:col-span-2`}>REQUIREMENT
          <select className={inputClass} value={v.requirementId} onChange={set("requirementId")}>
            <option value="">Select a requirement…</option>
            {requirements?.items.map((r) => (
              <option key={r.id} value={r.id}>{r.title} ({r.requirementCode})</option>
            ))}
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
        <button onClick={onCancel} className="btn-secondary">Cancel</button>
        <button
          onClick={() => onConfirm({ toStage, note: note || undefined, rejectedReason: isReject ? reason : undefined })}
          disabled={isPending || (isReject && !reason.trim())}
          className={`rounded-md px-4 py-2 text-sm font-medium text-white disabled:opacity-60 ${isReject ? "bg-red-600" : "bg-primary"}`}
        >
          {isPending ? "Saving…" : isReject ? "Reject" : "Move"}
        </button>
      </>
    }>
      {error && <div className="mb-3 rounded-lg bg-bad-bg px-3 py-2.5 text-[13px] font-semibold text-bad">{error}</div>}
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
    title: candidate.requirement?.title ?? "",
  });

  return (
    <Shell title="Hire candidate" onCancel={onCancel} footer={
      <>
        <button onClick={onCancel} className="btn-secondary">Cancel</button>
        <button
          onClick={() => onConfirm(v)}
          disabled={isPending || !v.employeeCode.trim() || !v.startDate}
          className="btn bg-good text-white disabled:opacity-60"
        >
          {isPending ? "Hiring…" : "Confirm hire"}
        </button>
      </>
    }>
      {error && <div className="mb-3 rounded-lg bg-bad-bg px-3 py-2.5 text-[13px] font-semibold text-bad">{error}</div>}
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
