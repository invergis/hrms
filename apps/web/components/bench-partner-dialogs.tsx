"use client";

import { useState } from "react";
import { DialogShell, formatEnum } from "@/components/ui";
import { useVendors, useClients } from "@/hooks/use-bench-partners";

const inputClass = "mt-1 w-full rounded-[7px] border border-[#d5dce6] bg-white px-[9px] py-2 text-[#263449]";
const labelClass = "text-[12px] font-semibold text-[#526176]";
const PARTNER_STATUSES = ["ACTIVE", "INACTIVE", "BLACKLISTED"];
const REQ_STATUSES = ["OPEN", "SUBMITTED", "ON_HOLD", "FILLED", "CLOSED", "CANCELLED"];
const WORK_MODES = ["Remote", "Hybrid", "Onsite"];

function Field({ label, children, wide }: { label: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <label className={`${labelClass} ${wide ? "md:col-span-2" : ""}`}>
      {label}
      {children}
    </label>
  );
}

export function VendorDialog({ title, initial, onCancel, onSave, isPending, error }: {
  title: string; initial?: any; onCancel: () => void; onSave: (v: any) => void; isPending?: boolean; error?: string;
}) {
  const [v, setV] = useState<any>({
    name: "", contactName: "", email: "", phone: "", website: "", address: "",
    city: "", state: "", country: "USA", taxId: "", paymentTerms: "Net 30",
    isPrimeVendor: false, status: "ACTIVE", notes: "",
    vendorType: "Prime", agreementStart: "", agreementEnd: "", preferredTechnologies: [], ...initial,
  });
  const set = (k: string) => (e: any) =>
    setV({ ...v, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  return (
    <DialogShell
      title={title}
      onCancel={onCancel}
      wide
      footer={
        <>
          <button onClick={onCancel} className="btn-secondary">Cancel</button>
          <button onClick={() => onSave(v)} disabled={isPending || !v.name.trim()} className="btn-primary disabled:opacity-60">
            {isPending ? "Saving…" : "Save vendor"}
          </button>
        </>
      }
    >
      {error && <div className="mb-3 rounded-lg bg-bad-bg px-3 py-2.5 text-[13px] font-semibold text-bad">{error}</div>}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Field label="VENDOR NAME"><input className={inputClass} value={v.name} onChange={set("name")} /></Field>
        <Field label="CONTACT NAME"><input className={inputClass} value={v.contactName ?? ""} onChange={set("contactName")} /></Field>
        <Field label="EMAIL"><input type="email" className={inputClass} value={v.email ?? ""} onChange={set("email")} /></Field>
        <Field label="PHONE"><input className={inputClass} value={v.phone ?? ""} onChange={set("phone")} /></Field>
        <Field label="WEBSITE"><input className={inputClass} value={v.website ?? ""} onChange={set("website")} /></Field>
        <Field label="TAX ID"><input className={inputClass} value={v.taxId ?? ""} onChange={set("taxId")} /></Field>
        <Field label="ADDRESS" wide><input className={inputClass} value={v.address ?? ""} onChange={set("address")} /></Field>
        <Field label="CITY"><input className={inputClass} value={v.city ?? ""} onChange={set("city")} /></Field>
        <Field label="STATE"><input className={inputClass} value={v.state ?? ""} onChange={set("state")} /></Field>
        <Field label="COUNTRY"><input className={inputClass} value={v.country ?? ""} onChange={set("country")} /></Field>
        <Field label="PAYMENT TERMS"><input className={inputClass} value={v.paymentTerms ?? ""} onChange={set("paymentTerms")} /></Field>
        <Field label="VENDOR TYPE">
          <select className={inputClass} value={v.vendorType ?? ""} onChange={set("vendorType")}>
            {["Prime", "Sub", "Implementation Partner", "Direct"].map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </Field>
        <Field label="AGREEMENT START"><input type="date" className={inputClass} value={v.agreementStart ?? ""} onChange={set("agreementStart")} /></Field>
        <Field label="AGREEMENT END"><input type="date" className={inputClass} value={v.agreementEnd ?? ""} onChange={set("agreementEnd")} /></Field>
        <Field label="PREFERRED TECHNOLOGIES (comma-separated)" wide>
          <input className={inputClass} value={(v.preferredTechnologies ?? []).join(", ")}
            onChange={(e) => setV({ ...v, preferredTechnologies: e.target.value.split(",").map((x: string) => x.trim()).filter(Boolean) })} />
        </Field>
        <Field label="STATUS">
          <select className={inputClass} value={v.status} onChange={set("status")}>
            {PARTNER_STATUSES.map((s) => <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>)}
          </select>
        </Field>
        <label className="mt-6 flex items-center gap-2 text-[13px]">
          <input type="checkbox" checked={!!v.isPrimeVendor} onChange={set("isPrimeVendor")} />
          Prime vendor (direct client relationship)
        </label>
        <Field label="NOTES" wide><textarea rows={2} className={inputClass} value={v.notes ?? ""} onChange={set("notes")} /></Field>
      </div>
    </DialogShell>
  );
}

export function ClientDialog({ title, initial, onCancel, onSave, isPending, error }: {
  title: string; initial?: any; onCancel: () => void; onSave: (v: any) => void; isPending?: boolean; error?: string;
}) {
  const [v, setV] = useState<any>({
    name: "", industry: "", contactName: "", email: "", phone: "", website: "",
    address: "", city: "", state: "", country: "USA", status: "ACTIVE", notes: "",
    endClient: "", hiringManager: "", billingAddress: "", ...initial,
  });
  const set = (k: string) => (e: any) => setV({ ...v, [k]: e.target.value });

  return (
    <DialogShell
      title={title}
      onCancel={onCancel}
      wide
      footer={
        <>
          <button onClick={onCancel} className="btn-secondary">Cancel</button>
          <button onClick={() => onSave(v)} disabled={isPending || !v.name.trim()} className="btn-primary disabled:opacity-60">
            {isPending ? "Saving…" : "Save client"}
          </button>
        </>
      }
    >
      {error && <div className="mb-3 rounded-lg bg-bad-bg px-3 py-2.5 text-[13px] font-semibold text-bad">{error}</div>}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Field label="CLIENT NAME"><input className={inputClass} value={v.name} onChange={set("name")} /></Field>
        <Field label="END CLIENT"><input className={inputClass} value={v.endClient ?? ""} onChange={set("endClient")} placeholder="Client's own customer" /></Field>
        <Field label="INDUSTRY"><input className={inputClass} value={v.industry ?? ""} onChange={set("industry")} /></Field>
        <Field label="HIRING MANAGER"><input className={inputClass} value={v.hiringManager ?? ""} onChange={set("hiringManager")} /></Field>
        <Field label="BILLING ADDRESS" wide><input className={inputClass} value={v.billingAddress ?? ""} onChange={set("billingAddress")} /></Field>
        <Field label="CONTACT NAME"><input className={inputClass} value={v.contactName ?? ""} onChange={set("contactName")} /></Field>
        <Field label="EMAIL"><input type="email" className={inputClass} value={v.email ?? ""} onChange={set("email")} /></Field>
        <Field label="PHONE"><input className={inputClass} value={v.phone ?? ""} onChange={set("phone")} /></Field>
        <Field label="WEBSITE"><input className={inputClass} value={v.website ?? ""} onChange={set("website")} /></Field>
        <Field label="ADDRESS" wide><input className={inputClass} value={v.address ?? ""} onChange={set("address")} /></Field>
        <Field label="CITY"><input className={inputClass} value={v.city ?? ""} onChange={set("city")} /></Field>
        <Field label="STATE"><input className={inputClass} value={v.state ?? ""} onChange={set("state")} /></Field>
        <Field label="COUNTRY"><input className={inputClass} value={v.country ?? ""} onChange={set("country")} /></Field>
        <Field label="STATUS">
          <select className={inputClass} value={v.status} onChange={set("status")}>
            {PARTNER_STATUSES.map((s) => <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>)}
          </select>
        </Field>
        <Field label="NOTES" wide><textarea rows={2} className={inputClass} value={v.notes ?? ""} onChange={set("notes")} /></Field>
      </div>
    </DialogShell>
  );
}

export function RequirementDialog({ title, initial, onCancel, onSave, isPending, error }: {
  title: string; initial?: any; onCancel: () => void; onSave: (v: any) => void; isPending?: boolean; error?: string;
}) {
  const [v, setV] = useState<any>({
    title: "", clientId: "", vendorId: "", location: "", workMode: "Remote", duration: "",
    positions: 1, primarySkill: "", skills: [], experienceYears: 0, maxBillRate: 0,
    visaRestrictions: [], description: "", receivedDate: "", closingDate: "", status: "OPEN", ...initial,
  });
  const { data: vendors } = useVendors({ pageSize: 200, status: "ACTIVE" });
  const { data: clients } = useClients({ pageSize: 200, status: "ACTIVE" });
  const set = (k: string) => (e: any) =>
    setV({ ...v, [k]: e.target.type === "number" ? Number(e.target.value) : e.target.value });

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
        <Field label="JOB TITLE" wide><input className={inputClass} value={v.title} onChange={set("title")} placeholder="e.g. Senior React Developer" /></Field>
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
        <Field label="LOCATION"><input className={inputClass} value={v.location ?? ""} onChange={set("location")} /></Field>
        <Field label="WORK MODE">
          <select className={inputClass} value={v.workMode ?? ""} onChange={set("workMode")}>
            {WORK_MODES.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
        </Field>
        <Field label="DURATION"><input className={inputClass} value={v.duration ?? ""} onChange={set("duration")} placeholder="e.g. 12 months" /></Field>
        <Field label="POSITIONS"><input type="number" min={1} className={inputClass} value={v.positions} onChange={set("positions")} /></Field>
        <Field label="PRIMARY SKILL"><input className={inputClass} value={v.primarySkill ?? ""} onChange={set("primarySkill")} /></Field>
        <Field label="EXPERIENCE (YEARS)"><input type="number" step="0.5" min={0} className={inputClass} value={v.experienceYears ?? 0} onChange={set("experienceYears")} /></Field>
        <Field label="MAX BILL RATE"><input type="number" step="0.01" min={0} className={inputClass} value={v.maxBillRate ?? 0} onChange={set("maxBillRate")} /></Field>
        <Field label="STATUS">
          <select className={inputClass} value={v.status} onChange={set("status")}>
            {REQ_STATUSES.map((s) => <option key={s} value={s}>{formatEnum(s)}</option>)}
          </select>
        </Field>
        <Field label="RECEIVED DATE"><input type="date" className={inputClass} value={v.receivedDate ?? ""} onChange={set("receivedDate")} /></Field>
        <Field label="CLOSING DATE"><input type="date" className={inputClass} value={v.closingDate ?? ""} onChange={set("closingDate")} /></Field>
        <Field label="SKILLS (comma-separated)" wide>
          <input className={inputClass} value={(v.skills ?? []).join(", ")}
            onChange={(e) => setV({ ...v, skills: e.target.value.split(",").map((x: string) => x.trim()).filter(Boolean) })} />
        </Field>
        <Field label="VISA RESTRICTIONS (comma-separated)" wide>
          <input className={inputClass} value={(v.visaRestrictions ?? []).join(", ")}
            onChange={(e) => setV({ ...v, visaRestrictions: e.target.value.split(",").map((x: string) => x.trim()).filter(Boolean) })}
            placeholder="e.g. No H-1B transfer, USC/GC only" />
        </Field>
        <Field label="DESCRIPTION" wide><textarea rows={3} className={inputClass} value={v.description ?? ""} onChange={set("description")} /></Field>
      </div>
    </DialogShell>
  );
}
