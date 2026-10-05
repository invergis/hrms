"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useConsultant, useSetConsultantStatus, useConsultantDocuments } from "@/hooks/use-consultants";
import { MARKETING_STATUSES } from "@/components/consultant-dialog";
import { Panel, Avatar, DialogShell, formatEnum } from "@/components/ui";
import { FileUpload } from "@/components/file-upload";
import { downloadFile } from "@/hooks/use-file-upload";

const money = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n || 0);
const date = (v?: string | null) => (v ? new Date(v).toLocaleDateString() : "—");

const DOC_TYPES = ["Resume", "Visa", "Passport", "I-94", "EAD", "Certification", "Other"];

const statusStyle: Record<string, string> = {
  ACTIVE: "bg-good-bg text-good",
  MARKETING: "bg-blue-soft text-[#125B92]",
  SUBMITTED: "bg-warn-bg text-warn",
  INTERVIEW: "bg-[#f3e8ff] text-[#7c3aed]",
  OFFERED: "bg-[#fef3c7] text-[#b45309]",
  PLACED: "bg-good-bg text-good",
  HOLD: "bg-[#eef1f5] text-muted",
  INACTIVE: "bg-[#eef1f5] text-muted",
};

export default function ConsultantProfilePage() {
  const { id } = useParams<{ id: string }>();
  const { data: c, isLoading } = useConsultant(id);
  const setStatus = useSetConsultantStatus();
  const docs = useConsultantDocuments(id);
  const [statusOpen, setStatusOpen] = useState(false);
  const [docOpen, setDocOpen] = useState(false);

  if (isLoading || !c) return <div className="text-muted">Loading…</div>;

  const visaWarn = c.visaDaysRemaining != null && c.visaDaysRemaining <= 60;
  const marginValue = Number(c.margin ?? 0);

  // Every expiry date in one place — the operationally important view.
  const expiries = [
    ["Visa", c.visaExpiry], ["Passport", c.passportExpiry], ["I-94", c.i94Expiry],
    ["EAD", c.eadExpiry], ["OPT", c.optExpiry], ["STEM OPT", c.stemOptExpiry], ["H-1B validity", c.h1bValidity],
  ].filter(([, v]) => v) as [string, string][];

  return (
    <div className="max-w-[1100px] space-y-4">
      <Link href="/bench-sales/consultants" className="btn-link">‹ Back to consultants</Link>

      <div className="panel flex flex-wrap items-start justify-between gap-4 p-6">
        <div className="flex items-center gap-4">
          <Avatar initials={c.initials} size="lg" />
          <div>
            <h1 className="page-title">{c.fullName}</h1>
            <p className="subtitle">
              {c.primarySkill ?? "No primary skill"}
              {c.totalExperience ? ` · ${Number(c.totalExperience)} years` : ""}
              {c.city ? ` · ${c.city}${c.state ? ", " + c.state : ""}` : ""}
            </p>
            <p className="mt-1 text-[12px] text-muted">
              {c.consultantCode}
              {c.benchDays != null && <> · <span className={c.benchDays > 90 ? "font-bold text-bad" : ""}>{c.benchDays} days on bench</span></>}
              {c.recruiter && ` · Recruiter: ${c.recruiter.name}`}
            </p>
          </div>
        </div>
        <div className="flex flex-col items-end gap-2">
          <span className={`status ${statusStyle[c.marketingStatus] ?? "status-neutral"}`}>
            {c.marketingStatus.charAt(0) + c.marketingStatus.slice(1).toLowerCase()}
          </span>
          <button onClick={() => setStatusOpen(true)} className="icon-btn">Change status</button>
        </div>
      </div>

      {visaWarn && (
        <div className="rounded-[10px] border border-[#f3c6cb] bg-bad-bg px-4 py-3 font-semibold text-bad">
          ⚠ {c.visaType} expires in {c.visaDaysRemaining} days ({date(c.visaExpiry)}) — action may be required.
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Contact & availability">
          <div className="px-[18px] pb-[18px]">
            <Row label="Email" value={c.email} />
            <Row label="Mobile" value={c.mobile} />
            <Row label="Alternate phone" value={c.alternatePhone} />
            <Row label="Address" value={[c.address, c.city, c.state, c.zipCode].filter(Boolean).join(", ")} />
            <Row label="Work mode" value={c.workModePreference} />
            <Row label="Willing to relocate" value={c.willingToRelocate ? "Yes" : "No"} />
            <Row label="Preferred locations" value={(c.preferredLocations ?? []).join(", ")} />
            <Row label="Bench since" value={date(c.benchSince)} />
            <Row label="Available from" value={date(c.availableFrom)} />
            {c.linkedinUrl && (
              <div className="flex justify-between border-b border-[#edf0f4] py-1.5 last:border-0">
                <span className="text-muted">LinkedIn</span>
                <a href={c.linkedinUrl} target="_blank" rel="noreferrer" className="btn-link">Open ↗</a>
              </div>
            )}
          </div>
        </Panel>

        <Panel title="Rates & margin">
          <div className="px-[18px] pb-[18px]">
            <div className="mb-3 grid grid-cols-1 gap-3 sm:grid-cols-3 rounded-[9px] border border-dashed border-[#c9d5e6] bg-[#f6f8fc] px-3.5 py-3">
              <div>
                <span className="block text-[11px] font-bold uppercase text-muted">Bill rate</span>
                <span className="mt-1 block text-[16px] font-bold">{Number(c.billRate) > 0 ? money(Number(c.billRate)) : "—"}</span>
              </div>
              <div>
                <span className="block text-[11px] font-bold uppercase text-muted">Pay rate</span>
                <span className="mt-1 block text-[16px] font-bold">{Number(c.payRate) > 0 ? money(Number(c.payRate)) : "—"}</span>
              </div>
              <div>
                <span className="block text-[11px] font-bold uppercase text-muted">Margin</span>
                <span className={`mt-1 block text-[16px] font-bold ${marginValue < 0 ? "text-bad" : "text-good"}`}>
                  {c.margin != null ? money(marginValue) : "—"}
                </span>
              </div>
            </div>
            <Row label="Pay type" value={c.payType === "T1099" ? "1099" : c.payType} />
            <Row label="Current rate" value={Number(c.currentRate) > 0 ? money(Number(c.currentRate)) : null} />
            <Row label="Expected rate" value={Number(c.expectedRate) > 0 ? money(Number(c.expectedRate)) : null} />
            <Row label="Minimum rate" value={Number(c.minimumRate) > 0 ? money(Number(c.minimumRate)) : null} />
            <Row label="Currency" value={c.currency} />
          </div>
        </Panel>

        <Panel title="Visa & immigration">
          <div className="px-[18px] pb-[18px]">
            <Row label="Visa type" value={c.visaType} />
            <Row label="Visa number" value={c.visaNumber} />
            <Row label="Work authorization" value={c.workAuthorization} />
            <Row label="Sponsorship required" value={c.sponsorshipRequired ? "Yes" : "No"} />
            <Row label="Priority date" value={date(c.priorityDate)} />
            {expiries.length > 0 && (
              <div className="mt-3 border-t border-line pt-3">
                <div className="mb-1.5 text-[11px] font-bold uppercase text-muted">Expiry dates</div>
                {expiries.map(([label, value]) => {
                  const days = Math.floor((new Date(value).getTime() - Date.now()) / 86400000);
                  return (
                    <div key={label} className="flex justify-between border-b border-[#edf0f4] py-1.5 last:border-0">
                      <span className="text-muted">{label}</span>
                      <span className={days <= 60 ? "font-bold text-bad" : days <= 120 ? "font-semibold text-warn" : ""}>
                        {date(value)}{days > 0 ? ` (${days}d)` : " (expired)"}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </Panel>

        <Panel title="Technical profile">
          <div className="px-[18px] pb-[18px]">
            <Row label="Primary skill" value={c.primarySkill} />
            <Row label="Total experience" value={c.totalExperience ? `${Number(c.totalExperience)} years` : null} />
            <Row label="US experience" value={c.usExperience ? `${Number(c.usExperience)} years` : null} />
            <Row label="Domain" value={c.domainExperience} />
            <Row label="Education" value={c.education} />
            {(c.secondarySkills?.length > 0 || c.technologyStack?.length > 0) && (
              <div className="mt-3 border-t border-line pt-3">
                {c.secondarySkills?.length > 0 && (
                  <div className="mb-2">
                    <div className="mb-1 text-[11px] font-bold uppercase text-muted">Secondary skills</div>
                    <div className="flex flex-wrap gap-1">
                      {c.secondarySkills.map((s: string) => (
                        <span key={s} className="rounded-full bg-blue-soft px-2 py-0.5 text-[12px] font-semibold text-[#125B92]">{s}</span>
                      ))}
                    </div>
                  </div>
                )}
                {c.technologyStack?.length > 0 && (
                  <div>
                    <div className="mb-1 text-[11px] font-bold uppercase text-muted">Technology stack</div>
                    <div className="flex flex-wrap gap-1">
                      {c.technologyStack.map((s: string) => (
                        <span key={s} className="status-neutral">{s}</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </Panel>

        <Panel title="Employment">
          <div className="px-[18px] pb-[18px]">
            <Row label="Status" value={c.employmentStatus} />
            <Row label="Current employer" value={c.currentEmployer} />
            <Row label="Current client" value={c.currentClient?.name} />
            <Row label="Current vendor" value={c.currentVendor?.name} />
            <Row label="Current project" value={c.currentProject} />
            <Row label="Project end date" value={date(c.projectEndDate)} />
            <Row label="Last working date" value={date(c.lastWorkingDate)} />
            <Row label="Account manager" value={c.accountManager?.name} />
            {c.employmentNotes && <p className="mt-2 text-[12px] text-[#526176]">{c.employmentNotes}</p>}
          </div>
        </Panel>

        <Panel
          title="Documents"
          action={<button onClick={() => setDocOpen(true)} className="btn-link">+ Add</button>}
        >
          <div className="px-[18px] pb-[18px]">
            {!c.documents?.length ? (
              <p className="text-[12px] text-muted">No documents uploaded.</p>
            ) : c.documents.map((d: any) => (
              <div key={d.id} className="flex items-center justify-between border-b border-[#edf0f4] py-2 last:border-0">
                <div>
                  <div className="font-bold">{d.fileName}</div>
                  <div className="text-[12px] text-muted">{d.docType} · {date(d.createdAt)}</div>
                </div>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => downloadFile(`/api/bench-sales/consultants/${id}/documents/${d.id}/download`)}
                    className="icon-btn"
                  >
                    ⇩ Download
                  </button>
                  <button onClick={() => docs.remove.mutate(d.id)} className="icon-btn-danger">Remove</button>
                </div>
              </div>
            ))}

          </div>
        </Panel>
      </div>

      <Panel title="Submissions" subtitle={`${c.submissions?.length ?? 0} recent`}>
        <div className="px-[18px] pb-[18px]">
          {!c.submissions?.length ? (
            <p className="text-[12px] text-muted">No submissions yet.</p>
          ) : c.submissions.map((s: any) => (
            <div key={s.id} className="flex items-center justify-between border-b border-[#edf0f4] py-2 last:border-0">
              <div>
                <span className="font-mono text-[12px]">{s.submissionCode}</span>
                <span className="ml-2 font-bold">{s.clientName ?? s.client?.name ?? s.vendorName ?? s.vendor?.name ?? "—"}</span>
              </div>
              <div className="flex items-center gap-3 text-[12px]">
                <span className="text-muted">{date(s.submissionDate)}</span>
                <span className="status-neutral">{formatEnum(s.status)}</span>
              </div>
            </div>
          ))}
        </div>
      </Panel>

      <Panel title="Activity history">
        <div className="px-[18px] pb-[18px]">
          {!c.activities?.length ? (
            <p className="text-[12px] text-muted">No activity recorded.</p>
          ) : c.activities.map((a: any) => (
            <div key={a.id} className="flex items-start justify-between border-b border-[#edf0f4] py-2 last:border-0">
              <div>
                <b>{a.action}</b>
                {a.details && <span className="text-muted"> — {a.details}</span>}
              </div>
              <span className="shrink-0 text-[12px] text-muted">{new Date(a.createdAt).toLocaleString()}</span>
            </div>
          ))}
        </div>
      </Panel>

      {statusOpen && (
        <StatusDialog
          current={c.marketingStatus}
          onCancel={() => setStatusOpen(false)}
          onSave={(marketingStatus, note) =>
            setStatus.mutate({ id, marketingStatus, note }, { onSuccess: () => setStatusOpen(false) })
          }
          isPending={setStatus.isPending}
        />
      )}

      {docOpen && (
        <DocumentDialog
          consultantId={id}
          onCancel={() => setDocOpen(false)}
          onSave={(doc) => docs.add.mutate(doc, { onSuccess: () => setDocOpen(false) })}
          isPending={docs.add.isPending}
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

function StatusDialog({ current, onCancel, onSave, isPending }: {
  current: string; onCancel: () => void; onSave: (status: string, note?: string) => void; isPending?: boolean;
}) {
  const [status, setStatus] = useState(current);
  const [note, setNote] = useState("");
  const inputClass = "mt-1 w-full rounded-[7px] border border-[#DCE5F0] bg-white px-[9px] py-2 text-[#263449]";

  return (
    <DialogShell
      title="Change marketing status"
      onCancel={onCancel}
      footer={
        <>
          <button onClick={onCancel} className="btn-secondary">Cancel</button>
          <button onClick={() => onSave(status, note || undefined)} disabled={isPending || status === current} className="btn-primary disabled:opacity-60">
            {isPending ? "Saving…" : "Update status"}
          </button>
        </>
      }
    >
      <label className="text-[12px] font-semibold text-[#526176]">
        NEW STATUS
        <select className={inputClass} value={status} onChange={(e) => setStatus(e.target.value)}>
          {MARKETING_STATUSES.map((s) => <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>)}
        </select>
      </label>
      <label className="mt-4 block text-[12px] font-semibold text-[#526176]">
        NOTE (OPTIONAL)
        <textarea rows={3} className={inputClass} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Recorded in activity history" />
      </label>
    </DialogShell>
  );
}

function DocumentDialog({ consultantId, onCancel, onSave, isPending }: {
  consultantId: string;
  onCancel: () => void;
  onSave: (d: { docType: string; fileName: string; s3Key: string; sizeBytes?: number }) => void;
  isPending?: boolean;
}) {
  const [docType, setDocType] = useState("Resume");
  const [uploaded, setUploaded] = useState<{ key: string; fileName: string; sizeBytes: number } | null>(null);
  const inputClass = "mt-1 w-full rounded-[7px] border border-[#DCE5F0] bg-white px-[9px] py-2 text-[#263449]";

  return (
    <DialogShell
      title="Add document"
      onCancel={onCancel}
      footer={
        <>
          <button onClick={onCancel} className="btn-secondary">Cancel</button>
          <button
            onClick={() => uploaded && onSave({
              docType,
              fileName: uploaded.fileName,
              s3Key: uploaded.key,
              sizeBytes: uploaded.sizeBytes,
            })}
            disabled={isPending || !uploaded}
            className="btn-primary disabled:opacity-60"
          >
            {isPending ? "Saving…" : "Add document"}
          </button>
        </>
      }
    >
      <label className="text-[12px] font-semibold text-[#526176]">
        DOCUMENT TYPE
        <select className={inputClass} value={docType} onChange={(e) => setDocType(e.target.value)}>
          {DOC_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </label>

      <div className="mt-4">
        <div className="mb-1.5 text-[12px] font-semibold text-[#526176]">FILE</div>
        {uploaded ? (
          <div className="flex items-center justify-between rounded-lg bg-good-bg px-3 py-2.5">
            <span className="font-semibold text-good">✓ {uploaded.fileName}</span>
            <button onClick={() => setUploaded(null)} className="btn-link">Replace</button>
          </div>
        ) : (
          <FileUpload
            presignPath={`/api/bench-sales/consultants/${consultantId}/documents/presign`}
            accept=".pdf,.doc,.docx,.txt"
            label="Choose document"
            onUploaded={(r) => setUploaded({ key: r.key, fileName: r.fileName, sizeBytes: r.sizeBytes })}
          />
        )}
      </div>
    </DialogShell>
  );
}
