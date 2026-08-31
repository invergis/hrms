"use client";

import { useState } from "react";
import { FormDialog, FormSection, Field, formInput, formatEnum } from "@/components/ui";
import type { C2CVendor } from "@/hooks/use-c2c-vendors";

const STATUSES = ["ACTIVE", "INACTIVE", "BLACKLISTED"];

/** Add/edit dialog for C2C's own Client directory — separate from the
 *  Bench Sales/Recruitment Vendor/Client tables (mirrors VendorDialog's
 *  shape in components/bench-partner-dialogs.tsx, with fewer fields). */
export function C2CVendorDialog({
  title, initial, onCancel, onSave, isPending, error,
}: {
  title: string;
  initial?: Partial<C2CVendor>;
  onCancel: () => void;
  onSave: (v: Record<string, unknown>) => void;
  isPending?: boolean;
  error?: string;
}) {
  const [v, setV] = useState<Record<string, any>>({
    vendorCode: "", name: "", contactName: "", email: "", phone: "",
    address: "", city: "", state: "", country: "USA", status: "ACTIVE", notes: "",
    ...initial,
  });

  const set = (k: string) => (e: any) => setV({ ...v, [k]: e.target.value });

  return (
    <FormDialog
      title={title}
      subtitle="C2C's own client directory — used only for the Client field on consultants, timesheets, and invoices."
      onCancel={onCancel}
      footer={
        <>
          {(!v.vendorCode?.trim() || !v.name?.trim()) && (
            <span className="mr-auto self-center text-[12.5px] text-muted">Client ID and name are required</span>
          )}
          <button onClick={onCancel} className="btn-secondary">Cancel</button>
          <button
            onClick={() => onSave(v)}
            disabled={isPending || !v.vendorCode?.trim() || !v.name?.trim()}
            className="btn-primary disabled:opacity-60"
          >
            {isPending ? "Saving…" : "Save client"}
          </button>
        </>
      }
    >
      {error && <div className="mb-5 rounded-lg bg-bad-bg px-4 py-3 text-[13px] font-semibold text-bad">{error}</div>}

      <FormSection title="Client" columns={4}>
        <Field label="Client ID" required>
          <input className={formInput} value={v.vendorCode} onChange={set("vendorCode")} />
        </Field>
        <Field label="Client name" required span={2}>
          <input className={formInput} value={v.name} onChange={set("name")} />
        </Field>
        <Field label="Status">
          <select className={formInput} value={v.status} onChange={set("status")}>
            {STATUSES.map((s) => <option key={s} value={s}>{formatEnum(s)}</option>)}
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

      <FormSection title="Notes" columns={2}>
        <Field label="Notes" span={2}>
          <textarea rows={2} className={formInput} value={v.notes ?? ""} onChange={set("notes")} />
        </Field>
      </FormSection>
    </FormDialog>
  );
}
