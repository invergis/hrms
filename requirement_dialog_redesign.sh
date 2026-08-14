#!/bin/bash
set -e

cat > 'apps/web/components/requirement-dialog.tsx' << 'INVERGIS_EOF'
"use client";

import { useState } from "react";
import { FormDialog, FormSection, Field, formInput, formatEnum } from "@/components/ui";
import { useVendors, useClients } from "@/hooks/use-bench-partners";
import { useEmployees } from "@/hooks/use-employees";
import { REQUIREMENT_STATUSES, REQUIREMENT_PRIORITIES, EMPLOYMENT_TYPES } from "@/hooks/use-requirements";

const WORK_MODES = ["Remote", "Hybrid", "Onsite"];

export function RequirementDialog({ title, initial, onCancel, onSave, isPending, error }: {
  title: string; initial?: any; onCancel: () => void; onSave: (v: any) => void;
  isPending?: boolean; error?: string;
}) {
  const [v, setV] = useState<any>({
    title: "", clientId: "", vendorId: "", endClient: "", recruiterId: "",
    location: "", workMode: "Remote", duration: "", positions: 1,
    primarySkill: "", skills: [], employmentType: "FULL_TIME", priority: "MEDIUM",
    experienceYears: 0, maxBillRate: 0, visaRestrictions: [], description: "",
    receivedDate: "", closingDate: "", status: "OPEN",
    ...initial,
  });

  const { data: vendors } = useVendors({ pageSize: 200, status: "ACTIVE" });
  const { data: clients } = useClients({ pageSize: 200, status: "ACTIVE" });
  const { data: employees } = useEmployees({ pageSize: 200 });

  const set = (k: string) => (e: any) =>
    setV({ ...v, [k]: e.target.type === "number" ? Number(e.target.value) : e.target.value });

  const setList = (k: string) => (e: any) =>
    setV({ ...v, [k]: e.target.value.split(",").map((x: string) => x.trim()).filter(Boolean) });

  return (
    <FormDialog
      title={title}
      subtitle="What the client needs, and the terms it can be filled on."
      onCancel={onCancel}
      footer={
        <>
          {!v.title?.trim() && (
            <span className="mr-auto self-center text-[12.5px] text-muted">A requirement title is required</span>
          )}
          <button onClick={onCancel} className="btn-secondary">Cancel</button>
          <button onClick={() => onSave(v)} disabled={isPending || !v.title?.trim()} className="btn-primary disabled:opacity-60">
            {isPending ? "Saving…" : "Save requirement"}
          </button>
        </>
      }
    >
      {error && <div className="mb-4 rounded-lg bg-bad-bg px-4 py-3 text-[13px] font-semibold text-bad">{error}</div>}

      <FormSection title="Requirement" columns={4}>
        <Field label="Requirement title" required span={2}>
          <input className={formInput} value={v.title} onChange={set("title")} placeholder="e.g. Senior React Developer" />
        </Field>
        <Field label="Technology">
          <input className={formInput} value={v.primarySkill ?? ""} onChange={set("primarySkill")} placeholder="e.g. React" />
        </Field>
        <Field label="Status">
          <select className={formInput} value={v.status} onChange={set("status")}>
            {REQUIREMENT_STATUSES.map((s) => <option key={s} value={s}>{formatEnum(s)}</option>)}
          </select>
        </Field>
      </FormSection>

      <FormSection title="Parties" columns={4}>
        <Field label="Client">
          <select className={formInput} value={v.clientId ?? ""} onChange={set("clientId")}>
            <option value="">Select…</option>
            {clients?.items.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>
        <Field label="Vendor">
          <select className={formInput} value={v.vendorId ?? ""} onChange={set("vendorId")}>
            <option value="">Select…</option>
            {vendors?.items.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
        </Field>
        <Field label="End client" hint="The client's own customer">
          <input className={formInput} value={v.endClient ?? ""} onChange={set("endClient")} />
        </Field>
        <Field label="Recruiter">
          <select className={formInput} value={v.recruiterId ?? ""} onChange={set("recruiterId")}>
            <option value="">Unassigned</option>
            {employees?.items.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
          </select>
        </Field>
      </FormSection>

      <FormSection title="Placement" columns={4}>
        <Field label="Location">
          <input className={formInput} value={v.location ?? ""} onChange={set("location")} />
        </Field>
        <Field label="Work mode">
          <select className={formInput} value={v.workMode ?? ""} onChange={set("workMode")}>
            {WORK_MODES.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
        </Field>
        <Field label="Employment type">
          <select className={formInput} value={v.employmentType} onChange={set("employmentType")}>
            {EMPLOYMENT_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </Field>
        <Field label="Duration">
          <input className={formInput} value={v.duration ?? ""} onChange={set("duration")} placeholder="e.g. 12 months" />
        </Field>
      </FormSection>

      <FormSection title="Terms" columns={4}>
        <Field label="Priority">
          <select className={formInput} value={v.priority} onChange={set("priority")}>
            {REQUIREMENT_PRIORITIES.map((p) => (
              <option key={p} value={p}>{p.charAt(0) + p.slice(1).toLowerCase()}</option>
            ))}
          </select>
        </Field>
        <Field label="Openings">
          <input type="number" min={1} className={formInput} value={v.positions} onChange={set("positions")} />
        </Field>
        <Field label="Experience" hint="Years">
          <input type="number" step="0.5" min={0} className={formInput}
            value={v.experienceYears ?? 0} onChange={set("experienceYears")} />
        </Field>
        <Field label="Max bill rate" hint="Per hour">
          <input type="number" step="0.01" min={0} className={formInput}
            value={v.maxBillRate ?? 0} onChange={set("maxBillRate")} />
        </Field>
      </FormSection>

      <FormSection title="Dates & detail" columns={4}>
        <Field label="Received date">
          <input type="date" className={formInput} value={v.receivedDate ?? ""} onChange={set("receivedDate")} />
        </Field>
        <Field label="Closing date">
          <input type="date" className={formInput} value={v.closingDate ?? ""} onChange={set("closingDate")} />
        </Field>
        <Field label="Skills" hint="Comma-separated" span={2}>
          <input className={formInput} value={(v.skills ?? []).join(", ")} onChange={setList("skills")} />
        </Field>
        <Field label="Visa restrictions" hint="Comma-separated" span={2}>
          <input className={formInput} value={(v.visaRestrictions ?? []).join(", ")} onChange={setList("visaRestrictions")}
            placeholder="e.g. USC/GC only, No H-1B transfer" />
        </Field>
        <Field label="Description" span={2}>
          <textarea rows={2} className={formInput} value={v.description ?? ""} onChange={set("description")} />
        </Field>
      </FormSection>
    </FormDialog>
  );
}
INVERGIS_EOF

echo "Recruitment Add Requirement dialog redesigned."
