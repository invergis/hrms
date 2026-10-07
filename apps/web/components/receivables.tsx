"use client";

import { useEffect, useId, useRef, useState } from "react";
import { DialogShell, Field, formInput, formatEnum } from "@/components/ui";
import { IconMore, IconChevronDown } from "@/components/icons";
import { date, money2 } from "@/components/vendor-invoice-ui";
import {
  useMarkVendorInvoicesPaid, useRemindVendorInvoices, useUpdateVendorInvoice, type RemindResult,
} from "@/hooks/use-vendor-invoices";
import { daysBetween, followUp, reminderMailto, todayIso, vendorKey, type FollowUpKind, type ReceivableInvoice } from "@/lib/receivables";

// Pieces of the Receivables view of Vendor invoices.

// Badge colours keep text at AA contrast on their tint. Amber and red are
// kept for payment risk; paid is green; everything else is calm blue/gray.
const BADGE: Record<FollowUpKind, string> = {
  draft: "bg-surface text-[#526176]",
  sent: "bg-blue-soft text-blue-dark",
  partial: "bg-blue-soft text-blue-dark",
  "due-soon": "bg-[#FFF6E8] text-[#8A5300]",
  "due-today": "bg-[#FFF0DB] text-[#7A4A00]",
  overdue: "bg-bad-bg text-[#A82633]",
  paid: "bg-good-bg text-[#146B52]",
};
const DOT: Record<FollowUpKind, string> = {
  draft: "bg-[#9AA8BA]", sent: "bg-blue", partial: "bg-blue", "due-soon": "bg-[#D08A1C]",
  "due-today": "bg-[#C67A0D]", overdue: "bg-bad", paid: "bg-good",
};

export function StatusBadge({ inv, today = todayIso() }: { inv: ReceivableInvoice; today?: string }) {
  const f = followUp(inv, today);
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-[3px] text-[11.5px] font-semibold ${BADGE[f.kind]}`}>
      <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${DOT[f.kind]}`} />
      {f.label}
    </span>
  );
}

/** Small follow-up hints under a row: partial payment, promise date, reminders. */
export function FollowUpHints({ inv, today = todayIso() }: { inv: ReceivableInvoice; today?: string }) {
  const hints: { text: string; tone?: "warn" }[] = [];
  if (inv.amountReceived > 0 && inv.outstandingAmount > 0) {
    hints.push({ text: `Paid ${money2(inv.amountReceived)} of ${money2(inv.totalAmount)}` });
  }
  if (inv.promiseDate && inv.outstandingAmount > 0 && inv.status !== "DRAFT") {
    const missed = inv.promiseDate < today;
    hints.push({ text: `${missed ? "Promise missed" : "Promised"} ${date(inv.promiseDate)}`, tone: missed ? "warn" : undefined });
  }
  if (inv.reminderCount > 0 && inv.lastReminderAt) {
    hints.push({ text: `Reminded${inv.reminderCount > 1 ? ` ${inv.reminderCount}×` : ""} · ${date(inv.lastReminderAt)}` });
  }
  if (!hints.length) return null;
  return (
    <div className="mt-1 flex flex-wrap gap-x-2.5 gap-y-0.5 text-[11.5px] text-muted">
      {hints.map((h) => <span key={h.text} className={h.tone === "warn" ? "font-medium text-[#8A5300]" : ""}>{h.text}</span>)}
    </div>
  );
}

export function SummaryCard({ label, value, tone, detail, comparison, comparisonTone }: {
  label: string; value: string; tone?: "bad" | "good";
  detail?: string; comparison?: string; comparisonTone?: "good" | "warn";
}) {
  return (
    <div className="rounded-[10px] border border-line bg-white px-4 py-3.5 shadow-[0_1px_2px_rgba(22,35,58,.04)]">
      <div className="text-[12px] font-medium text-label">{label}</div>
      <div className={`mt-1 text-[22px] font-bold leading-tight tracking-[-.4px] tabular-nums ${tone === "bad" ? "text-[#B42335]" : tone === "good" ? "text-good" : "text-ink"}`}>
        {value}
      </div>
      {detail && <div className="mt-1 text-[12px] font-medium text-[#526176]">{detail}</div>}
      {comparison && (
        <div className={`mt-0.5 text-[12px] ${comparisonTone === "good" ? "text-good" : comparisonTone === "warn" ? "text-[#8A5300]" : "text-muted"}`}>
          {comparison}
        </div>
      )}
    </div>
  );
}

