"use client";

import { useState } from "react";
import { useRecruiters } from "@/hooks/use-recruiters";
import { useRecruitmentMeta, type Candidate, type CandidateStage } from "@/hooks/use-recruitment";
import { useRequirementList } from "@/hooks/use-requirements";
import { FormDialog, FormSection, Field, formInput, formCheckboxRow } from "@/components/ui";

const VISA_OPTIONS = [
  "Citizen", "Permanent Resident", "H-1B", "L-1", "OPT / CPT", "Requires sponsorship", "Other",
];

/**
 * Compact shell for the short confirm-style dialogs (move stage, hire).
 * The long forms use FormDialog instead, which is wider and sectioned.
 */
function SmallShell({ title, onCancel, children, footer }: {
  title: string; onCancel: () => void; children: React.ReactNode; footer: React.ReactNode;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#F8FAFD]/80 backdrop-blur-[2px] px-4 py-8"
      onClick={onCancel}
    >
      <div
        className="my-auto max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-[10px] bg-white border border-line shadow-[0_12px_40px_rgba(22,35,58,.10)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-line px-6 py-[18px]">
          <h2 className="m-0 text-[16px] font-semibold">{title}</h2>
          <button
            onClick={onCancel}
            aria-label="Close"
            className="cursor-pointer border-0 bg-transparent px-1 text-[21px] leading-none text-muted hover:text-ink"
          >×</button>
        </div>
        <div className="px-6 py-5">{children}</div>
        <div className="flex justify-end gap-2.5 border-t border-line bg-[#fbfcfe] px-6 py-4">{footer}</div>
      </div>
    </div>
  );
}

// ---------------- Candidate dialog ----------------

