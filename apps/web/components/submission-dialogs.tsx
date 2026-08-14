"use client";

import { useState } from "react";
import { FormDialog, FormSection, Field, formInput, DialogShell, formatEnum } from "@/components/ui";
import { useConsultants } from "@/hooks/use-consultants";
import { useVendors, useClients, useRequirements } from "@/hooks/use-bench-partners";
import { useRecruiters } from "@/hooks/use-recruiters";
import { useSubmissions, type Submission } from "@/hooks/use-submissions";

const inputClass = formInput;
const labelClass = "text-[12px] font-semibold text-[#526176]";

export const SUBMISSION_STATUSES = [
  "DRAFT", "SUBMITTED", "VENDOR_REVIEW", "UNDER_REVIEW", "SHORTLISTED", "CLIENT_REVIEW",
  "INTERVIEW_SCHEDULED", "INTERVIEW_COMPLETED", "SELECTED", "OFFER_RECEIVED",
  "OFFER_ACCEPTED", "PLACED", "ON_HOLD", "REJECTED", "CLOSED",
];

export const INTERVIEW_TYPES = [
  { value: "PHONE", label: "Phone screen" },
  { value: "VIDEO", label: "Video" },
  { value: "TECHNICAL", label: "Technical" },
  { value: "HR", label: "HR" },
  { value: "CLIENT", label: "Client round" },
  { value: "IN_PERSON", label: "In person" },
];

export const INTERVIEW_RESULTS = [
  { value: "PENDING", label: "Pending" },
  { value: "SELECTED", label: "Selected" },
  { value: "NEXT_ROUND", label: "Next round" },
  { value: "HOLD", label: "On hold" },
  { value: "REJECTED", label: "Rejected" },
];

const TIME_ZONES = [
  "America/Los_Angeles", "America/Denver", "America/Chicago", "America/New_York",
  "Asia/Kolkata", "Europe/London", "UTC",
];

const money = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n || 0);

// ---------------------------------------------------------------- Submission

