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
import { PageHeader, Panel, Avatar, EmptyRow, ConfirmDialog } from "@/components/ui";

const money = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n || 0);

const stageStyle: Record<string, string> = {
  APPLIED: "border-slate-300",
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
}MODEOF

cat > 'apps/web/app/(dashboard)/recruitment/candidates/[id]/page.tsx' << 'MODEOF'
"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useCandidate, useEducation, useExperience, useCertifications } from "@/hooks/use-recruitment";

const money = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n || 0);
const inputClass = "w-full rounded-[7px] border border-[#d5dce6] bg-white px-2 py-1.5 text-[#263449]";

export default function CandidateProfilePage() {
  const { id } = useParams<{ id: string }>();
  const { data: c, isLoading } = useCandidate(id);
  const education = useEducation(id);
  const experience = useExperience(id);
  const certifications = useCertifications(id);

  const [showEdu, setShowEdu] = useState(false);
  const [showExp, setShowExp] = useState(false);
  const [showCert, setShowCert] = useState(false);

  if (isLoading || !c) return <div className="text-muted">Loading…</div>;

  return (
    <div className="max-w-4xl space-y-4">
      <Link href="/recruitment" className="btn-link">‹ Back to recruitment</Link>

      <div className="panel flex items-start justify-between p-6">
        <div className="flex items-center gap-4">
          <span className="grid h-16 w-16 place-items-center rounded-full bg-[#e7f1f9] text-[16px] font-bold text-[#0E65A7]">{c.initials}</span>
          <div>
            <h1 className="page-title">{c.name}</h1>
            <p className="subtitle">
              {c.currentTitle}{c.currentEmployer ? ` @ ${c.currentEmployer}` : ""}
            </p>
            <p className="mt-1 text-[12px] text-muted">
              {c.candidateCode} · Requirement: {c.requirement?.title} · {c.source ?? "No source"}
            </p>
          </div>
        </div>
        <div className="text-right">
          <span className="status-neutral">{c.stage}</span>
          {c.rating && <div className="mt-1 text-warn">{"★".repeat(c.rating)}</div>}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Panel title="Contact & details">
          <Row label="Email" value={c.email} />
          <Row label="Phone" value={c.phone} />
          <Row label="Location" value={c.location} />
          <Row label="Notice period" value={c.noticePeriod} />
          <Row label="Experience" value={c.yearsExperience ? `${Number(c.yearsExperience)} years` : null} />
          <Row label="Current salary" value={Number(c.currentSalary) > 0 ? money(Number(c.currentSalary)) : null} />
          <Row label="Expected salary" value={Number(c.expectedSalary) > 0 ? money(Number(c.expectedSalary)) : null} />
          <Row label="Visa status" value={c.visaStatus} />
          <Row label="Work authorized" value={c.workAuthorized === null ? null : c.workAuthorized ? "Yes" : "No"} />
          <Row label="Recruiter" value={c.recruiter?.name} />
          {c.linkedinUrl && <LinkRow label="LinkedIn" href={c.linkedinUrl} />}
          {c.portfolioUrl && <LinkRow label="Portfolio" href={c.portfolioUrl} />}
        </Panel>

        <Panel title="Skills & tags">
          <div className="mb-3">
            <div className="mb-1 text-xs text-slate-500">SKILLS</div>
            {c.skills?.length ? (
              <div className="flex flex-wrap gap-1">
                {c.skills.map((s: string) => <span key={s} className="rounded-full bg-blue-soft px-2 py-0.5 text-[12px] font-semibold text-[#0b5189]">{s}</span>)}
              </div>
            ) : <p className="text-[12px] text-muted">None listed</p>}
          </div>
          <div>
            <div className="mb-1 text-xs text-slate-500">TAGS</div>
            {c.tags?.length ? (
              <div className="flex flex-wrap gap-1">
                {c.tags.map((t: string) => <span key={t} className="status-neutral">{t}</span>)}
              </div>
            ) : <p className="text-[12px] text-muted">None listed</p>}
          </div>
          {c.notes && (
            <div className="mt-3 border-t border-border pt-3">
              <div className="mb-1 text-xs text-slate-500">NOTES</div>
              <p className="text-sm text-slate-600">{c.notes}</p>
            </div>
          )}
        </Panel>
      </div>

      {/* Experience */}
      <Panel title="Experience" action={<button onClick={() => setShowExp(!showExp)} className="btn-link">{showExp ? "Cancel" : "+ Add"}</button>}>
        {showExp && (
          <InlineForm
            fields={[
              { key: "company", label: "Company", required: true },
              { key: "title", label: "Job title", required: true },
              { key: "location", label: "Location" },
              { key: "startDate", label: "Start date", type: "date" },
              { key: "endDate", label: "End date", type: "date" },
              { key: "description", label: "Description" },
            ]}
            onSubmit={(v) => experience.add.mutate(v, { onSuccess: () => setShowExp(false) })}
            isPending={experience.add.isPending}
          />
        )}
        {c.experience?.length ? c.experience.map((e: any) => (
          <div key={e.id} className="flex items-start justify-between border-b border-[#edf0f4] py-2 last:border-0">
            <div>
              <div className="font-bold">{e.title} · {e.company}</div>
              <div className="text-[12px] text-muted">
                {e.startDate ? new Date(e.startDate).getFullYear() : "?"} – {e.isCurrent ? "Present" : e.endDate ? new Date(e.endDate).getFullYear() : "?"}
                {e.location ? ` · ${e.location}` : ""}
              </div>
              {e.description && <p className="mt-1 text-xs text-slate-600">{e.description}</p>}
            </div>
            <button onClick={() => experience.remove.mutate(e.id)} className="icon-btn-danger">Remove</button>
          </div>
        )) : !showExp && <p className="text-[12px] text-muted">No experience recorded.</p>}
      </Panel>

      {/* Education */}
      <Panel title="Education" action={<button onClick={() => setShowEdu(!showEdu)} className="btn-link">{showEdu ? "Cancel" : "+ Add"}</button>}>
        {showEdu && (
          <InlineForm
            fields={[
              { key: "institution", label: "Institution", required: true },
              { key: "degree", label: "Degree" },
              { key: "fieldOfStudy", label: "Field of study" },
              { key: "startYear", label: "Start year", type: "number" },
              { key: "endYear", label: "End year", type: "number" },
              { key: "grade", label: "Grade" },
            ]}
            onSubmit={(v) => education.add.mutate(v, { onSuccess: () => setShowEdu(false) })}
            isPending={education.add.isPending}
          />
        )}
        {c.education?.length ? c.education.map((e: any) => (
          <div key={e.id} className="flex items-start justify-between border-b border-[#edf0f4] py-2 last:border-0">
            <div>
              <div className="font-bold">{e.degree ? `${e.degree}, ` : ""}{e.institution}</div>
              <div className="text-[12px] text-muted">
                {e.fieldOfStudy ?? ""}{e.startYear || e.endYear ? ` · ${e.startYear ?? "?"} – ${e.endYear ?? "?"}` : ""}{e.grade ? ` · ${e.grade}` : ""}
              </div>
            </div>
            <button onClick={() => education.remove.mutate(e.id)} className="icon-btn-danger">Remove</button>
          </div>
        )) : !showEdu && <p className="text-[12px] text-muted">No education recorded.</p>}
      </Panel>

      {/* Certifications */}
      <Panel title="Certifications" action={<button onClick={() => setShowCert(!showCert)} className="btn-link">{showCert ? "Cancel" : "+ Add"}</button>}>
        {showCert && (
          <InlineForm
            fields={[
              { key: "name", label: "Certification name", required: true },
              { key: "issuer", label: "Issuer" },
              { key: "issuedDate", label: "Issued date", type: "date" },
              { key: "expiryDate", label: "Expiry date", type: "date" },
              { key: "credentialId", label: "Credential ID" },
              { key: "credentialUrl", label: "Credential URL" },
            ]}
            onSubmit={(v) => certifications.add.mutate(v, { onSuccess: () => setShowCert(false) })}
            isPending={certifications.add.isPending}
          />
        )}
        {c.certifications?.length ? c.certifications.map((cert: any) => (
          <div key={cert.id} className="flex items-start justify-between border-b border-[#edf0f4] py-2 last:border-0">
            <div>
              <div className="font-bold">{cert.name}</div>
              <div className="text-[12px] text-muted">
                {cert.issuer ?? ""}{cert.issuedDate ? ` · Issued ${new Date(cert.issuedDate).toLocaleDateString()}` : ""}
                {cert.expiryDate ? ` · Expires ${new Date(cert.expiryDate).toLocaleDateString()}` : ""}
              </div>
            </div>
            <button onClick={() => certifications.remove.mutate(cert.id)} className="icon-btn-danger">Remove</button>
          </div>
        )) : !showCert && <p className="text-[12px] text-muted">No certifications recorded.</p>}
      </Panel>

      {/* Stage history */}
      <Panel title="Pipeline history">
        {c.stageHistory?.length ? c.stageHistory.map((h: any) => (
          <div key={h.id} className="flex items-center justify-between border-b border-[#edf0f4] py-2 last:border-0">
            <span>{h.fromStage ? `${h.fromStage} → ` : ""}<b>{h.toStage}</b>{h.note ? ` — ${h.note}` : ""}</span>
            <span className="text-[12px] text-muted">{new Date(h.createdAt).toLocaleString()}</span>
          </div>
        )) : <p className="text-[12px] text-muted">No history yet.</p>}
      </Panel>
    </div>
  );
}

