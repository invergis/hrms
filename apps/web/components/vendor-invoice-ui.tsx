"use client";

import { useState } from "react";
import { DialogShell, Field, formInput, formatEnum } from "@/components/ui";
import { useRecordVendorPayment } from "@/hooks/use-vendor-invoices";

// Small pieces shared by the Vendor invoices pages.

export const money = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n || 0);
export const money2 = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n || 0);
export const hrs = (n: number) => (Math.round(n * 100) / 100).toLocaleString("en-US");

/** Formats a date-only "YYYY-MM-DD" without shifting it by the viewer's time zone. */
export const date = (v: string | null | undefined) =>
  v ? new Date(`${v.slice(0, 10)}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }) : "—";

/** Vendor names are free text, so they're URL-encoded into the path. */
export const vendorHref = (name: string) => `/vendor-invoices/vendors/${encodeURIComponent(name)}`;

export function Figure({ label, value, note, tone }: { label: string; value: string; note?: string; tone?: "bad" | "warn" | "good" }) {
  return (
    <div className="metric">
      <div className="min-w-0">
        <div className="metric-label">{label}</div>
        <div className={`metric-value ${tone === "bad" ? "text-bad" : tone === "warn" ? "text-warn" : tone === "good" ? "text-good" : ""}`}>{value}</div>
        {note && <div className="metric-note-neutral">{note}</div>}
      </div>
    </div>
  );
}

const PAYMENT_METHODS = ["BANK_TRANSFER", "CHECK", "ONLINE_PAYMENT", "CREDIT_CARD", "CASH"];

/** Records a payment against a sent invoice. Works from a list row or the
 *  invoice page: it only needs the number, vendor and amount outstanding. */
export function PaymentDialog({ inv, onClose }: {
  inv: { id: string; invoiceNumber: string; vendorName: string; outstandingAmount: number };
  onClose: () => void;
}) {
  const record = useRecordVendorPayment(inv.id);
  const [v, setV] = useState({
    amount: String(inv.outstandingAmount), paymentDate: new Date().toISOString().slice(0, 10), method: "BANK_TRANSFER", reference: "", notes: "",
  });
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setV((s) => ({ ...s, [k]: e.target.value }));
  const amount = Number(v.amount || 0);

  function save() {
    record.mutate(
      {
        amount, paymentDate: v.paymentDate, method: v.method,
        ...(v.reference.trim() ? { reference: v.reference.trim() } : {}),
        ...(v.notes.trim() ? { notes: v.notes.trim() } : {}),
      },
      { onSuccess: onClose },
    );
  }

  return (
    <DialogShell
      title={`Record payment · ${inv.invoiceNumber}`}
      onCancel={onClose}
      footer={
        <>
          <button onClick={onClose} className="btn-secondary">Cancel</button>
          <button onClick={save} disabled={record.isPending || amount <= 0 || !v.paymentDate} className="btn-primary disabled:opacity-60">
            {record.isPending ? "Saving…" : `Record ${money2(amount)}`}
          </button>
        </>
      }
    >
      {record.error && <div className="mb-3 rounded-lg bg-bad-bg px-3 py-2 text-[13px] font-semibold text-bad">{(record.error as Error).message}</div>}
      <p className="mb-3 text-[12.5px] text-muted">
        {money2(inv.outstandingAmount)} outstanding from {inv.vendorName}. Enter less for a partial payment.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Amount" required>
          <input type="number" min={0.01} max={inv.outstandingAmount} step="0.01" className={formInput} value={v.amount} onChange={set("amount")} />
        </Field>
        <Field label="Payment date" required><input type="date" className={formInput} value={v.paymentDate} onChange={set("paymentDate")} /></Field>
        <Field label="Method">
          <select className={formInput} value={v.method} onChange={set("method")}>
            {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{formatEnum(m)}</option>)}
          </select>
        </Field>
        <Field label="Reference"><input className={formInput} value={v.reference} onChange={set("reference")} placeholder="Check no., ACH trace…" /></Field>
        <Field label="Notes" span={2}><input className={formInput} value={v.notes} onChange={set("notes")} /></Field>
      </div>
    </DialogShell>
  );
}