export function CandidateDialog({ title, initial, defaultJobId, onCancel, onSave, isPending, error }: {
  title: string; initial?: any; defaultJobId?: string; onCancel: () => void;
  onSave: (v: any) => void; isPending?: boolean; error?: string;
}) {
  const [v, setV] = useState<any>({
    candidateCode: "", requirementId: defaultJobId ?? "", name: "", email: "", phone: "", location: "",
    source: "", currentTitle: "", currentEmployer: "", yearsExperience: "", expectedSalary: "",
    noticePeriod: "", linkedinUrl: "", portfolioUrl: "", notes: "", rating: undefined,
    currentSalary: "", skills: [], tags: [], visaStatus: "", workAuthorized: false, recruiterId: "",
    ...initial,
  });

  const { data: requirements } = useRequirementList({ pageSize: 200 });
  const { data: meta } = useRecruitmentMeta();
  const { data: recruiters } = useRecruiters();

  const set = (k: string) => (e: any) =>
    setV({ ...v, [k]: e.target.type === "number" ? (e.target.value === "" ? "" : Number(e.target.value)) : e.target.value });

  const setList = (k: string) => (e: any) =>
    setV({ ...v, [k]: e.target.value.split(",").map((x: string) => x.trim()).filter(Boolean) });

  // Required fields are called out rather than leaving the disabled Save
  // button unexplained.
  const missing = [
    !v.name?.trim() ? "full name" : null,
    !v.requirementId ? "requirement" : null,
  ].filter(Boolean);

  return (
    <FormDialog
      variant="spacious"
      title={title}
      subtitle="Fields marked with an asterisk are required."
      onCancel={onCancel}
      footer={
        <>
          {missing.length > 0 && (
            <span className="mr-auto self-center text-[12.5px] text-muted">
              Still needed: {missing.join(" and ")}
            </span>
          )}
          <button onClick={onCancel} className="btn-secondary">Cancel</button>
          <button
            onClick={() => onSave(v)}
            disabled={isPending || missing.length > 0}
            className="btn-primary disabled:opacity-60"
          >
            {isPending ? "Saving…" : "Save candidate"}
          </button>
        </>
      }
    >
      {error && (
        <div role="alert" className="mb-5 rounded-lg bg-bad-bg px-4 py-3 text-[13px] font-semibold text-bad">{error}</div>
      )}

      <FormSection title="Candidate" description="Who they are and what they applied for." columns={4}>
        <Field label="Full name" required>
          <input className={formInput} value={v.name} onChange={set("name")} placeholder="e.g. Priya Sharma" />
        </Field>
        <Field label="Candidate ID" hint="Generated automatically if left blank">
          <input className={formInput} value={v.candidateCode} onChange={set("candidateCode")} />
        </Field>
        <Field label="Requirement" required>
          <select className={formInput} value={v.requirementId} onChange={set("requirementId")}>
            <option value="">Select a requirement…</option>
            {requirements?.items.map((r) => (
              <option key={r.id} value={r.id}>{r.title} ({r.requirementCode})</option>
            ))}
          </select>
        </Field>
      </FormSection>

      <FormSection title="Contact" columns={4}>
        <Field label="Email">
          <input type="email" className={formInput} value={v.email ?? ""} onChange={set("email")} />
        </Field>
        <Field label="Phone">
          <input className={formInput} value={v.phone ?? ""} onChange={set("phone")} />
        </Field>
        <Field label="Location">
          <input className={formInput} value={v.location ?? ""} onChange={set("location")} placeholder="e.g. Austin, TX" />
        </Field>
        <Field label="LinkedIn URL">
          <input className={formInput} value={v.linkedinUrl ?? ""} onChange={set("linkedinUrl")} />
        </Field>
        <Field label="Portfolio URL">
          <input className={formInput} value={v.portfolioUrl ?? ""} onChange={set("portfolioUrl")} />
        </Field>
        <Field label="Source">
          <select className={formInput} value={v.source ?? ""} onChange={set("source")}>
            <option value="">Select…</option>
            {meta?.sources.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </Field>
      </FormSection>

      <FormSection title="Current role" columns={4}>
        <Field label="Current title">
          <input className={formInput} value={v.currentTitle ?? ""} onChange={set("currentTitle")} />
        </Field>
        <Field label="Current employer">
          <input className={formInput} value={v.currentEmployer ?? ""} onChange={set("currentEmployer")} />
        </Field>
        <Field label="Years experience">
          <input type="number" step="0.5" min={0} className={formInput}
            value={v.yearsExperience ?? ""} onChange={set("yearsExperience")} />
        </Field>
        <Field label="Notice period">
          <input className={formInput} value={v.noticePeriod ?? ""} onChange={set("noticePeriod")} placeholder="e.g. 30 days" />
        </Field>
        <Field label="Rating" hint="1 to 5">
          <input type="number" min={1} max={5} className={formInput} value={v.rating ?? ""} onChange={set("rating")} />
        </Field>
        <Field label="Recruiter assigned">
          <select className={formInput} value={v.recruiterId ?? ""} onChange={set("recruiterId")}>
            <option value="">Unassigned</option>
            {recruiters?.map((r) => (
              <option key={r.id} value={r.id}>{r.name} — {r.role}</option>
            ))}
          </select>
        </Field>
      </FormSection>

      <FormSection title="Compensation & authorization" columns={4}>
        <Field label="Current salary">
          <input type="number" step="0.01" min={0} className={formInput}
            value={v.currentSalary ?? ""} onChange={set("currentSalary")} />
        </Field>
        <Field label="Expected salary">
          <input type="number" step="0.01" min={0} className={formInput}
            value={v.expectedSalary ?? ""} onChange={set("expectedSalary")} />
        </Field>
        <Field label="Visa / work authorization">
          <select className={formInput} value={v.visaStatus ?? ""} onChange={set("visaStatus")}>
            <option value="">Select…</option>
            {VISA_OPTIONS.map((x) => <option key={x} value={x}>{x}</option>)}
          </select>
        </Field>
        <Field label="Sponsorship">
          <span className={formCheckboxRow}>
            <input
              type="checkbox"
              checked={!!v.workAuthorized}
              onChange={(e) => setV({ ...v, workAuthorized: e.target.checked })}
            />
            Authorized to work without sponsorship
          </span>
        </Field>
      </FormSection>

      <FormSection title="Skills & notes" columns={2}>
        <Field label="Skills" hint="Comma-separated">
          <input className={formInput} value={(v.skills ?? []).join(", ")} onChange={setList("skills")}
            placeholder="e.g. React, TypeScript, PostgreSQL" />
        </Field>
        <Field label="Tags" hint="Comma-separated">
          <input className={formInput} value={(v.tags ?? []).join(", ")} onChange={setList("tags")}
            placeholder="e.g. senior, remote-ok, referral" />
        </Field>
        <Field label="Notes" span={2}>
          <textarea rows={2} className={formInput} value={v.notes ?? ""} onChange={set("notes")} />
        </Field>
      </FormSection>
    </FormDialog>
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
    <SmallShell
      title={isReject ? "Reject candidate" : `Move to ${toStage}`}
      onCancel={onCancel}
      footer={
        <>
          <button onClick={onCancel} className="btn-secondary">Cancel</button>
          <button
            onClick={() => onConfirm({ toStage, note: note || undefined, rejectedReason: isReject ? reason : undefined })}
            disabled={isPending || (isReject && !reason.trim())}
            className={`btn px-4 text-white disabled:opacity-60 ${isReject ? "bg-bad" : "bg-blue hover:bg-blue-dark"}`}
          >
            {isPending ? "Saving…" : isReject ? "Reject" : "Move"}
          </button>
        </>
      }
    >
      {error && (
        <div className="mb-4 rounded-lg bg-bad-bg px-4 py-3 text-[13px] font-semibold text-bad">{error}</div>
      )}
      <p className="text-[13.5px] text-[#526176]">
        Move <b className="text-ink">{candidate.name}</b> from {candidate.stage} to {toStage}.
      </p>

      <div className="mt-4">
        <Field label={isReject ? "Reason for rejection" : "Note"} required={isReject}
          hint={isReject ? undefined : "Optional — shown in the candidate's history"}>
          <textarea
            rows={3}
            className={formInput}
            value={isReject ? reason : note}
            onChange={(e) => (isReject ? setReason(e.target.value) : setNote(e.target.value))}
          />
        </Field>
      </div>
    </SmallShell>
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
    <SmallShell
      title="Hire candidate"
      onCancel={onCancel}
      footer={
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
      }
    >
      {error && (
        <div className="mb-4 rounded-lg bg-bad-bg px-4 py-3 text-[13px] font-semibold text-bad">{error}</div>
      )}
      <p className="text-[13.5px] text-[#526176]">
        This creates an employee record for <b className="text-ink">{candidate.name}</b> and marks
        the candidate as Hired.
      </p>

      <div className="mt-4 grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2">
        <Field label="Employee ID" required>
          <input className={formInput} value={v.employeeCode}
            onChange={(e) => setV({ ...v, employeeCode: e.target.value })} placeholder="e.g. INV-109" />
        </Field>
        <Field label="Start date" required>
          <input type="date" className={formInput} value={v.startDate}
            onChange={(e) => setV({ ...v, startDate: e.target.value })} />
        </Field>
        <Field label="Job title">
          <input className={formInput} value={v.title}
            onChange={(e) => setV({ ...v, title: e.target.value })} />
        </Field>
        <Field label="Annual salary">
          <input type="number" step="0.01" min={0} className={formInput} value={v.annualSalary}
            onChange={(e) => setV({ ...v, annualSalary: Number(e.target.value) })} />
        </Field>
      </div>
    </SmallShell>
  );
}