function Panel({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="panel p-[18px]">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="panel-title">{title}</h2>
        {action}
      </div>
      {children}
    </div>
  );
}

function Row({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="flex justify-between border-b border-[#edf0f4] py-1.5 last:border-0">
      <span className="text-muted">{label}</span>
      <span>{value || "—"}</span>
    </div>
  );
}

function LinkRow({ label, href }: { label: string; href: string }) {
  return (
    <div className="flex justify-between border-b border-[#edf0f4] py-1.5 last:border-0">
      <span className="text-muted">{label}</span>
      <a href={href} target="_blank" rel="noreferrer" className="btn-link">Open ↗</a>
    </div>
  );
}

function InlineForm({ fields, onSubmit, isPending }: {
  fields: { key: string; label: string; type?: string; required?: boolean }[];
  onSubmit: (v: any) => void;
  isPending?: boolean;
}) {
  const [v, setV] = useState<any>({});
  const canSubmit = fields.filter((f) => f.required).every((f) => v[f.key]?.toString().trim());
  return (
    <div className="mb-3 rounded-lg bg-[#f6f8fc] p-3">
      <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
        {fields.map((f) => (
          <label key={f.key} className="text-[12px] text-muted">
            {f.label}{f.required && " *"}
            <input
              type={f.type ?? "text"}
              className={inputClass}
              value={v[f.key] ?? ""}
              onChange={(e) => setV({ ...v, [f.key]: f.type === "number" ? Number(e.target.value) : e.target.value })}
            />
          </label>
        ))}
      </div>
      <button onClick={() => onSubmit(v)} disabled={!canSubmit || isPending} className="btn-primary mt-2 px-3 py-1.5 text-[12px] disabled:opacity-60">
        {isPending ? "Saving…" : "Save"}
      </button>
    </div>
  );
}
