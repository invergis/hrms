"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useSubmission, useMoveSubmission } from "@/hooks/use-submissions";
import { MoveStatusDialog } from "@/components/submission-dialogs";
import { Panel, Avatar, formatEnum } from "@/components/ui";

const money = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n || 0);
const date = (v?: string | null) => (v ? new Date(v).toLocaleDateString() : "—");

const statusStyle: Record<string, string> = {
  DRAFT: "status-neutral",
  SUBMITTED: "bg-blue-soft text-[#125B92]", VENDOR_REVIEW: "bg-blue-soft text-[#125B92]", UNDER_REVIEW: "bg-blue-soft text-[#125B92]",
  SHORTLISTED: "bg-warn-bg text-warn", CLIENT_REVIEW: "bg-warn-bg text-warn",
  INTERVIEW_SCHEDULED: "bg-[#f3e8ff] text-[#7c3aed]", INTERVIEW_COMPLETED: "bg-[#f3e8ff] text-[#7c3aed]",
  SELECTED: "bg-good-bg text-good", OFFER_RECEIVED: "bg-good-bg text-good",
  OFFER_ACCEPTED: "bg-good-bg text-good", PLACED: "bg-good-bg text-good",
  ON_HOLD: "status-neutral", REJECTED: "bg-bad-bg text-bad", CLOSED: "status-neutral",
};

