"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useCandidate, useEducation, useExperience, useCertifications } from "@/hooks/use-recruitment";
import { PageHeader, Panel, StatusPill, formInput } from "@/components/ui";
import {
  IconArrowLeft, IconUser, IconBriefcase, IconFileText, IconDollar,
  IconTrendingUp, IconCalendar, IconChart, IconPlus,
} from "@/components/icons";

const money = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n || 0);
const date = (v?: string | null) =>
  v ? new Date(v).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "—";
const year = (v?: string | null) => (v ? new Date(v).getFullYear() : "?");

const TABS = ["Overview", "Experience", "Education", "History"] as const;
type Tab = (typeof TABS)[number];

export default function CandidateProfilePage() {
  const { id } = useParams<{ id: string }>();
  const { data: c, isLoading } = useCandidate(id);
  const education = useEducation(id);
  const experience = useExperience(id);
  const certifications = useCertifications(id);

  const [tab, setTab] = useState<Tab>("Overview");
  const [showEdu, setShowEdu] = useState(false);
  const [showExp, setShowExp] = useState(false);
  const [showCert, setShowCert] = useState(false);

  if (isLoading || !c) return <div className="py-12 text-center text-muted">Loading…</div>;

  return (
    <div>
      <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-[14px]">
          <Link href="/recruitment/candidates" className="flex items-center gap-1.5 font-semibold text-ink no-underline hover:text-blue">
            <IconArrowLeft /> Candidates
          </Link>
          <span className="text-muted">/</span>
          <span className="text-muted">Candidate details</span>
        </div>
        {c.requirement && (
          <Link href="/recruitment/requirements" className="btn-secondary">
            <IconBriefcase size={15} /> {c.requirement.title}
          </Link>
        )}
      </header>

      {/* Hero */}
      <div className="panel mb-5 p-6">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="flex items-center gap-5">
            <span className="grid h-[88px] w-[88px] shrink-0 place-items-center rounded-full bg-blue-soft text-[26px] font-bold text-blue">
              {c.initials}
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="m-0 text-[25px] font-bold tracking-[-.7px]">{c.name}</h1>
                <StatusPill status={c.stage} />
                {c.rating && <span className="text-[14px] text-warn">{"★".repeat(c.rating)}</span>}
              </div>
              <p className="mt-1 text-[14px] text-muted">
                {c.currentTitle || "—"}{c.currentEmployer ? ` at ${c.currentEmployer}` : ""}
              </p>
              <div className="mt-3 flex flex-wrap gap-4 text-[13px] text-muted">
                <span className="font-mono">{c.candidateCode}</span>
                {c.source && <span className="inline-flex items-center gap-1.5"><IconChart size={15} /> {c.source}</span>}
                {c.appliedDate && (
                  <span className="inline-flex items-center gap-1.5"><IconCalendar size={15} /> Applied {date(c.appliedDate)}</span>
                )}
                {c.recruiter?.name && (
                  <span className="inline-flex items-center gap-1.5"><IconUser size={15} /> {c.recruiter.name}</span>
                )}
              </div>
            </div>
          </div>

          <div className="grid gap-2 text-[13.5px]">
            {c.email && <ContactRow value={c.email} href={`mailto:${c.email}`} />}
            {c.phone && <ContactRow value={c.phone} href={`tel:${c.phone}`} />}
            {c.location && <ContactRow value={c.location} />}
            <div className="flex gap-2">
              {c.linkedinUrl && <ExternalLink href={c.linkedinUrl} label="LinkedIn" />}
              {c.portfolioUrl && <ExternalLink href={c.portfolioUrl} label="Portfolio" />}
            </div>
          </div>
        </div>
      </div>

      {/* Headline figures */}
      <section className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Experience" tone="blue" icon={<IconChart size={20} />}
          value={c.yearsExperience ? `${Number(c.yearsExperience)} yrs` : "—"} note="Total" />
        <Stat label="Current salary" tone="slate" icon={<IconDollar size={20} />}
          value={Number(c.currentSalary) > 0 ? money(Number(c.currentSalary)) : "—"} note="Present package" />
        <Stat label="Expected salary" tone="green" icon={<IconTrendingUp size={20} />}
          value={Number(c.expectedSalary) > 0 ? money(Number(c.expectedSalary)) : "—"} note="Asking" />
        <Stat label="Notice period" tone="amber" icon={<IconCalendar size={20} />}
          value={c.noticePeriod || "—"} note="Availability" />
      </section>

      {/* Tabs */}
      <div className="mb-5 flex flex-wrap gap-1 border-b border-line">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`cursor-pointer border-0 border-b-2 bg-transparent px-4 py-3 text-[14px] transition-colors ${
              tab === t ? "border-blue font-semibold text-blue" : "border-transparent text-muted hover:text-ink"
            }`}
          >
            {t}
            {t === "Experience" && c.experience?.length ? ` (${c.experience.length})` : ""}
            {t === "Education" && c.education?.length ? ` (${c.education.length})` : ""}
          </button>
        ))}
      </div>

      {tab === "Overview" && (
        <div className="grid gap-4 lg:grid-cols-3">
          <Panel title="Application">
            <div className="px-5 pb-5">
              <Row label="Requirement" value={c.requirement?.title} />
              <Row label="Stage" value={c.stage} />
              <Row label="Source" value={c.source} />
              <Row label="Recruiter" value={c.recruiter?.name} />
              <Row label="Applied" value={date(c.appliedDate)} />
              {c.rejectedReason && <Row label="Rejected because" value={c.rejectedReason} />}
            </div>
          </Panel>

          <Panel title="Work authorization">
            <div className="px-5 pb-5">
              <Row label="Visa status" value={c.visaStatus} />
              <Row
                label="Authorized"
                value={c.workAuthorized === null ? null : c.workAuthorized ? "Yes — no sponsorship needed" : "No — sponsorship required"}
              />
              <Row label="Location" value={c.location} />
              <Row label="Notice period" value={c.noticePeriod} />
            </div>
          </Panel>

          <Panel title="Skills & tags">
            <div className="px-5 pb-5">
              <div className="mb-3">
                <div className="mb-1.5 text-[11px] font-bold uppercase tracking-[.3px] text-muted">Skills</div>
                {c.skills?.length ? (
                  <div className="flex flex-wrap gap-1.5">
                    {c.skills.map((s: string) => (
                      <span key={s} className="rounded-full bg-blue-soft px-2.5 py-1 text-[12px] font-semibold text-[#125B92]">{s}</span>
                    ))}
                  </div>
                ) : <p className="text-[12.5px] text-muted">None listed</p>}
              </div>
              <div>
                <div className="mb-1.5 text-[11px] font-bold uppercase tracking-[.3px] text-muted">Tags</div>
                {c.tags?.length ? (
                  <div className="flex flex-wrap gap-1.5">
                    {c.tags.map((t: string) => <span key={t} className="status-neutral">{t}</span>)}
                  </div>
                ) : <p className="text-[12.5px] text-muted">None listed</p>}
              </div>
            </div>
          </Panel>

          {c.notes && (
            <Panel title="Notes" className="lg:col-span-3">
              <p className="px-5 pb-5 text-[13.5px] leading-relaxed text-[#334966]">{c.notes}</p>
            </Panel>
          )}
        </div>
      )}

      {tab === "Experience" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Panel
            title="Work history"
            subtitle={`${c.experience?.length ?? 0} role(s)`}
            action={
              <button onClick={() => setShowExp(!showExp)} className="icon-btn">
                {showExp ? "Cancel" : <><IconPlus size={13} /> Add</>}
              </button>
            }
          >
            <div className="px-5 pb-5">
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
              {c.experience?.length ? (
                <div className="relative border-l-2 border-line pl-5">
                  {c.experience.map((e: any) => (
                    <div key={e.id} className="relative pb-4 last:pb-0">
                      <span className="absolute -left-[26px] top-1.5 h-2.5 w-2.5 rounded-full bg-blue" />
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="text-[13.5px] font-semibold">{e.title}</div>
                          <div className="text-[12.5px] text-muted">
                            {e.company}
                            {e.location ? ` · ${e.location}` : ""}
                          </div>
                          <div className="mt-0.5 text-[12px] text-muted">
                            {year(e.startDate)} – {e.isCurrent ? "Present" : year(e.endDate)}
                          </div>
                          {e.description && <p className="mt-1 text-[12.5px] text-[#526176]">{e.description}</p>}
                        </div>
                        <button onClick={() => experience.remove.mutate(e.id)} className="icon-btn-danger shrink-0">Remove</button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : !showExp && <p className="py-4 text-center text-[12.5px] text-muted">No work history recorded.</p>}
            </div>
          </Panel>

          <Panel
            title="Certifications"
            subtitle={`${c.certifications?.length ?? 0} on file`}
            action={
              <button onClick={() => setShowCert(!showCert)} className="icon-btn">
                {showCert ? "Cancel" : <><IconPlus size={13} /> Add</>}
              </button>
            }
          >
            <div className="px-5 pb-5">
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
                <div key={cert.id} className="flex items-start justify-between gap-3 border-b border-[#eef1f6] py-2.5 last:border-0">
                  <div>
                    <div className="text-[13.5px] font-semibold">{cert.name}</div>
                    <div className="text-[12px] text-muted">
                      {cert.issuer ?? ""}
                      {cert.issuedDate ? ` · Issued ${date(cert.issuedDate)}` : ""}
                      {cert.expiryDate ? ` · Expires ${date(cert.expiryDate)}` : ""}
                    </div>
                  </div>
                  <button onClick={() => certifications.remove.mutate(cert.id)} className="icon-btn-danger shrink-0">Remove</button>
                </div>
              )) : !showCert && <p className="py-4 text-center text-[12.5px] text-muted">No certifications recorded.</p>}
            </div>
          </Panel>
        </div>
      )}

      {tab === "Education" && (
        <Panel
          title="Education"
          subtitle={`${c.education?.length ?? 0} qualification(s)`}
          action={
            <button onClick={() => setShowEdu(!showEdu)} className="icon-btn">
              {showEdu ? "Cancel" : <><IconPlus size={13} /> Add</>}
            </button>
          }
        >
          <div className="px-5 pb-5">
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
            {c.education?.length ? (
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {c.education.map((e: any) => (
                  <div key={e.id} className="rounded-[10px] border border-line/70 p-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[13.5px] font-semibold">{e.degree || "Qualification"}</div>
                        <div className="text-[12.5px] text-muted">{e.institution}</div>
                        <div className="mt-1 text-[12px] text-muted">
                          {e.fieldOfStudy ?? ""}
                          {e.startYear || e.endYear ? ` · ${e.startYear ?? "?"} – ${e.endYear ?? "?"}` : ""}
                          {e.grade ? ` · ${e.grade}` : ""}
                        </div>
                      </div>
                      <button onClick={() => education.remove.mutate(e.id)} className="icon-btn-danger shrink-0">×</button>
                    </div>
                  </div>
                ))}
              </div>
            ) : !showEdu && <p className="py-4 text-center text-[12.5px] text-muted">No education recorded.</p>}
          </div>
        </Panel>
      )}

      {tab === "History" && (
        <Panel title="Pipeline history" subtitle={`${c.stageHistory?.length ?? 0} event(s)`}>
          <div className="px-5 pb-5">
            {c.stageHistory?.length ? (
              <div className="relative border-l-2 border-line pl-6">
                {c.stageHistory.map((h: any, i: number) => (
                  <div key={h.id} className="relative pb-4 last:pb-0">
                    <span className={`absolute -left-[31px] top-1 h-3 w-3 rounded-full ${i === 0 ? "bg-blue" : "bg-[#c9d5e6]"}`} />
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <strong className="text-[13.5px]">
                        {h.fromStage ? `${h.fromStage} → ` : ""}{h.toStage}
                      </strong>
                      <span className="text-[12px] text-muted">
                        {new Date(h.createdAt).toLocaleString("en-US", {
                          month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit",
                        })}
                      </span>
                    </div>
                    {h.note && <p className="mt-0.5 text-[13px] text-[#526176]">{h.note}</p>}
                  </div>
                ))}
              </div>
            ) : <p className="py-6 text-center text-[12.5px] text-muted">No pipeline history yet.</p>}
          </div>
        </Panel>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------

function ContactRow({ value, href }: { value: string; href?: string }) {
  const content = <span className="text-[#334966]">{value}</span>;
  return href
    ? <a href={href} className="no-underline hover:text-blue">{content}</a>
    : <span>{content}</span>;
}

function ExternalLink({ href, label }: { href: string; label: string }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="icon-btn no-underline">
      {label} ↗
    </a>
  );
}

function Stat({ label, value, note, icon, tone }: {
  label: string; value: string; note: string;
  icon: React.ReactNode; tone: "blue" | "green" | "amber" | "slate";
}) {
  const tones = {
    blue: "bg-blue-soft text-blue",
    green: "bg-good-bg text-good",
    amber: "bg-warn-bg text-warn",
    slate: "bg-[#eef2f7] text-muted",
  };
  return (
    <div className="panel p-5">
      <div className="flex items-start gap-3.5">
        <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-[12px] ${tones[tone]}`}>{icon}</span>
        <div className="min-w-0">
          <div className="text-[13px] font-semibold text-muted">{label}</div>
          <div className="mt-1 truncate text-[20px] font-bold leading-tight tracking-[-.4px]">{value}</div>
          <div className="mt-1 text-[12px] text-muted">{note}</div>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value?: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[128px_1fr] gap-3 py-[7px] text-[13.5px]">
      <span className="text-muted">{label}</span>
      <span className="font-medium text-ink">{value || "—"}</span>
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
    <div className="mb-4 rounded-[10px] border border-line bg-[#f9fbfd] p-3.5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {fields.map((f) => (
          <label key={f.key} className="block">
            <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[.3px] text-[#526176]">
              {f.label}{f.required && <span className="ml-0.5 text-bad">*</span>}
            </span>
            <input
              type={f.type ?? "text"}
              className={formInput}
              value={v[f.key] ?? ""}
              onChange={(e) => setV({ ...v, [f.key]: f.type === "number" ? Number(e.target.value) : e.target.value })}
            />
          </label>
        ))}
      </div>
      <button onClick={() => onSubmit(v)} disabled={!canSubmit || isPending} className="btn-primary mt-3 disabled:opacity-60">
        {isPending ? "Saving…" : "Save"}
      </button>
    </div>
  );
}
