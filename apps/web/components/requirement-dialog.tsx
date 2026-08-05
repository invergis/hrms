"use client";

import { useState } from "react";
import { DialogShell, formatEnum } from "@/components/ui";
import { useVendors, useClients } from "@/hooks/use-bench-partners";
import { useEmployees } from "@/hooks/use-employees";
import { REQUIREMENT_STATUSES, REQUIREMENT_PRIORITIES, EMPLOYMENT_TYPES } from "@/hooks/use-requirements";

const inputClass = "mt-1 w-full rounded-[7px] border border-[#d5dce6] bg-white px-[9px] py-2 text-[#263449]";
const labelClass = "text-[12px] font-semibold text-[#526176]";
const WORK_MODES = ["Remote", "Hybrid", "Onsite"];

function Field({ label, children, wide }: { label: string; children: React.ReactNode; wide?: boolean }) {
  return <label className={`${labelClass} ${wide ? "md:col-span-2" : ""}`}>{label}{children}</label>;
}

export function RequirementDialog({ title, initial, onCancel, onSave, isPending, error }: {
  title: string; initial?: any; onCancel: () => void; onSave: (v: any) => void; isPending?: boolean; error?: string;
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
    <DialogShell
      title={title}
      onCancel={onCancel}
      wide
      footer={
        <>
          <button onClick={onCancel} className="btn-secondary">Cancel</button>
          <button onClick={() => onSave(v)} disabled={isPending || !v.title.trim()} className="btn-primary disabled:opacity-60">
            {isPending ? "Saving…" : "Save requirement"}
          </button>
        </>
      }
    >
      {error && <div className="mb-3 rounded-lg bg-bad-bg px-3 py-2.5 text-[13px] font-semibold text-bad">{error}</div>}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Field label="REQUIREMENT TITLE" wide>
          <input className={inputClass} value={v.title} onChange={set("title")} placeholder="e.g. Senior React Developer" />
        </Field>
        <Field label="CLIENT">
          <select className={inputClass} value={v.clientId ?? ""} onChange={set("clientId")}>
            <option value="">Select…</option>
            {clients?.items.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>
        <Field label="VENDOR">
          <select className={inputClass} value={v.vendorId ?? ""} onChange={set("vendorId")}>
            <option value="">Select…</option>
            {vendors?.items.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
        </Field>
        <Field label="END CLIENT">
          <input className={inputClass} value={v.endClient ?? ""} onChange={set("endClient")} placeholder="Client's own customer" />
        </Field>
        <Field label="RECRUITER">
          <select className={inputClass} value={v.recruiterId ?? ""} onChange={set("recruiterId")}>
            <option value="">Unassigned</option>
            {employees?.items.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
          </select>
        </Field>
        <Field label="TECHNOLOGY">
          <input className={inputClass} value={v.primarySkill ?? ""} onChange={set("primarySkill")} placeholder="e.g. React" />
        </Field>
        <Field label="LOCATION">
          <input className={inputClass} value={v.location ?? ""} onChange={set("location")} />
        </Field>
        <Field label="WORK MODE">
          <select className={inputClass} value={v.workMode ?? ""} onChange={set("workMode")}>
            {WORK_MODES.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
        </Field>
        <Field label="EMPLOYMENT TYPE">
          <select className={inputClass} value={v.employmentType} onChange={set("employmentType")}>
            {EMPLOYMENT_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </Field>
        <Field label="PRIORITY">
          <select className={inputClass} value={v.priority} onChange={set("priority")}>
            {REQUIREMENT_PRIORITIES.map((p) => <option key={p} value={p}>{p.charAt(0) + p.slice(1).toLowerCase()}</option>)}
          </select>
        </Field>
        <Field label="OPENINGS">
          <input type="number" min={1} className={inputClass} value={v.positions} onChange={set("positions")} />
        </Field>
        <Field label="STATUS">
          <select className={inputClass} value={v.status} onChange={set("status")}>
            {REQUIREMENT_STATUSES.map((s) => <option key={s} value={s}>{formatEnum(s)}</option>)}
          </select>
        </Field>
        <Field label="DURATION">
          <input className={inputClass} value={v.duration ?? ""} onChange={set("duration")} placeholder="e.g. 12 months" />
        </Field>
        <Field label="EXPERIENCE (YEARS)">
          <input type="number" step="0.5" min={0} className={inputClass} value={v.experienceYears ?? 0} onChange={set("experienceYears")} />
        </Field>
        <Field label="MAX BILL RATE (/hr)">
          <input type="number" step="0.01" min={0} className={inputClass} value={v.maxBillRate ?? 0} onChange={set("maxBillRate")} />
        </Field>
        <Field label="RECEIVED DATE">
          <input type="date" className={inputClass} value={v.receivedDate ?? ""} onChange={set("receivedDate")} />
        </Field>
        <Field label="CLOSING DATE">
          <input type="date" className={inputClass} value={v.closingDate ?? ""} onChange={set("closingDate")} />
        </Field>
        <Field label="SKILLS (comma-separated)" wide>
          <input className={inputClass} value={(v.skills ?? []).join(", ")} onChange={setList("skills")} />
        </Field>
        <Field label="VISA RESTRICTIONS (comma-separated)" wide>
          <input className={inputClass} value={(v.visaRestrictions ?? []).join(", ")} onChange={setList("visaRestrictions")}
            placeholder="e.g. USC/GC only, No H-1B transfer" />
        </Field>
        <Field label="DESCRIPTION" wide>
          <textarea rows={3} className={inputClass} value={v.description ?? ""} onChange={set("description")} />
        </Field>
      </div>
    </DialogShell>
  );
}
