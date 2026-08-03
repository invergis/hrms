"use client";

import { useState } from "react";
import { DialogShell } from "@/components/ui";
import { useConsultants } from "@/hooks/use-consultants";
import { useVendors, useClients, useRequirements } from "@/hooks/use-bench-partners";
import { useEmployees } from "@/hooks/use-employees";
import { useSubmissions, type Submission } from "@/hooks/use-submissions";

const inputClass = "mt-1 w-full rounded-[7px] border border-[#d5dce6] bg-white px-[9px] py-2 text-[#263449]";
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

function Field({ label, children, wide }: { label: string; children: React.ReactNode; wide?: boolean }) {
  return <label className={`${labelClass} ${wide ? "md:col-span-2" : ""}`}>{label}{children}</label>;
}

export function SubmissionDialog({ title, initial, onCancel, onSave, isPending, error }: {
  title: string; initial?: any; onCancel: () => void; onSave: (v: any) => void; isPending?: boolean; error?: string;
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
  const { data: employees } = useEmployees({ pageSize: 200 });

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
    <DialogShell
      title={title}
      onCancel={onCancel}
      wide
      footer={
        <>
          <button onClick={onCancel} className="btn-secondary">Cancel</button>
          <button onClick={() => onSave(v)} disabled={isPending || !v.consultantId} className="btn-primary disabled:opacity-60">
            {isPending ? "Saving…" : "Save submission"}
          </button>
        </>
      }
    >
      {error && <div className="mb-3 rounded-lg bg-bad-bg px-3 py-2.5 text-[13px] font-semibold text-bad">{error}</div>}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Field label="CONSULTANT">
          <select className={inputClass} value={v.consultantId} onChange={set("consultantId")}>
            <option value="">Select…</option>
            {consultants?.items.map((c) => (
              <option key={c.id} value={c.id}>
                {c.fullName}{c.primarySkill ? ` — ${c.primarySkill}` : ""}
              </option>
            ))}
          </select>
        </Field>
        <Field label="SUBMISSION DATE">
          <input type="date" className={inputClass} value={v.submissionDate ?? ""} onChange={set("submissionDate")} />
        </Field>
        <Field label="REQUIREMENT" wide>
          <select className={inputClass} value={v.requirementId ?? ""} onChange={onRequirementChange}>
            <option value="">None</option>
            {requirements?.items.map((r) => (
              <option key={r.id} value={r.id}>{r.requirementCode} — {r.title}</option>
            ))}
          </select>
        </Field>
        <Field label="CLIENT">
          <select className={inputClass} value={v.clientId ?? ""} onChange={set("clientId")}>
            <option value="">None</option>
            {clients?.items.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>
        <Field label="VENDOR">
          <select className={inputClass} value={v.vendorId ?? ""} onChange={set("vendorId")}>
            <option value="">None</option>
            {vendors?.items.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
        </Field>
        <Field label="PRIME VENDOR">
          <select className={inputClass} value={v.primeVendorId ?? ""} onChange={set("primeVendorId")}>
            <option value="">None</option>
            {vendors?.items.filter((x) => x.isPrimeVendor).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
        </Field>
        <Field label="RECRUITER">
          <select className={inputClass} value={v.recruiterId ?? ""} onChange={set("recruiterId")}>
            <option value="">Unassigned</option>
            {employees?.items.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
          </select>
        </Field>
        <Field label="SUBMITTED RATE (/hr)">
          <input type="number" step="0.01" min={0} className={inputClass} value={v.submittedRate ?? 0} onChange={set("submittedRate")} />
        </Field>
        <Field label="STATUS">
          <select className={inputClass} value={v.status} onChange={set("status")}>
            {SUBMISSION_STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}
          </select>
        </Field>
        <Field label="BILL RATE (/hr)">
          <input type="number" step="0.01" min={0} className={inputClass} value={v.billRate ?? 0} onChange={set("billRate")} />
        </Field>
        <Field label="PAY RATE (/hr)">
          <input type="number" step="0.01" min={0} className={inputClass} value={v.payRate ?? 0} onChange={set("payRate")} />
        </Field>
        <Field label="FOLLOW-UP DATE">
          <input type="date" className={inputClass} value={v.followUpDate ?? ""} onChange={set("followUpDate")} />
        </Field>
        <Field label="SUBMISSION EMAIL" wide>
          <input className={inputClass} value={v.submissionEmail ?? ""} onChange={set("submissionEmail")} placeholder="Who it was sent to" />
        </Field>
        <Field label="NOTES" wide>
          <textarea rows={3} className={inputClass} value={v.notes ?? ""} onChange={set("notes")} />
        </Field>

        <div className="md:col-span-2 grid grid-cols-2 gap-3 rounded-[9px] border border-dashed border-[#c9d5e6] bg-[#f6f8fc] px-3.5 py-3">
          <div>
            <span className="block text-[11px] font-bold uppercase text-muted">Margin per hour</span>
            <span className={`mt-1 block text-[16px] font-bold ${margin < 0 ? "text-bad" : "text-good"}`}>{money(margin)}</span>
          </div>
          <div>
            <span className="block text-[11px] font-bold uppercase text-muted">Margin %</span>
            <span className={`mt-1 block text-[16px] font-bold ${margin < 0 ? "text-bad" : ""}`}>{marginPct.toFixed(1)}%</span>
          </div>
        </div>
      </div>
    </DialogShell>
  );
}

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
      <Field label="NEW STATUS">
        <select className={inputClass} value={toStatus} onChange={(e) => setToStatus(e.target.value)}>
          {SUBMISSION_STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}
        </select>
      </Field>
      <label className={`${labelClass} mt-4 block`}>
        NOTE (OPTIONAL)
        <textarea rows={3} className={inputClass} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Recorded on the status timeline" />
      </label>
      <p className="mt-3 rounded-lg bg-[#f6f8fc] px-3 py-2.5 text-[12px] text-muted">
        The consultant's marketing status updates automatically to match where this submission sits in the pipeline.
      </p>
    </DialogShell>
  );
}

export function InterviewDialog({ title, initial, onCancel, onSave, isPending, error }: {
  title: string; initial?: any; onCancel: () => void; onSave: (v: any) => void; isPending?: boolean; error?: string;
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

  return (
    <DialogShell
      title={title}
      onCancel={onCancel}
      wide
      footer={
        <>
          <button onClick={onCancel} className="btn-secondary">Cancel</button>
          <button onClick={() => onSave(v)} disabled={isPending || !v.consultantId || !v.scheduledAt} className="btn-primary disabled:opacity-60">
            {isPending ? "Saving…" : "Save interview"}
          </button>
        </>
      }
    >
      {error && <div className="mb-3 rounded-lg bg-bad-bg px-3 py-2.5 text-[13px] font-semibold text-bad">{error}</div>}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Field label="CONSULTANT">
          <select className={inputClass} value={v.consultantId} onChange={set("consultantId")}>
            <option value="">Select…</option>
            {consultants?.items.map((c) => <option key={c.id} value={c.id}>{c.fullName}</option>)}
          </select>
        </Field>
        <Field label="LINKED SUBMISSION">
          <select className={inputClass} value={v.submissionId ?? ""} onChange={onSubmissionChange} disabled={!v.consultantId}>
            <option value="">None</option>
            {submissions?.items.map((s) => (
              <option key={s.id} value={s.id}>
                {s.submissionCode} — {s.client?.name ?? s.vendor?.name ?? "No client"}
              </option>
            ))}
          </select>
        </Field>
        <Field label="CLIENT">
          <select className={inputClass} value={v.clientId ?? ""} onChange={set("clientId")}>
            <option value="">None</option>
            {clients?.items.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>
        <Field label="VENDOR">
          <select className={inputClass} value={v.vendorId ?? ""} onChange={set("vendorId")}>
            <option value="">None</option>
            {vendors?.items.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
        </Field>
        <Field label="ROUND">
          <input type="number" min={1} className={inputClass} value={v.round} onChange={set("round")} />
        </Field>
        <Field label="INTERVIEW TYPE">
          <select className={inputClass} value={v.interviewType} onChange={set("interviewType")}>
            {INTERVIEW_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </Field>
        <Field label="DATE & TIME">
          <input type="datetime-local" className={inputClass} value={v.scheduledAt ?? ""} onChange={set("scheduledAt")} />
        </Field>
        <Field label="TIME ZONE">
          <select className={inputClass} value={v.timeZone} onChange={set("timeZone")}>
            {TIME_ZONES.map((z) => <option key={z} value={z}>{z.replace(/_/g, " ")}</option>)}
          </select>
        </Field>
        <Field label="DURATION (MINUTES)">
          <input type="number" min={15} step={15} className={inputClass} value={v.durationMins} onChange={set("durationMins")} />
        </Field>
        <Field label="INTERVIEWER">
          <input className={inputClass} value={v.interviewerName ?? ""} onChange={set("interviewerName")} />
        </Field>
        <Field label="MEETING LINK" wide>
          <input className={inputClass} value={v.meetingLink ?? ""} onChange={set("meetingLink")} placeholder="Zoom / Teams / Meet URL" />
        </Field>
        <Field label="RESULT">
          <select className={inputClass} value={v.result} onChange={set("result")}>
            {INTERVIEW_RESULTS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
          </select>
        </Field>
        <Field label="NEXT ROUND DATE">
          <input type="date" className={inputClass} value={v.nextRoundDate ?? ""} onChange={set("nextRoundDate")} />
        </Field>
        <Field label="FEEDBACK" wide>
          <textarea rows={3} className={inputClass} value={v.feedback ?? ""} onChange={set("feedback")} />
        </Field>
        <Field label="RECRUITER NOTES" wide>
          <textarea rows={2} className={inputClass} value={v.recruiterNotes ?? ""} onChange={set("recruiterNotes")} />
        </Field>
      </div>
    </DialogShell>
  );
}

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
            onClick={() => onConfirm({ result, feedback: feedback || undefined, recruiterNotes: recruiterNotes || undefined, nextRoundDate: nextRoundDate || undefined })}
            disabled={isPending}
            className="btn-primary disabled:opacity-60"
          >
            {isPending ? "Saving…" : "Save result"}
          </button>
        </>
      }
    >
      <Field label="RESULT">
        <select className={inputClass} value={result} onChange={(e) => setResult(e.target.value)}>
          {INTERVIEW_RESULTS.filter((r) => r.value !== "PENDING").map((r) => (
            <option key={r.value} value={r.value}>{r.label}</option>
          ))}
        </select>
      </Field>
      {result === "NEXT_ROUND" && (
        <label className={`${labelClass} mt-4 block`}>
          NEXT ROUND DATE
          <input type="date" className={inputClass} value={nextRoundDate} onChange={(e) => setNextRoundDate(e.target.value)} />
        </label>
      )}
      <label className={`${labelClass} mt-4 block`}>
        FEEDBACK
        <textarea rows={3} className={inputClass} value={feedback} onChange={(e) => setFeedback(e.target.value)} placeholder="Client or vendor feedback" />
      </label>
      <label className={`${labelClass} mt-4 block`}>
        RECRUITER NOTES
        <textarea rows={2} className={inputClass} value={recruiterNotes} onChange={(e) => setRecruiterNotes(e.target.value)} />
      </label>
      <p className="mt-3 rounded-lg bg-[#f6f8fc] px-3 py-2.5 text-[12px] text-muted">
        Recording a result also advances the linked submission — Selected moves it to Selected, Rejected closes it out.
      </p>
    </DialogShell>
  );
}
