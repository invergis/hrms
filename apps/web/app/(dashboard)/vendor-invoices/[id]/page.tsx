"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { PageHeader, Panel, EmptyRow, StatusPill, ConfirmDialog, DialogShell, Field, formInput, formatEnum } from "@/components/ui";
import { IconArrowLeft } from "@/components/icons";
import {
  useVendorInvoice, useUpdateVendorInvoice, useSendVendorInvoice, useRecordVendorPayment,
  useDeleteVendorPayment, useDeleteVendorInvoice, type VendorInvoiceDetail, type VendorInvoicePayment,
} from "@/hooks/use-vendor-invoices";
import { useCan } from "@/hooks/use-permissions";
import { Figure, date, hrs, money2, vendorHref } from "@/components/vendor-invoice-ui";

const METHODS = ["BANK_TRANSFER", "CHECK", "ONLINE_PAYMENT", "CREDIT_CARD", "CASH"];
const today = () => new Date().toISOString().slice(0, 10);

export default function VendorInvoicePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { can } = useCan();
  const canEdit = can("INVOICES", "edit");
  const canDelete = can("INVOICES", "delete");

  const { data: inv, isLoading, error } = useVendorInvoice(id);
  const send = useSendVendorInvoice(id);
  const removeInvoice = useDeleteVendorInvoice();
  const removePayment = useDeleteVendorPayment(id);

  const [editOpen, setEditOpen] = useState(false);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [sendOpen, setSendOpen] = useState(false);
  const [paymentToDelete, setPaymentToDelete] = useState<VendorInvoicePayment | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const back = <Link href="/vendor-invoices" className="btn-secondary"><IconArrowLeft /> Vendor invoices</Link>;

  if (isLoading || !inv) {
    return (
      <div>
        <PageHeader title="Invoice" actions={back} />
        <p className="py-12 text-center text-muted">{error ? (error as Error).message : "Loading…"}</p>
      </div>
    );
  }

  const draft = inv.status === "DRAFT";
  const payable = !draft && inv.outstandingAmount > 0;

  return (
    <div>
      <div className="print:hidden">
        <PageHeader
          title={inv.invoiceNumber}
          subtitle={`${inv.vendorName} · ${inv.periodLabel}`}
          extra={<div className="mt-2"><StatusPill status={inv.status} /></div>}
          actions={
            <>
              {back}
              <button onClick={() => window.print()} className="btn-secondary">Print / Save as PDF</button>
              {canDelete && draft && <button onClick={() => setDeleteOpen(true)} className="btn-danger">Delete</button>}
              {canEdit && <button onClick={() => setEditOpen(true)} className="btn-secondary">Edit</button>}
              {canEdit && draft && <button onClick={() => setSendOpen(true)} className="btn-primary">Mark as sent</button>}
              {canEdit && payable && <button onClick={() => setPaymentOpen(true)} className="btn-primary">Record payment</button>}
            </>
          }
        />

        {actionError && (
          <div className="mb-4 flex items-start justify-between gap-3 rounded-lg bg-bad-bg px-3 py-2.5 text-[13px] font-semibold text-bad">
            <span>{actionError}</span>
            <button onClick={() => setActionError(null)} className="text-[16px] leading-none opacity-70 hover:opacity-100" aria-label="Dismiss">×</button>
          </div>
        )}

        <section className="metric-row md:grid-cols-4">
          <Figure label="Total" value={money2(inv.totalAmount)} note={`${inv.lines.length} line${inv.lines.length === 1 ? "" : "s"}`} />
          <Figure label="Received" value={money2(inv.amountReceived)} tone={inv.amountReceived > 0 ? "good" : undefined}
            note={inv.paidAt ? `Paid in full ${date(inv.paidAt)}` : `${inv.payments.length} payment${inv.payments.length === 1 ? "" : "s"}`} />
          <Figure label="Outstanding" value={money2(inv.outstandingAmount)}
            tone={inv.status === "OVERDUE" ? "bad" : inv.outstandingAmount > 0 && !draft ? "warn" : undefined}
            note={draft ? "Not sent yet" : inv.status === "OVERDUE" ? "Past due" : ""} />
          <Figure label="Due" value={date(inv.dueDate)} note={inv.sentAt ? `Sent ${new Date(inv.sentAt).toLocaleDateString()}` : "Draft"} />
        </section>
      </div>

      <InvoiceDocument inv={inv} />

      <div className="mt-5 print:hidden">
        <Panel title="Payments" subtitle={draft ? "Payments can be recorded once the invoice is sent." : "Partial payments are fine; status updates automatically."}>
          <div className="overflow-x-auto">
            <table className="data-table min-w-[640px]">
              <thead>
                <tr><th>Date</th><th className="text-right">Amount</th><th>Method</th><th>Reference</th><th>Notes</th><th /></tr>
              </thead>
              <tbody>
                {inv.payments.length === 0 ? <EmptyRow colSpan={6} message="No payments recorded." />
                  : inv.payments.map((p) => (
                    <tr key={p.id}>
                      <td className="whitespace-nowrap">{date(p.paymentDate)}</td>
                      <td className="text-right font-semibold tabular-nums text-good">{money2(p.amount)}</td>
                      <td>{formatEnum(p.method)}</td>
                      <td>{p.reference ?? "—"}</td>
                      <td className="text-muted">{p.notes ?? ""}</td>
                      <td className="text-right">
                        {canDelete && <button onClick={() => setPaymentToDelete(p)} className="icon-btn-danger">Delete</button>}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </Panel>
        <p className="mt-3 text-[12px] text-muted">
          Each line is recorded on the <Link href="/revenue" className="text-link hover:underline">Revenue</Link> page as W2 or C2C revenue
          and updates as payments come in. Vendor history: <Link href={vendorHref(inv.vendorName)} className="text-link hover:underline">{inv.vendorName}</Link>.
        </p>
      </div>

      {editOpen && <EditDialog inv={inv} onClose={() => setEditOpen(false)} />}
      {paymentOpen && <PaymentDialog inv={inv} onClose={() => setPaymentOpen(false)} />}

      {sendOpen && (
        <ConfirmDialog
          title="Mark as sent"
          message={`Mark ${inv.invoiceNumber} (${money2(inv.totalAmount)}) as sent to ${inv.vendorName}? Its issue date, tax and discount are then locked, and payments can be recorded.`}
          confirmLabel="Mark as sent"
          danger={false}
          isPending={send.isPending}
          onCancel={() => setSendOpen(false)}
          onConfirm={() => send.mutate(undefined, {
            onSuccess: () => setSendOpen(false),
            onError: (e) => { setSendOpen(false); setActionError((e as Error).message); },
          })}
        />
      )}

      {deleteOpen && (
        <ConfirmDialog
          title="Delete draft invoice"
          message={`Delete ${inv.invoiceNumber}? Its revenue records are removed and its ${inv.lines.length} timesheet${inv.lines.length === 1 ? "" : "s"} can be invoiced again.`}
          isPending={removeInvoice.isPending}
          onCancel={() => setDeleteOpen(false)}
          onConfirm={() => removeInvoice.mutate(inv.id, {
            onSuccess: () => router.push("/vendor-invoices"),
            onError: (e) => { setDeleteOpen(false); setActionError((e as Error).message); },
          })}
        />
      )}

      {paymentToDelete && (
        <ConfirmDialog
          title="Delete payment"
          message={`Delete the ${money2(paymentToDelete.amount)} payment from ${date(paymentToDelete.paymentDate)}? The balance and status update to match.`}
          isPending={removePayment.isPending}
          onCancel={() => setPaymentToDelete(null)}
          onConfirm={() => removePayment.mutate(paymentToDelete.id, {
            onSuccess: () => setPaymentToDelete(null),
            onError: (e) => { setPaymentToDelete(null); setActionError((e as Error).message); },
          })}
        />
      )}
    </div>
  );
}

/** The invoice as the vendor sees it — the part that prints. */
function InvoiceDocument({ inv }: { inv: VendorInvoiceDetail }) {
  const c = inv.company;
  return (
    <article className="rounded-[10px] border border-line bg-white px-5 py-6 sm:px-10 sm:py-9 print:rounded-none print:border-0 print:p-0">
      <header className="flex flex-wrap items-start justify-between gap-6 border-b border-line pb-6">
        <div>
          <Image src="/logo.png" alt={c?.name ?? "Invergis Technologies"} width={170} height={48} className="h-auto w-[170px]" priority />
          <div className="mt-3 text-[12.5px] leading-[1.55] text-[#526176]">
            <div className="font-semibold text-ink">{c?.name ?? "Invergis Technologies"}</div>
            {c?.address && <div className="whitespace-pre-line">{c.address}</div>}
            {[c?.phone, c?.email].filter(Boolean).join(" · ")}
            {c?.website && <div>{c.website}</div>}
          </div>
        </div>
        <div className="text-right">
          <div className="text-[26px] font-bold tracking-[-.5px] text-ink">Invoice</div>
          <div className="font-mono text-[14px] font-semibold text-blue">{inv.invoiceNumber}</div>
          <dl className="mt-3 grid grid-cols-[auto_auto] justify-end gap-x-4 gap-y-0.5 text-[12.5px]">
            <dt className="text-muted">Issue date</dt><dd className="m-0 font-semibold">{date(inv.issueDate)}</dd>
            <dt className="text-muted">Due date</dt><dd className="m-0 font-semibold">{date(inv.dueDate)}</dd>
            <dt className="text-muted">Service period</dt><dd className="m-0 font-semibold">{inv.periodLabel}</dd>
          </dl>
        </div>
      </header>

      <section className="py-5">
        <div className="text-[11px] font-bold uppercase tracking-[.5px] text-muted">Bill to</div>
        <div className="mt-1 text-[15px] font-semibold text-ink">{inv.vendorName}</div>
      </section>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] border-collapse text-[13px]">
          <thead>
            <tr className="border-b-2 border-ink text-left text-[11px] uppercase tracking-[.4px] text-muted">
              <th className="py-2 pr-3 font-semibold">Consultant</th>
              <th className="py-2 pr-3 font-semibold">Period worked</th>
              <th className="py-2 pr-3 text-right font-semibold">Hours</th>
              <th className="py-2 pr-3 text-right font-semibold">Rate</th>
              <th className="py-2 text-right font-semibold">Amount</th>
            </tr>
          </thead>
          <tbody>
            {inv.lines.map((l) => (
              <tr key={l.id} className="border-b border-line align-top">
                <td className="py-2.5 pr-3">
                  <div className="font-semibold text-ink">{l.person.name}</div>
                  {l.overtimeHours > 0 && (
                    <div className="text-[11.5px] text-muted">{hrs(l.regularHours)} regular + {hrs(l.overtimeHours)} overtime</div>
                  )}
                </td>
                <td className="py-2.5 pr-3">{l.periodWorked}</td>
                <td className="py-2.5 pr-3 text-right tabular-nums">{hrs(l.hours)}</td>
                <td className="py-2.5 pr-3 text-right tabular-nums">{money2(l.rate)}</td>
                <td className="py-2.5 text-right font-semibold tabular-nums">{money2(l.lineAmount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <section className="mt-5 flex flex-wrap justify-between gap-6">
        <div className="max-w-[420px] text-[12.5px] text-[#526176]">
          {inv.notes && (
            <>
              <div className="text-[11px] font-bold uppercase tracking-[.5px] text-muted">Notes</div>
              <p className="mt-1 whitespace-pre-line">{inv.notes}</p>
            </>
          )}
        </div>
        <dl className="m-0 grid w-full max-w-[300px] grid-cols-[1fr_auto] gap-x-6 gap-y-1.5 text-[13px]">
          <dt className="text-muted">Subtotal</dt><dd className="m-0 text-right tabular-nums">{money2(inv.subtotal)}</dd>
          {inv.taxAmount > 0 && <><dt className="text-muted">Tax</dt><dd className="m-0 text-right tabular-nums">{money2(inv.taxAmount)}</dd></>}
          {inv.discount > 0 && <><dt className="text-muted">Discount</dt><dd className="m-0 text-right tabular-nums">−{money2(inv.discount)}</dd></>}
          <dt className="border-t border-ink pt-1.5 font-bold text-ink">Total</dt>
          <dd className="m-0 border-t border-ink pt-1.5 text-right font-bold tabular-nums text-ink">{money2(inv.totalAmount)}</dd>
          {inv.amountReceived > 0 && <><dt className="text-muted">Paid</dt><dd className="m-0 text-right tabular-nums">−{money2(inv.amountReceived)}</dd></>}
          <dt className="font-bold text-ink">Balance due</dt>
          <dd className="m-0 text-right text-[15px] font-bold tabular-nums text-ink">{money2(inv.outstandingAmount)}</dd>
        </dl>
      </section>

      <footer className="mt-8 border-t border-line pt-4 text-center text-[11.5px] text-muted">
        Please include invoice number {inv.invoiceNumber} with your payment. Thank you for your business.
      </footer>
    </article>
  );
}

function EditDialog({ inv, onClose }: { inv: VendorInvoiceDetail; onClose: () => void }) {
  const update = useUpdateVendorInvoice(inv.id);
  const draft = inv.status === "DRAFT";
  const [v, setV] = useState({
    issueDate: inv.issueDate, dueDate: inv.dueDate,
    taxAmount: String(inv.taxAmount), discount: String(inv.discount), notes: inv.notes ?? "",
  });
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setV((s) => ({ ...s, [k]: e.target.value }));
  const total = inv.subtotal + Number(v.taxAmount || 0) - Number(v.discount || 0);

  function save() {
    update.mutate(
      {
        dueDate: v.dueDate,
        notes: v.notes.trim() || null,
        ...(draft ? { issueDate: v.issueDate, taxAmount: Number(v.taxAmount || 0), discount: Number(v.discount || 0) } : {}),
      },
      { onSuccess: onClose },
    );
  }

  return (
    <DialogShell
      title={`Edit ${inv.invoiceNumber}`}
      onCancel={onClose}
      footer={
        <>
          <button onClick={onClose} className="btn-secondary">Cancel</button>
          <button onClick={save} disabled={update.isPending} className="btn-primary disabled:opacity-60">{update.isPending ? "Saving…" : "Save"}</button>
        </>
      }
    >
      {update.error && <div className="mb-3 rounded-lg bg-bad-bg px-3 py-2 text-[13px] font-semibold text-bad">{(update.error as Error).message}</div>}
      {!draft && <p className="mb-3 text-[12.5px] text-muted">This invoice has been sent, so only the due date and notes can change.</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Issue date"><input type="date" className={formInput} value={v.issueDate} onChange={set("issueDate")} disabled={!draft} /></Field>
        <Field label="Due date"><input type="date" className={formInput} value={v.dueDate} onChange={set("dueDate")} /></Field>
        <Field label="Tax"><input type="number" min={0} step="0.01" className={formInput} value={v.taxAmount} onChange={set("taxAmount")} disabled={!draft} /></Field>
        <Field label="Discount"><input type="number" min={0} step="0.01" className={formInput} value={v.discount} onChange={set("discount")} disabled={!draft} /></Field>
        <Field label="Notes" span={2}>
          <textarea className={`${formInput} min-h-[70px]`} value={v.notes} onChange={set("notes")} placeholder="Shown on the invoice" />
        </Field>
      </div>
      {draft && (
        <p className="mt-3 text-right text-[13px] text-muted">
          Subtotal {money2(inv.subtotal)} → <b className="text-ink">Total {money2(total)}</b>
        </p>
      )}
    </DialogShell>
  );
}

function PaymentDialog({ inv, onClose }: { inv: VendorInvoiceDetail; onClose: () => void }) {
  const record = useRecordVendorPayment(inv.id);
  const [v, setV] = useState({
    amount: String(inv.outstandingAmount), paymentDate: today(), method: "BANK_TRANSFER", reference: "", notes: "",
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
            {METHODS.map((m) => <option key={m} value={m}>{formatEnum(m)}</option>)}
          </select>
        </Field>
        <Field label="Reference"><input className={formInput} value={v.reference} onChange={set("reference")} placeholder="Check no., ACH trace…" /></Field>
        <Field label="Notes" span={2}><input className={formInput} value={v.notes} onChange={set("notes")} /></Field>
      </div>
    </DialogShell>
  );
}
