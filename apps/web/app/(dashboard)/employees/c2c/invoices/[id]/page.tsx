"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useC2CInvoice, useUpdateC2CInvoice, useDeleteC2CInvoice, toPeriod } from "@/hooks/use-c2c-invoices";
import { EmployeesTabs } from "@/components/employees-tabs";
import { PageHeader, Panel, StatusPill, ConfirmDialog } from "@/components/ui";
import { IconArrowLeft } from "@/components/icons";

const money = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 }).format(n || 0);
const date = (v?: string | null) => (v ? new Date(v).toLocaleDateString() : "—");

export default function C2CInvoiceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: invoice, isLoading } = useC2CInvoice(id);
  const updateInvoice = useUpdateC2CInvoice(id);
  const deleteInvoice = useDeleteC2CInvoice();
  const [lines, setLines] = useState<{ id: string; hoursWorked: number; rate: number }[]>([]);
  const [deleteOpen, setDeleteOpen] = useState(false);

  useEffect(() => {
    if (invoice) setLines(invoice.lineItems.map((li) => ({ id: li.id, hoursWorked: Number(li.hoursWorked), rate: Number(li.rate) })));
  }, [invoice]);

  if (isLoading || !invoice) {
    return (
      <div>
        <EmployeesTabs />
        <PageHeader title="Invoice" actions={<Link href="/employees/c2c/invoices" className="btn-secondary"><IconArrowLeft /> Invoices</Link>} />
        <p className="py-12 text-center text-muted">Loading…</p>
      </div>
    );
  }

  const editable = invoice.status === "DRAFT";
  const period = toPeriod(invoice.periodStart, invoice.periodEnd);
  const total = lines.reduce((s, l) => s + l.hoursWorked * l.rate, 0);
  const dirty = invoice.lineItems.some((li) => {
    const edited = lines.find((l) => l.id === li.id);
    return edited && (edited.hoursWorked !== Number(li.hoursWorked) || edited.rate !== Number(li.rate));
  });

  function setLine(lineId: string, field: "hoursWorked" | "rate", value: number) {
    setLines((prev) => prev.map((l) => (l.id === lineId ? { ...l, [field]: value } : l)));
  }

  return (
    <div>
      <EmployeesTabs />
      <PageHeader
        title={invoice.invoiceNumber}
        subtitle={`${invoice.client.name} · ${period.label}`}
        actions={
          <>
            <Link href="/employees/c2c/invoices" className="btn-secondary"><IconArrowLeft /> Invoices</Link>
            <button onClick={() => window.print()} className="btn-secondary">⎙ Print / Save as PDF</button>
          </>
        }
      />

      <section className="mb-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-[14px] border border-line bg-white p-[15px]">
          <div className="text-[11px] font-bold uppercase text-muted">Status</div>
          <div className="mt-1.5"><StatusPill status={invoice.status} /></div>
        </div>
        <div className="rounded-[14px] border border-line bg-white p-[15px]">
          <div className="text-[11px] font-bold uppercase text-muted">Invoice date</div>
          <div className="mt-1.5 font-bold">{date(invoice.invoiceDate)}</div>
        </div>
        <div className="rounded-[14px] border border-line bg-white p-[15px]">
          <div className="text-[11px] font-bold uppercase text-muted">Sent</div>
          <div className="mt-1.5 font-bold">{date(invoice.sentDate)}</div>
        </div>
        <div className="rounded-[14px] border border-line bg-white p-[15px]">
          <div className="text-[11px] font-bold uppercase text-muted">Paid</div>
          <div className="mt-1.5 font-bold">{date(invoice.paidDate)}</div>
        </div>
      </section>

      <Panel
        title="Client"
        action={
          <div className="flex gap-2">
            {invoice.status === "DRAFT" && (
              <>
                <button onClick={() => setDeleteOpen(true)} className="icon-btn-danger">Delete</button>
                <button onClick={() => updateInvoice.mutate({ status: "SENT" })} disabled={updateInvoice.isPending} className="btn-primary disabled:opacity-60">
                  Mark sent
                </button>
              </>
            )}
            {invoice.status === "SENT" && (
              <button onClick={() => updateInvoice.mutate({ status: "PAID" })} disabled={updateInvoice.isPending} className="btn-primary disabled:opacity-60">
                Mark paid
              </button>
            )}
          </div>
        }
      >
        <div className="px-[18px] pb-[18px] text-[13px]">
          <div className="font-bold">{invoice.client.name}</div>
          {invoice.client.contactName && <div className="text-muted">{invoice.client.contactName}</div>}
          {invoice.client.email && <div className="text-muted">{invoice.client.email}</div>}
        </div>
      </Panel>

      <Panel
        title="Line items"
        subtitle={editable ? "Adjust hours or rate before sending" : "Locked once sent"}
        className="mt-5"
        action={editable && dirty ? (
          <button
            onClick={() => updateInvoice.mutate({ lineItems: lines })}
            disabled={updateInvoice.isPending}
            className="btn-primary disabled:opacity-60"
          >
            {updateInvoice.isPending ? "Saving…" : "Save changes"}
          </button>
        ) : undefined}
      >
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead><tr><th>Consultant</th><th>Hours</th><th>Rate</th><th>Subtotal</th></tr></thead>
            <tbody>
              {invoice.lineItems.map((li) => {
                const line = lines.find((l) => l.id === li.id) ?? { hoursWorked: Number(li.hoursWorked), rate: Number(li.rate) };
                return (
                  <tr key={li.id}>
                    <td className="font-bold">
                      {li.consultant.name}
                      <Link href={`/employees/c2c/timesheets/${li.timesheetId}`} className="ml-2 text-[11px] font-normal text-blue hover:underline">
                        timesheet
                      </Link>
                    </td>
                    <td>
                      {editable ? (
                        <input
                          type="number" step="0.25" min={0} className="input w-24"
                          value={line.hoursWorked}
                          onChange={(e) => setLine(li.id, "hoursWorked", Number(e.target.value))}
                        />
                      ) : Number(li.hoursWorked).toFixed(1)}
                    </td>
                    <td>
                      {editable ? (
                        <input
                          type="number" step="0.01" min={0} className="input w-28"
                          value={line.rate}
                          onChange={(e) => setLine(li.id, "rate", Number(e.target.value))}
                        />
                      ) : `${money(Number(li.rate))}/hr`}
                    </td>
                    <td className="font-bold">{money(line.hoursWorked * line.rate)}</td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={3} className="text-right font-bold">Total</td>
                <td className="text-[16px] font-bold">{money(editable ? total : Number(invoice.totalAmount))}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </Panel>

      {deleteOpen && (
        <ConfirmDialog
          title="Delete draft invoice"
          message={`Delete ${invoice.invoiceNumber}? Its hours become billable again.`}
          onCancel={() => setDeleteOpen(false)}
          onConfirm={() => deleteInvoice.mutate(invoice.id, { onSuccess: () => router.push("/employees/c2c/invoices") })}
          isPending={deleteInvoice.isPending}
        />
      )}
    </div>
  );
}
