"use client";

import { useState } from "react";
import { FormDialog, FormSection, Field, formInput, formatEnum } from "@/components/ui";
import { useVendors } from "@/hooks/use-bench-partners";
import { useRecruiters } from "@/hooks/use-recruiters";
import { REQUIREMENT_STATUSES, REQUIREMENT_PRIORITIES, EMPLOYMENT_TYPES } from "@/hooks/use-requirements";

const WORK_MODES = ["Remote", "Hybrid", "Onsite"];

export function RequirementDialog({ title, initial, onCancel, onSave, isPending, error, readOnly }: {
  title: string; initial?: any; onCancel: () => void; onSave: (v: any) => void;
  isPending?: boolean; error?: string; readOnly?: boolean;
}) {
  const [v, setV] = useState<any>({
    title: "", vendorId: "", endClient: "", recruiterId: "",
    location: "", workMode: "Remote", duration: "", positions: 1,
    primarySkill: "", skills: [], employmentType: "FULL_TIME", priority: "MEDIUM",
    experienceYears: "", maxBillRate: "", visaRestrictions: [], description: "",
    receivedDate: "", closingDate: "", status: "OPEN",
    ...initial,
  });

  const { data: vendors } = useVendors({ pageSize: 200, status: "ACTIVE" });
  const { data: recruiters } = useRecruiters();

  const set = (k: string) => (e: any) =>
    setV({ ...v, [k]: e.target.type === "number" ? (e.target.value === "" ? "" : Number(e.target.value)) : e.target.value });

  const setList = (k: string) => (e: any) =>
    setV({ ...v, [k]: e.target.value.split(",").map((x: string) => x.trim()).filter(Boolean) });

  return (
    <FormDialog
      variant="spacious"
      title={title}
      subtitle="What's needed, and the terms it can be filled on."
      onCancel={onCancel}
      footer={
        readOnly ? (
          <button onClick={onCancel} className="btn-secondary">Close</button>
        ) : (
          <>
            {!v.title?.trim() && (
              <span className="mr-auto self-center text-[12.5px] text-muted">A requirement title is required</span>
            )}
            <button onClick={onCancel} className="btn-secondary">Cancel</button>
            <button onClick={() => onSave(v)} disabled={isPending || !v.title?.trim()} className="btn-primary disabled:opacity-60">
              {isPending ? "Saving…" : "Save requirement"}
            </button>
          </>
        )
      }
    >
      {error && <div role="alert" className="mb-4 rounded-lg bg-bad-bg px-4 py-3 text-[13px] font-semibold text-bad">{error}</div>}

      <FormSection title="Requirement" columns={4}>
        <Field label="Requirement title" required span={2}>
          <input className={formInput} value={v.title} onChange={set("title")} placeholder="e.g. Senior React Developer" disabled={readOnly} />
        </Field>
        <Field label="Technology">
          <input className={formInput} value={v.primarySkill ?? ""} onChange={set("primarySkill")} placeholder="e.g. React" disabled={readOnly} />
        </Field>
        <Field label="Status">
          <select className={formInput} value={v.status} onChange={set("status")} disabled={readOnly}>
            {REQUIREMENT_STATUSES.map((s) => <option key={s} value={s}>{formatEnum(s)}</option>)}
          </select>
        </Field>
      </FormSection>

      <FormSection title="Parties" columns={4}>
        <Field label="Vendor">
          <select className={formInput} value={v.vendorId ?? ""} onChange={set("vendorId")} disabled={readOnly}>
            <option value="">Select…</option>
            {vendors?.items.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
        </Field>
        <Field label="End client" hint="The client's own customer">
          <input className={formInput} value={v.endClient ?? ""} onChange={set("endClient")} disabled={readOnly} />
        </Field>
        <Field label="Recruiter">
          <select className={formInput} value={v.recruiterId ?? ""} onChange={set("recruiterId")} disabled={readOnly}>
            <option value="">Unassigned</option>
            {recruiters?.map((r) => (
              <option key={r.id} value={r.id}>{r.name} — {r.role}</option>
            ))}
          </select>
        </Field>
      </FormSection>

      <FormSection title="Placement" columns={4}>
        <Field label="Location">
          <input className={formInput} value={v.location ?? ""} onChange={set("location")} disabled={readOnly} />
        </Field>
        <Field label="Work mode">
          <select className={formInput} value={v.workMode ?? ""} onChange={set("workMode")} disabled={readOnly}>
            {WORK_MODES.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
        </Field>
        <Field label="Employment type">
          <select className={formInput} value={v.employmentType} onChange={set("employmentType")} disabled={readOnly}>
            {EMPLOYMENT_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </Field>
        <Field label="Duration">
          <input className={formInput} value={v.duration ?? ""} onChange={set("duration")} placeholder="e.g. 12 months" disabled={readOnly} />
        </Field>
      </FormSection>

      <FormSection title="Terms" columns={4}>
        <Field label="Priority">
          <select className={formInput} value={v.priority} onChange={set("priority")} disabled={readOnly}>
            {REQUIREMENT_PRIORITIES.map((p) => (
              <option key={p} value={p}>{p.charAt(0) + p.slice(1).toLowerCase()}</option>
            ))}
          </select>
        </Field>
        <Field label="Openings">
          <input type="number" min={1} className={formInput} value={v.positions} onChange={set("positions")} disabled={readOnly} />
        </Field>
        <Field label="Experience" hint="Years">
          <input type="number" step="0.5" min={0} className={formInput}
            value={v.experienceYears ?? ""} onChange={set("experienceYears")} disabled={readOnly} />
        </Field>
        <Field label="Max bill rate" hint="Per hour">
          <input type="number" step="0.01" min={0} className={formInput}
            value={v.maxBillRate ?? ""} onChange={set("maxBillRate")} disabled={readOnly} />
        </Field>
      </FormSection>

      <FormSection title="Dates & detail" columns={4}>
        <Field label="Received date">
          <input type="date" className={formInput} value={v.receivedDate ?? ""} onChange={set("receivedDate")} disabled={readOnly} />
        </Field>
        <Field label="Closing date">
          <input type="date" className={formInput} value={v.closingDate ?? ""} onChange={set("closingDate")} disabled={readOnly} />
        </Field>
        <Field label="Skills" hint="Comma-separated" span={2}>
          <input className={formInput} value={(v.skills ?? []).join(", ")} onChange={setList("skills")} disabled={readOnly} />
        </Field>
        <Field label="Visa restrictions" hint="Comma-separated" span={2}>
          <input className={formInput} value={(v.visaRestrictions ?? []).join(", ")} onChange={setList("visaRestrictions")}
            placeholder="e.g. USC/GC only, No H-1B transfer" disabled={readOnly} />
        </Field>
        <Field label="Description" span={4}>
          <textarea rows={5} className={`${formInput} resize-y`} value={v.description ?? ""} onChange={set("description")} disabled={readOnly} />
        </Field>
      </FormSection>
    </FormDialog>
  );
}