export default function SubmissionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data: s, isLoading } = useSubmission(id);
  const moveSubmission = useMoveSubmission();
  const [moveOpen, setMoveOpen] = useState(false);

  if (isLoading || !s) return <div className="text-muted">Loading…</div>;

  const marginValue = Number(s.margin ?? 0);
  const overdue = s.followUpDate && new Date(s.followUpDate) <= new Date() && !["PLACED", "REJECTED", "CLOSED"].includes(s.status);

  return (
    <div className="max-w-[1100px] space-y-4">
      <Link href="/bench-sales/submissions" className="btn-link">‹ Back to submissions</Link>

      <div className="panel flex flex-wrap items-start justify-between gap-4 p-6">
        <div>
          <h1 className="page-title">{s.submissionCode}</h1>
          <p className="subtitle">
            Submitted {date(s.submissionDate)}
            {s.recruiter && ` · by ${s.recruiter.name}`}
          </p>
          <div className="mt-3 flex items-center gap-[9px]">
            <Avatar initials={s.consultant.initials} size="md" />
            <div>
              <Link href={`/bench-sales/consultants/${s.consultant.id}`} className="font-bold text-ink hover:text-blue">
                {s.consultant.firstName} {s.consultant.lastName}
              </Link>
              <div className="text-[12px] text-muted">
                {s.consultant.primarySkill}
                {s.consultant.visaType && ` · ${s.consultant.visaType}`}
              </div>
            </div>
          </div>
        </div>
        <div className="flex flex-col items-end gap-2">
          <span className={`status ${statusStyle[s.status] ?? "status-neutral"}`}>{formatEnum(s.status)}</span>
          <button onClick={() => setMoveOpen(true)} className="icon-btn">Change status</button>
        </div>
      </div>

      {overdue && (
        <div className="rounded-[10px] border border-[#f3c6cb] bg-bad-bg px-4 py-3 font-semibold text-bad">
          ⚠ Follow-up was due {date(s.followUpDate)} — this submission needs attention.
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Submission details">
          <div className="px-[18px] pb-[18px]">
            <Row label="Requirement" value={s.requirement ? `${s.requirement.requirementCode} — ${s.requirement.title}` : s.requirementTitle} />
            <Row label="Location" value={s.requirement?.location} />
            <Row label="Client" value={s.clientName ?? s.client?.name} />
            <Row label="Vendor" value={s.vendorName ?? s.vendor?.name} />
            <Row label="Prime vendor" value={s.primeVendor?.name} />
            <Row label="Recruiter" value={s.recruiter?.name} />
            <Row label="Submitted to" value={s.submissionEmail} />
            <Row label="Follow-up date" value={date(s.followUpDate)} />
            {s.notes && (
              <div className="mt-3 border-t border-line pt-3">
                <div className="mb-1 text-[11px] font-bold uppercase text-muted">Notes</div>
                <p className="text-[#526176]">{s.notes}</p>
              </div>
            )}
          </div>
        </Panel>

        <Panel title="Rates">
          <div className="px-[18px] pb-[18px]">
            <div className="mb-3 grid grid-cols-1 gap-3 sm:grid-cols-3 rounded-[9px] border border-dashed border-[#c9d5e6] bg-[#f6f8fc] px-3.5 py-3">
              <div>
                <span className="block text-[11px] font-bold uppercase text-muted">Bill rate</span>
                <span className="mt-1 block text-[16px] font-bold">{Number(s.billRate) > 0 ? money(Number(s.billRate)) : "—"}</span>
              </div>
              <div>
                <span className="block text-[11px] font-bold uppercase text-muted">Pay rate</span>
                <span className="mt-1 block text-[16px] font-bold">{Number(s.payRate) > 0 ? money(Number(s.payRate)) : "—"}</span>
              </div>
              <div>
                <span className="block text-[11px] font-bold uppercase text-muted">Margin</span>
                <span className={`mt-1 block text-[16px] font-bold ${marginValue < 0 ? "text-bad" : "text-good"}`}>
                  {s.margin != null ? money(marginValue) : "—"}
                </span>
              </div>
            </div>
            <Row label="Submitted rate" value={Number(s.submittedRate) > 0 ? `${money(Number(s.submittedRate))}/hr` : null} />
            <Row label="Consultant email" value={s.consultant.email} />
            <Row label="Consultant mobile" value={s.consultant.mobile} />
          </div>
        </Panel>
      </div>

      <Panel title="Status timeline" subtitle={`${s.statusHistory?.length ?? 0} transitions`}>
        <div className="px-[18px] pb-[18px]">
          {!s.statusHistory?.length ? (
            <p className="text-[12px] text-muted">No status changes recorded.</p>
          ) : (
            <div className="relative border-l-2 border-line pl-5">
              {s.statusHistory.map((h: any, i: number) => (
                <div key={h.id} className="relative pb-4 last:pb-0">
                  <span className={`absolute -left-[27px] top-1 grid h-3 w-3 place-items-center rounded-full ${i === 0 ? "bg-blue" : "bg-[#c9d5e6]"}`} />
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="font-bold">
                      {h.fromStatus ? `${formatEnum(h.fromStatus)} → ` : ""}
                      {formatEnum(h.toStatus)}
                    </span>
                    <span className="text-[12px] text-muted">{new Date(h.createdAt).toLocaleString()}</span>
                  </div>
                  {h.note && <p className="mt-0.5 text-[12px] text-[#526176]">{h.note}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      </Panel>

      <Panel title="Interviews" subtitle={`${s.interviews?.length ?? 0} scheduled`}>
        <div className="px-[18px] pb-[18px]">
          {!s.interviews?.length ? (
            <p className="text-[12px] text-muted">No interviews scheduled for this submission.</p>
          ) : s.interviews.map((i: any) => (
            <div key={i.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-[#edf0f4] py-2 last:border-0">
              <div>
                <span className="font-mono text-[12px]">{i.interviewCode}</span>
                <span className="ml-2 font-bold">Round {i.round} · {formatEnum(i.interviewType)}</span>
              </div>
              <div className="flex items-center gap-3 text-[12px]">
                <span className="text-muted">{new Date(i.scheduledAt).toLocaleString()}</span>
                <span className={i.result === "SELECTED" ? "status-positive" : i.result === "REJECTED" ? "status-negative" : "status-neutral"}>
                  {formatEnum(i.result)}
                </span>
              </div>
            </div>
          ))}
        </div>
      </Panel>

      {moveOpen && (
        <MoveStatusDialog
          current={s.status}
          submissionCode={s.submissionCode}
          onCancel={() => setMoveOpen(false)}
          onConfirm={(toStatus, note) =>
            moveSubmission.mutate({ id, toStatus, note }, { onSuccess: () => setMoveOpen(false) })
          }
          isPending={moveSubmission.isPending}
        />
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="flex justify-between gap-4 border-b border-[#edf0f4] py-1.5 last:border-0">
      <span className="shrink-0 text-muted">{label}</span>
      <span className="text-right">{value || "—"}</span>
    </div>
  );
}