export function SubmissionDialog({ title, initial, onCancel, onSave, isPending, error }: {
  title: string; initial?: any; onCancel: () => void; onSave: (v: any) => void;
  isPending?: boolean; error?: string;
}) {
  const [v, setV] = useState<any>({
    consultantId: "", requirementId: "", clientId: "", vendorId: "", primeVendorId: "", recruiterId: "",
    submissionDate: new Date().toISOString().slice(0, 10),
    submittedRate: 0, billRate: 0, payRate: 0,
    submissionEmail: "", notes: "", followUpDate: "", status: "SUBMITTED",
    ...initial,
  });

  const { data: consultants } = useConsultants({ pageSize: 300 });
  const { data: vendors } = useVendors({ pageSize: 200, status: "ACTIVE" });
  const { data: clients } = useClients({ pageSize: 200, status: "ACTIVE" });
  const { data: requirements } = useRequirements({ pageSize: 200 });
  const { data: recruiters } = useRecruiters();

  const set = (k: string) => (e: any) =>
    setV({ ...v, [k]: e.target.type === "number" ? Number(e.target.value) : e.target.value });

  // Picking a requirement pre-fills its client and vendor — saves re-selecting
  // what the requirement already knows.
  function onRequirementChange(e: any) {
    const reqId = e.target.value;
    const req = requirements?.items.find((r) => r.id === reqId);
    setV({
      ...v,
      requirementId: reqId,
      clientId: req?.client?.id ?? v.clientId,
      vendorId: req?.vendor?.id ?? v.vendorId,
    });
  }

  const margin = Number(v.billRate || 0) - Number(v.payRate || 0);
  const marginPct = Number(v.billRate) > 0 ? (margin / Number(v.billRate)) * 100 : 0;

  return (
    <FormDialog
      title={title}
      subtitle="Who is being submitted, to whom, and on what terms."
      onCancel={onCancel}
      footer={
        <>
          {!v.consultantId && (
            <span className="mr-auto self-center text-[12.5px] text-muted">Select a consultant to continue</span>
          )}
          <button onClick={onCancel} className="btn-secondary">Cancel</button>
          <button onClick={() => onSave(v)} disabled={isPending || !v.consultantId} className="btn-primary disabled:opacity-60">
            {isPending ? "Saving…" : "Save submission"}
          </button>
        </>
      }
    >
      {error && <div className="mb-4 rounded-lg bg-bad-bg px-4 py-3 text-[13px] font-semibold text-bad">{error}</div>}

      <FormSection title="Submission" columns={4}>
        <Field label="Consultant" required>
          <select className={formInput} value={v.consultantId} onChange={set("consultantId")}>
            <option value="">Select…</option>
            {consultants?.items.map((c) => (
              <option key={c.id} value={c.id}>
                {c.fullName}{c.primarySkill ? ` — ${c.primarySkill}` : ""}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Requirement" hint="Fills client and vendor" span={2}>
          <select className={formInput} value={v.requirementId ?? ""} onChange={onRequirementChange}>
            <option value="">None</option>
            {requirements?.items.map((r) => (
              <option key={r.id} value={r.id}>{r.requirementCode} — {r.title}</option>
            ))}
          </select>
        </Field>
        <Field label="Submission date">
          <input type="date" className={formInput} value={v.submissionDate ?? ""} onChange={set("submissionDate")} />
        </Field>
      </FormSection>

      <FormSection title="Parties" columns={4}>
        <Field label="Client">
          <select className={formInput} value={v.clientId ?? ""} onChange={set("clientId")}>
            <option value="">None</option>
            {clients?.items.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>
        <Field label="Vendor">
          <select className={formInput} value={v.vendorId ?? ""} onChange={set("vendorId")}>
            <option value="">None</option>
            {vendors?.items.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
        </Field>
        <Field label="Prime vendor">
          <select className={formInput} value={v.primeVendorId ?? ""} onChange={set("primeVendorId")}>
            <option value="">None</option>
            {vendors?.items.filter((x) => x.isPrimeVendor).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
        </Field>
        <Field label="Recruiter">
          <select className={formInput} value={v.recruiterId ?? ""} onChange={set("recruiterId")}>
            <option value="">Unassigned</option>
            {recruiters?.map((r) => (
              <option key={r.id} value={r.id}>{r.name} — {r.role}</option>
            ))}
          </select>
        </Field>
      </FormSection>

      <FormSection title="Rates & status" columns={4}>
        <Field label="Submitted rate" hint="Per hour">
          <input type="number" step="0.01" min={0} className={formInput} value={v.submittedRate ?? 0} onChange={set("submittedRate")} />
        </Field>
        <Field label="Bill rate" hint="Charged to client">
          <input type="number" step="0.01" min={0} className={formInput} value={v.billRate ?? 0} onChange={set("billRate")} />
        </Field>
        <Field label="Pay rate" hint="Paid to consultant">
          <input type="number" step="0.01" min={0} className={formInput} value={v.payRate ?? 0} onChange={set("payRate")} />
        </Field>
        <Field label="Margin" hint="Bill minus pay">
          {/* Live, so a rate can be judged before saving. */}
          <div className="flex items-baseline gap-2 rounded-[8px] border border-dashed border-[#c9d5e6] bg-[#f6f8fc] px-[10px] py-[5px]">
            <span className={`text-[15px] font-bold ${margin < 0 ? "text-bad" : "text-good"}`}>{money(margin)}</span>
            <span className={`text-[12px] ${margin < 0 ? "text-bad" : "text-muted"}`}>{marginPct.toFixed(1)}%</span>
          </div>
        </Field>
        <Field label="Status">
          <select className={formInput} value={v.status} onChange={set("status")}>
            {SUBMISSION_STATUSES.map((s) => <option key={s} value={s}>{formatEnum(s)}</option>)}
          </select>
        </Field>
        <Field label="Follow-up date">
          <input type="date" className={formInput} value={v.followUpDate ?? ""} onChange={set("followUpDate")} />
        </Field>
        <Field label="Submitted to" span={2}>
          <input className={formInput} value={v.submissionEmail ?? ""} onChange={set("submissionEmail")}
            placeholder="Email address it was sent to" />
        </Field>
      </FormSection>

      <FormSection title="Notes" columns={2}>
        <Field label="Notes" span={2}>
          <textarea rows={2} className={formInput} value={v.notes ?? ""} onChange={set("notes")} />
        </Field>
      </FormSection>
    </FormDialog>
  );
}

// ---------------------------------------------------------------- Move status

export function MoveStatusDialog({ current, submissionCode, onCancel, onConfirm, isPending }: {
  current: string; submissionCode: string; onCancel: () => void;
  onConfirm: (toStatus: string, note?: string) => void; isPending?: boolean;
}) {
  const [toStatus, setToStatus] = useState(current);
  const [note, setNote] = useState("");

  return (
    <DialogShell
      title={`Update ${submissionCode}`}
      onCancel={onCancel}
      footer={
        <>
          <button onClick={onCancel} className="btn-secondary">Cancel</button>
          <button onClick={() => onConfirm(toStatus, note || undefined)} disabled={isPending || toStatus === current} className="btn-primary disabled:opacity-60">
            {isPending ? "Saving…" : "Update status"}
          </button>
        </>
      }
    >
      <Field label="New status">
        <select className={formInput} value={toStatus} onChange={(e) => setToStatus(e.target.value)}>
          {SUBMISSION_STATUSES.map((s) => <option key={s} value={s}>{formatEnum(s)}</option>)}
        </select>
      </Field>
      <div className="mt-4">
        <Field label="Note" hint="Recorded on the status timeline">
          <textarea rows={3} className={formInput} value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
      </div>
      <p className="mt-3 rounded-lg bg-[#f6f8fc] px-3 py-2.5 text-[12px] text-muted">
        The consultant's marketing status updates automatically to match where this submission sits in the pipeline.
      </p>
    </DialogShell>
  );
}

// ---------------------------------------------------------------- Interview

export function InterviewDialog({ title, initial, onCancel, onSave, isPending, error }: {
  title: string; initial?: any; onCancel: () => void; onSave: (v: any) => void;
  isPending?: boolean; error?: string;
}) {
  const [v, setV] = useState<any>({
    consultantId: "", submissionId: "", requirementId: "", vendorId: "", clientId: "",
    round: 1, interviewType: "VIDEO", timeZone: "America/Los_Angeles",
    scheduledAt: "", durationMins: 60, interviewerName: "", meetingLink: "",
    feedback: "", result: "PENDING", recruiterNotes: "", nextRoundDate: "",
    ...initial,
  });

  const { data: consultants } = useConsultants({ pageSize: 300 });
  const { data: vendors } = useVendors({ pageSize: 200, status: "ACTIVE" });
  const { data: clients } = useClients({ pageSize: 200, status: "ACTIVE" });
  // Only submissions for the chosen consultant are relevant to link.
  const { data: submissions } = useSubmissions({ pageSize: 100, consultantId: v.consultantId || undefined });

  const set = (k: string) => (e: any) =>
    setV({ ...v, [k]: e.target.type === "number" ? Number(e.target.value) : e.target.value });

  function onSubmissionChange(e: any) {
    const subId = e.target.value;
    const sub = submissions?.items.find((s) => s.id === subId);
    setV({
      ...v,
      submissionId: subId,
      clientId: sub?.client?.id ?? v.clientId,
      vendorId: sub?.vendor?.id ?? v.vendorId,
      requirementId: sub?.requirement?.id ?? v.requirementId,
    });
  }

  const missing = [
    !v.consultantId ? "consultant" : null,
    !v.scheduledAt ? "date and time" : null,
  ].filter(Boolean);

  return (
    <FormDialog
      title={title}
      subtitle="Schedule the round and record who is involved."
      onCancel={onCancel}
      footer={
        <>
          {missing.length > 0 && (
            <span className="mr-auto self-center text-[12.5px] text-muted">
              Still needed: {missing.join(" and ")}
            </span>
          )}
          <button onClick={onCancel} className="btn-secondary">Cancel</button>
          <button onClick={() => onSave(v)} disabled={isPending || missing.length > 0} className="btn-primary disabled:opacity-60">
            {isPending ? "Saving…" : "Save interview"}
          </button>
        </>
      }
    >
      {error && <div className="mb-4 rounded-lg bg-bad-bg px-4 py-3 text-[13px] font-semibold text-bad">{error}</div>}

      <FormSection title="Who" columns={4}>
        <Field label="Consultant" required>
          <select className={formInput} value={v.consultantId} onChange={set("consultantId")}>
            <option value="">Select…</option>
            {consultants?.items.map((c) => <option key={c.id} value={c.id}>{c.fullName}</option>)}
          </select>
        </Field>
        <Field label="Linked submission" hint={v.consultantId ? "Fills client and vendor" : "Select a consultant first"}>
          <select className={formInput} value={v.submissionId ?? ""} onChange={onSubmissionChange} disabled={!v.consultantId}>
            <option value="">None</option>
            {submissions?.items.map((s) => (
              <option key={s.id} value={s.id}>
                {s.submissionCode} — {s.client?.name ?? s.vendor?.name ?? "No client"}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Client">
          <select className={formInput} value={v.clientId ?? ""} onChange={set("clientId")}>
            <option value="">None</option>
            {clients?.items.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>
        <Field label="Vendor">
          <select className={formInput} value={v.vendorId ?? ""} onChange={set("vendorId")}>
            <option value="">None</option>
            {vendors?.items.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
        </Field>
      </FormSection>

      <FormSection title="Schedule" columns={4}>
        <Field label="Date & time" required>
          <input type="datetime-local" className={formInput} value={v.scheduledAt ?? ""} onChange={set("scheduledAt")} />
        </Field>
        <Field label="Time zone">
          <select className={formInput} value={v.timeZone} onChange={set("timeZone")}>
            {TIME_ZONES.map((z) => <option key={z} value={z}>{z.replace("_", " ")}</option>)}
          </select>
        </Field>
        <Field label="Duration" hint="Minutes">
          <input type="number" min={15} step={15} className={formInput} value={v.durationMins} onChange={set("durationMins")} />
        </Field>
        <Field label="Round">
          <input type="number" min={1} className={formInput} value={v.round} onChange={set("round")} />
        </Field>
      </FormSection>

      <FormSection title="Format" columns={4}>
        <Field label="Interview type">
          <select className={formInput} value={v.interviewType} onChange={set("interviewType")}>
            {INTERVIEW_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </Field>
        <Field label="Interviewer">
          <input className={formInput} value={v.interviewerName ?? ""} onChange={set("interviewerName")} />
        </Field>
        <Field label="Meeting link" span={2}>
          <input className={formInput} value={v.meetingLink ?? ""} onChange={set("meetingLink")} placeholder="Zoom / Teams / Meet URL" />
        </Field>
      </FormSection>

      <FormSection title="Outcome" columns={4}>
        <Field label="Result">
          <select className={formInput} value={v.result} onChange={set("result")}>
            {INTERVIEW_RESULTS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
          </select>
        </Field>
        <Field label="Next round date">
          <input type="date" className={formInput} value={v.nextRoundDate ?? ""} onChange={set("nextRoundDate")} />
        </Field>
        <Field label="Feedback" span={2}>
          <textarea rows={2} className={formInput} value={v.feedback ?? ""} onChange={set("feedback")} />
        </Field>
        <Field label="Recruiter notes" span={4}>
          <textarea rows={2} className={formInput} value={v.recruiterNotes ?? ""} onChange={set("recruiterNotes")} />
        </Field>
      </FormSection>
    </FormDialog>
  );
}

// ---------------------------------------------------------------- Result

export function InterviewResultDialog({ interviewCode, current, onCancel, onConfirm, isPending }: {
  interviewCode: string; current: string; onCancel: () => void;
  onConfirm: (body: { result: string; feedback?: string; recruiterNotes?: string; nextRoundDate?: string }) => void;
  isPending?: boolean;
}) {
  const [result, setResult] = useState(current === "PENDING" ? "SELECTED" : current);
  const [feedback, setFeedback] = useState("");
  const [recruiterNotes, setRecruiterNotes] = useState("");
  const [nextRoundDate, setNextRoundDate] = useState("");

  return (
    <DialogShell
      title={`Record result — ${interviewCode}`}
      onCancel={onCancel}
      footer={
        <>
          <button onClick={onCancel} className="btn-secondary">Cancel</button>
          <button
            onClick={() => onConfirm({
              result,
              feedback: feedback || undefined,
              recruiterNotes: recruiterNotes || undefined,
              nextRoundDate: nextRoundDate || undefined,
            })}
            disabled={isPending}
            className="btn-primary disabled:opacity-60"
          >
            {isPending ? "Saving…" : "Save result"}
          </button>
        </>
      }
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Result">
          <select className={formInput} value={result} onChange={(e) => setResult(e.target.value)}>
            {INTERVIEW_RESULTS.filter((r) => r.value !== "PENDING").map((r) => (
              <option key={r.value} value={r.value}>{r.label}</option>
            ))}
          </select>
        </Field>
        {result === "NEXT_ROUND" && (
          <Field label="Next round date">
            <input type="date" className={formInput} value={nextRoundDate} onChange={(e) => setNextRoundDate(e.target.value)} />
          </Field>
        )}
        <Field label="Feedback" hint="Client or vendor feedback" span={2}>
          <textarea rows={2} className={formInput} value={feedback} onChange={(e) => setFeedback(e.target.value)} />
        </Field>
        <Field label="Recruiter notes" span={2}>
          <textarea rows={2} className={formInput} value={recruiterNotes} onChange={(e) => setRecruiterNotes(e.target.value)} />
        </Field>
      </div>

      <p className="mt-3 rounded-lg bg-[#f6f8fc] px-3 py-2.5 text-[12px] text-muted">
        Recording a result also advances the linked submission — Selected moves it forward,
        Rejected closes it out.
      </p>
    </DialogShell>
  );
}
