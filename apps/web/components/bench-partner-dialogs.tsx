"use client";

import { useState } from "react";
import { FormDialog, FormSection, Field, formInput, formCheckboxRow, formatEnum } from "@/components/ui";
import { useVendors, useClients } from "@/hooks/use-bench-partners";

const PARTNER_STATUSES = ["ACTIVE", "INACTIVE", "BLACKLISTED"];
const REQ_STATUSES = ["OPEN", "SUBMITTED", "ON_HOLD", "FILLED", "CLOSED", "CANCELLED"];
const WORK_MODES = ["Remote", "Hybrid", "Onsite"];
const VENDOR_TYPES = ["Prime", "Sub", "Implementation Partner", "Direct"];

/** Comma-separated text into a string array, used by skills and technology fields. */
const toList = (value: string) => value.split(",").map((x) => x.trim()).filter(Boolean);

// ---------------------------------------------------------------- Vendor

export function VendorDialog({ title, initial, onCancel, onSave, isPending, error }: {
  title: string; initial?: any; onCancel: () => void; onSave: (v: any) => void;
  isPending?: boolean; error?: string;
}) {
  const [v, setV] = useState<any>({
    name: "", contactName: "", email: "", phone: "", website: "", address: "",
    city: "", state: "", country: "USA", taxId: "", paymentTerms: "Net 30",
    isPrimeVendor: false, status: "ACTIVE", notes: "",
    vendorType: "Prime", agreementStart: "", agreementEnd: "", preferredTechnologies: [],
    ...initial,
  });

  const set = (k: string) => (e: any) =>
    setV({ ...v, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  return (
    <FormDialog
      title={title}
      subtitle="Vendor details, agreement terms and contact information."
      onCancel={onCancel}
      footer={
        <>
          {!v.name?.trim() && (
            <span className="mr-auto self-center text-[12.5px] text-muted">A vendor name is required</span>
          )}
          <button onClick={onCancel} className="btn-secondary">Cancel</button>
          <button onClick={() => onSave(v)} disabled={isPending || !v.name?.trim()} className="btn-primary disabled:opacity-60">
            {isPending ? "Saving…" : "Save vendor"}
          </button>
        </>
      }
    >
      {error && <div className="mb-5 rounded-lg bg-bad-bg px-4 py-3 text-[13px] font-semibold text-bad">{error}</div>}

      <FormSection title="Company" columns={4}>
        <Field label="Vendor name" required>
          <input className={formInput} value={v.name} onChange={set("name")} />
        </Field>
        <Field label="Vendor type">
          <select className={formInput} value={v.vendorType ?? ""} onChange={set("vendorType")}>
            {VENDOR_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </Field>
        <Field label="Tax ID">
          <input className={formInput} value={v.taxId ?? ""} onChange={set("taxId")} />
        </Field>
        <Field label="Status">
          <select className={formInput} value={v.status} onChange={set("status")}>
            {PARTNER_STATUSES.map((s) => <option key={s} value={s}>{formatEnum(s)}</option>)}
          </select>
        </Field>
      </FormSection>

      <FormSection title="Contact" columns={4}>
        <Field label="Contact name">
          <input className={formInput} value={v.contactName ?? ""} onChange={set("contactName")} />
        </Field>
        <Field label="Email">
          <input type="email" className={formInput} value={v.email ?? ""} onChange={set("email")} />
        </Field>
        <Field label="Phone">
          <input className={formInput} value={v.phone ?? ""} onChange={set("phone")} />
        </Field>
        <Field label="Website">
          <input className={formInput} value={v.website ?? ""} onChange={set("website")} />
        </Field>
      </FormSection>

      <FormSection title="Address" columns={4}>
        <Field label="Street address">
          <input className={formInput} value={v.address ?? ""} onChange={set("address")} />
        </Field>
        <Field label="City">
          <input className={formInput} value={v.city ?? ""} onChange={set("city")} />
        </Field>
        <Field label="State">
          <input className={formInput} value={v.state ?? ""} onChange={set("state")} />
        </Field>
        <Field label="Country">
          <input className={formInput} value={v.country ?? ""} onChange={set("country")} />
        </Field>
      </FormSection>

      <FormSection title="Agreement" columns={4}>
        <Field label="Payment terms">
          <input className={formInput} value={v.paymentTerms ?? ""} onChange={set("paymentTerms")} />
        </Field>
        <Field label="Agreement start">
          <input type="date" className={formInput} value={v.agreementStart ?? ""} onChange={set("agreementStart")} />
        </Field>
        <Field label="Agreement end">
          <input type="date" className={formInput} value={v.agreementEnd ?? ""} onChange={set("agreementEnd")} />
        </Field>
        <Field label="Prime vendor">
          <span className={formCheckboxRow}>
            <input type="checkbox" checked={!!v.isPrimeVendor} onChange={set("isPrimeVendor")} />
            Direct client relationship
          </span>
        </Field>
      </FormSection>

      <FormSection title="Additional" columns={2}>
        <Field label="Preferred technologies" hint="Comma-separated">
          <input
            className={formInput}
            value={(v.preferredTechnologies ?? []).join(", ")}
            onChange={(e) => setV({ ...v, preferredTechnologies: toList(e.target.value) })}
            placeholder="e.g. React, Java, AWS"
          />
        </Field>
        <Field label="Notes">
          <textarea rows={2} className={formInput} value={v.notes ?? ""} onChange={set("notes")} />
        </Field>
      </FormSection>
    </FormDialog>
  );
}

// ---------------------------------------------------------------- Client

export function ClientDialog({ title, initial, onCancel, onSave, isPending, error }: {
  title: string; initial?: any; onCancel: () => void; onSave: (v: any) => void;
  isPending?: boolean; error?: string;
}) {
  const [v, setV] = useState<any>({
    name: "", industry: "", contactName: "", email: "", phone: "", website: "",
    address: "", city: "", state: "", country: "USA", status: "ACTIVE", notes: "",
    endClient: "", hiringManager: "", billingAddress: "",
    ...initial,
  });

  const set = (k: string) => (e: any) => setV({ ...v, [k]: e.target.value });

  return (
    <FormDialog
      title={title}
      subtitle="Client account, hiring contacts and billing details."
      onCancel={onCancel}
      footer={
        <>
          {!v.name?.trim() && (
            <span className="mr-auto self-center text-[12.5px] text-muted">A client name is required</span>
          )}
          <button onClick={onCancel} className="btn-secondary">Cancel</button>
          <button onClick={() => onSave(v)} disabled={isPending || !v.name?.trim()} className="btn-primary disabled:opacity-60">
            {isPending ? "Saving…" : "Save client"}
          </button>
        </>
      }
    >
      {error && <div className="mb-5 rounded-lg bg-bad-bg px-4 py-3 text-[13px] font-semibold text-bad">{error}</div>}

      <FormSection title="Account" columns={4}>
        <Field label="Client name" required>
          <input className={formInput} value={v.name} onChange={set("name")} />
        </Field>
        <Field label="End client" hint="The client's own customer">
          <input className={formInput} value={v.endClient ?? ""} onChange={set("endClient")} />
        </Field>
        <Field label="Industry">
          <input className={formInput} value={v.industry ?? ""} onChange={set("industry")} />
        </Field>
        <Field label="Status">
          <select className={formInput} value={v.status} onChange={set("status")}>
            {PARTNER_STATUSES.map((s) => <option key={s} value={s}>{formatEnum(s)}</option>)}
          </select>
        </Field>
      </FormSection>

      <FormSection title="Contact" columns={4}>
        <Field label="Contact name">
          <input className={formInput} value={v.contactName ?? ""} onChange={set("contactName")} />
        </Field>
        <Field label="Hiring manager">
          <input className={formInput} value={v.hiringManager ?? ""} onChange={set("hiringManager")} />
        </Field>
        <Field label="Email">
          <input type="email" className={formInput} value={v.email ?? ""} onChange={set("email")} />
        </Field>
        <Field label="Phone">
          <input className={formInput} value={v.phone ?? ""} onChange={set("phone")} />
        </Field>
      </FormSection>

      <FormSection title="Address" columns={4}>
        <Field label="Street address">
          <input className={formInput} value={v.address ?? ""} onChange={set("address")} />
        </Field>
        <Field label="City">
          <input className={formInput} value={v.city ?? ""} onChange={set("city")} />
        </Field>
        <Field label="State">
          <input className={formInput} value={v.state ?? ""} onChange={set("state")} />
        </Field>
        <Field label="Country">
          <input className={formInput} value={v.country ?? ""} onChange={set("country")} />
        </Field>
      </FormSection>

      <FormSection title="Billing & notes" columns={2}>
        <Field label="Billing address">
          <input className={formInput} value={v.billingAddress ?? ""} onChange={set("billingAddress")} />
        </Field>
        <Field label="Website">
          <input className={formInput} value={v.website ?? ""} onChange={set("website")} />
        </Field>
        <Field label="Notes" span={2}>
          <textarea rows={2} className={formInput} value={v.notes ?? ""} onChange={set("notes")} />
        </Field>
      </FormSection>
    </FormDialog>
  );
}

// ---------------------------------------------------------------- Requirement

export function RequirementDialog({ title, initial, onCancel, onSave, isPending, error }: {
  title: string; initial?: any; onCancel: () => void; onSave: (v: any) => void;
  isPending?: boolean; error?: string;
}) {
  const [v, setV] = useState<any>({
    title: "", clientId: "", vendorId: "", location: "", workMode: "Remote", duration: "",
    positions: 1, primarySkill: "", skills: [], experienceYears: 0, maxBillRate: 0,
    visaRestrictions: [], description: "", receivedDate: "", closingDate: "", status: "OPEN",
    ...initial,
  });

  const { data: vendors } = useVendors({ pageSize: 200, status: "ACTIVE" });
  const { data: clients } = useClients({ pageSize: 200, status: "ACTIVE" });

  const set = (k: string) => (e: any) =>
    setV({ ...v, [k]: e.target.type === "number" ? Number(e.target.value) : e.target.value });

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
      {error && <div className="mb-5 rounded-lg bg-bad-bg px-4 py-3 text-[13px] font-semibold text-bad">{error}</div>}

      <FormSection title="Requirement" columns={4}>
        <Field label="Requirement title" required span={2}>
          <input className={formInput} value={v.title} onChange={set("title")} placeholder="e.g. Senior React Developer" />
        </Field>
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
        <Field label="Duration">
          <input className={formInput} value={v.duration ?? ""} onChange={set("duration")} placeholder="e.g. 12 months" />
        </Field>
        <Field label="Openings">
          <input type="number" min={1} className={formInput} value={v.positions} onChange={set("positions")} />
        </Field>
      </FormSection>

      <FormSection title="Requirements & rate" columns={4}>
        <Field label="Primary skill">
          <input className={formInput} value={v.primarySkill ?? ""} onChange={set("primarySkill")} />
        </Field>
        <Field label="Experience" hint="Years">
          <input type="number" step="0.5" min={0} className={formInput}
            value={v.experienceYears ?? 0} onChange={set("experienceYears")} />
        </Field>
        <Field label="Max bill rate" hint="Per hour">
          <input type="number" step="0.01" min={0} className={formInput}
            value={v.maxBillRate ?? 0} onChange={set("maxBillRate")} />
        </Field>
        <Field label="Status">
          <select className={formInput} value={v.status} onChange={set("status")}>
            {REQ_STATUSES.map((s) => <option key={s} value={s}>{formatEnum(s)}</option>)}
          </select>
        </Field>
      </FormSection>

      <FormSection title="Dates" columns={4}>
        <Field label="Received date">
          <input type="date" className={formInput} value={v.receivedDate ?? ""} onChange={set("receivedDate")} />
        </Field>
        <Field label="Closing date">
          <input type="date" className={formInput} value={v.closingDate ?? ""} onChange={set("closingDate")} />
        </Field>
        <Field label="Skills" hint="Comma-separated" span={2}>
          <input className={formInput} value={(v.skills ?? []).join(", ")}
            onChange={(e) => setV({ ...v, skills: toList(e.target.value) })} />
        </Field>
      </FormSection>

      <FormSection title="Restrictions & description" columns={2}>
        <Field label="Visa restrictions" hint="Comma-separated">
          <input className={formInput} value={(v.visaRestrictions ?? []).join(", ")}
            onChange={(e) => setV({ ...v, visaRestrictions: toList(e.target.value) })}
            placeholder="e.g. USC/GC only, No H-1B transfer" />
        </Field>
        <Field label="Description">
          <textarea rows={2} className={formInput} value={v.description ?? ""} onChange={set("description")} />
        </Field>
      </FormSection>
    </FormDialog>
  );
}