/** A button that opens a small menu. Closes on Escape, outside click or choosing an item. */
export function Menu({ label, icon, items, align = "right", buttonClass = "btn-secondary" }: {
  label: string; icon?: "more" | "chevron"; align?: "left" | "right"; buttonClass?: string;
  items: ({ label: string; onSelect: () => void; danger?: boolean; disabled?: boolean } | false | null | undefined)[];
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    // Focus the first item so the menu works from the keyboard.
    ref.current?.querySelector<HTMLButtonElement>("[role=menuitem]:not([disabled])")?.focus();
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", close); };
  }, [open]);
  const shown = items.filter(Boolean) as { label: string; onSelect: () => void; danger?: boolean; disabled?: boolean }[];

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const els = [...(ref.current?.querySelectorAll<HTMLButtonElement>("[role=menuitem]:not([disabled])") ?? [])];
    const i = els.indexOf(document.activeElement as HTMLButtonElement);
    els[(i + (e.key === "ArrowDown" ? 1 : -1) + els.length) % els.length]?.focus();
  }

  return (
    <div ref={ref} className="relative inline-block" onKeyDown={onKeyDown}>
      <button
        type="button" aria-haspopup="menu" aria-expanded={open} aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className={icon === "more" && !label ? "icon-btn px-1.5" : buttonClass}
        aria-label={icon === "more" && !label ? "Actions" : undefined}
      >
        {label}{icon === "more" ? <IconMore size={15} /> : icon === "chevron" ? <IconChevronDown size={14} /> : null}
      </button>
      {open && (
        <div
          id={id} role="menu"
          className={`absolute z-30 mt-1.5 min-w-[190px] rounded-[10px] border border-line bg-white p-1 shadow-[0_10px_30px_rgba(22,35,58,.12)] ${align === "right" ? "right-0" : "left-0"}`}
        >
          {shown.map((it) => (
            <button
              key={it.label} role="menuitem" type="button" disabled={it.disabled}
              onClick={() => { setOpen(false); it.onSelect(); }}
              className={`block w-full cursor-pointer rounded-[6px] border-0 bg-transparent px-3 py-2 text-left text-[13px] font-medium hover:bg-surface focus:bg-surface disabled:cursor-not-allowed disabled:opacity-50 ${it.danger ? "text-bad" : "text-ink"}`}
            >
              {it.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Checkbox list for choosing which optional columns show. */
export function ColumnsMenu<K extends string>({ columns, visible, onChange }: {
  columns: { key: K; label: string }[]; visible: Set<K>; onChange: (next: Set<K>) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", close); };
  }, [open]);
  return (
    <div ref={ref} className="relative">
      <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="btn-secondary h-9">
        Columns <IconChevronDown size={14} />
      </button>
      {open && (
        <fieldset className="absolute right-0 z-30 m-0 mt-1.5 min-w-[180px] rounded-[10px] border border-line bg-white p-2 shadow-[0_10px_30px_rgba(22,35,58,.12)]">
          <legend className="sr-only">Visible columns</legend>
          {columns.map((c) => (
            <label key={c.key} className="flex cursor-pointer items-center gap-2 rounded-[6px] px-2 py-1.5 text-[13px] text-ink hover:bg-surface">
              <input
                type="checkbox" checked={visible.has(c.key)}
                onChange={() => { const n = new Set(visible); n.has(c.key) ? n.delete(c.key) : n.add(c.key); onChange(n); }}
              />
              {c.label}
            </label>
          ))}
        </fieldset>
      )}
    </div>
  );
}

const PAYMENT_METHODS = ["BANK_TRANSFER", "CHECK", "ONLINE_PAYMENT", "CREDIT_CARD", "CASH"];

/** Pays off the full balance of several invoices at once. */
export function MarkPaidDialog({ invoices, onClose, onDone }: {
  invoices: ReceivableInvoice[]; onClose: () => void; onDone: (paid: number) => void;
}) {
  const markPaid = useMarkVendorInvoicesPaid();
  const [paymentDate, setPaymentDate] = useState(todayIso());
  const [method, setMethod] = useState("BANK_TRANSFER");
  const [reference, setReference] = useState("");
  const total = invoices.reduce((s, i) => s + i.outstandingAmount, 0);
  return (
    <DialogShell
      title={`Mark ${invoices.length} invoice${invoices.length === 1 ? "" : "s"} as paid`}
      onCancel={onClose}
      footer={
        <>
          <button onClick={onClose} className="btn-secondary">Cancel</button>
          <button
            disabled={markPaid.isPending || !paymentDate}
            onClick={() => markPaid.mutate(
              { ids: invoices.map((i) => i.id), paymentDate, method, ...(reference.trim() ? { reference: reference.trim() } : {}) },
              { onSuccess: (r) => onDone(r.paid) },
            )}
            className="btn-primary"
          >
            {markPaid.isPending ? "Saving…" : `Record ${money2(total)}`}
          </button>
        </>
      }
    >
      {markPaid.error && <div className="mb-3 rounded-lg bg-bad-bg px-3 py-2 text-[13px] font-semibold text-bad">{(markPaid.error as Error).message}</div>}
      <p className="mb-3 text-[13px] text-[#526176]">
        Records a payment for the full balance of each invoice: {invoices.map((i) => i.invoiceNumber).join(", ")}.
        For a partial payment, use Record payment on the invoice instead.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Payment date" required><input type="date" className={formInput} value={paymentDate} onChange={(e) => setPaymentDate(e.target.value)} /></Field>
        <Field label="Method">
          <select className={formInput} value={method} onChange={(e) => setMethod(e.target.value)}>
            {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{formatEnum(m)}</option>)}
          </select>
        </Field>
        <Field label="Reference" span={2}><input className={formInput} value={reference} onChange={(e) => setReference(e.target.value)} placeholder="Check no., ACH trace…" /></Field>
      </div>
    </DialogShell>
  );
}

/** Notes (or clears) the date a vendor promised to pay. */
export function PromiseDialog({ inv, onClose }: { inv: ReceivableInvoice; onClose: () => void }) {
  const update = useUpdateVendorInvoice(inv.id);
  const [value, setValue] = useState(inv.promiseDate ?? "");
  return (
    <DialogShell
      title={`Payment promise · ${inv.invoiceNumber}`}
      onCancel={onClose}
      footer={
        <>
          {inv.promiseDate && (
            <button onClick={() => update.mutate({ promiseDate: null }, { onSuccess: onClose })} disabled={update.isPending} className="btn-secondary mr-auto">
              Clear promise
            </button>
          )}
          <button onClick={onClose} className="btn-secondary">Cancel</button>
          <button onClick={() => update.mutate({ promiseDate: value }, { onSuccess: onClose })} disabled={update.isPending || !value} className="btn-primary">
            {update.isPending ? "Saving…" : "Save"}
          </button>
        </>
      }
    >
      {update.error && <div className="mb-3 rounded-lg bg-bad-bg px-3 py-2 text-[13px] font-semibold text-bad">{(update.error as Error).message}</div>}
      <p className="mb-3 text-[13px] text-[#526176]">
        When {inv.vendorName} says they'll pay the {money2(inv.outstandingAmount)} balance. It shows on the invoice row, and flags if the date passes unpaid.
      </p>
      <Field label="Promised payment date" required>
        <input type="date" className={formInput} value={value} onChange={(e) => setValue(e.target.value)} />
      </Field>
    </DialogShell>
  );
}

/** Logs reminders for the given invoices, then offers a pre-filled email per
 *  vendor to send from the user's own mail app. */
export function ReminderDialog({ invoices, onClose }: { invoices: ReceivableInvoice[]; onClose: () => void }) {
  const remind = useRemindVendorInvoices();
  const [result, setResult] = useState<RemindResult | null>(null);
  const eligible = invoices.filter((i) => i.status !== "DRAFT" && i.outstandingAmount > 0);
  const total = eligible.reduce((s, i) => s + i.outstandingAmount, 0);

  const byVendor = new Map<string, RemindResult["reminded"]>();
  for (const r of result?.reminded ?? []) {
    const k = vendorKey(r.vendorName);
    byVendor.set(k, [...(byVendor.get(k) ?? []), r]);
  }

  if (result) {
    return (
      <DialogShell title="Reminders logged" onCancel={onClose} footer={<button onClick={onClose} className="btn-primary">Done</button>}>
        <p className="mb-3 text-[13px] text-[#526176]">
          {result.reminded.length} invoice{result.reminded.length === 1 ? " is" : "s are"} marked as reminded today. Open each email in your mail app to send it.
        </p>
        <ul className="m-0 grid list-none gap-2 p-0">
          {[...byVendor.values()].map((list) => {
            const first = list[0];
            return (
              <li key={first.vendorName} className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-line px-3 py-2.5">
                <div className="min-w-0">
                  <div className="font-semibold text-ink">{first.vendorName}</div>
                  <div className="text-[12px] text-muted">
                    {list.map((r) => r.invoiceNumber).join(", ")} · {money2(list.reduce((s, r) => s + r.outstandingAmount, 0))}
                    {!first.email && " · no email on file"}
                  </div>
                </div>
                <a href={reminderMailto(first.vendorName, first.email, list)} className="btn-secondary no-underline">Open email</a>
              </li>
            );
          })}
        </ul>
        {result.skipped > 0 && <p className="mb-0 mt-3 text-[12px] text-muted">{result.skipped} skipped — drafts and paid invoices aren't reminded.</p>}
      </DialogShell>
    );
  }

  return (
    <DialogShell
      title={`Send reminder${eligible.length === 1 ? "" : "s"}`}
      onCancel={onClose}
      footer={
        <>
          <button onClick={onClose} className="btn-secondary">Cancel</button>
          <button
            onClick={() => remind.mutate(eligible.map((i) => i.id), { onSuccess: setResult })}
            disabled={remind.isPending || !eligible.length} className="btn-primary"
          >
            {remind.isPending ? "Logging…" : `Remind ${eligible.length} invoice${eligible.length === 1 ? "" : "s"}`}
          </button>
        </>
      }
    >
      {remind.error && <div className="mb-3 rounded-lg bg-bad-bg px-3 py-2 text-[13px] font-semibold text-bad">{(remind.error as Error).message}</div>}
      {eligible.length ? (
        <>
          <p className="mb-3 text-[13px] text-[#526176]">
            {money2(total)} due across {eligible.length} invoice{eligible.length === 1 ? "" : "s"}. Each is marked as reminded today, and you'll get a
            ready-to-send email for each vendor, addressed from the vendor directory where an email is on file.
          </p>
          <ul className="m-0 max-h-[240px] list-none divide-y divide-line overflow-y-auto rounded-[8px] border border-line p-0 text-[13px]">
            {eligible.map((i) => (
              <li key={i.id} className="flex items-center justify-between gap-3 px-3 py-2">
                <span><span className="font-mono text-[12.5px] font-semibold">{i.invoiceNumber}</span> · {i.vendorName}</span>
                <span className="tabular-nums">{money2(i.outstandingAmount)}</span>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="m-0 text-[13px] text-[#526176]">None of these invoices can be reminded — only sent invoices with a balance due can be.</p>
      )}
      {invoices.length > eligible.length && eligible.length > 0 && (
        <p className="mb-0 mt-3 text-[12px] text-muted">{invoices.length - eligible.length} draft or paid invoice(s) will be skipped.</p>
      )}
    </DialogShell>
  );
}

/** "Due Oct 12" or "45 days ago" style secondary text for the due date. */
export const dueHint = (inv: ReceivableInvoice, today = todayIso()) => {
  if (inv.status === "DRAFT" || inv.outstandingAmount <= 0) return "";
  const d = daysBetween(today, inv.dueDate);
  return d < 0 ? `${-d}d late` : d === 0 ? "today" : `in ${d}d`;
};
