"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useC2CVendors } from "@/hooks/use-c2c-vendors";
import { useC2CInvoices, useUpdateC2CInvoice, useDeleteC2CInvoice, toPeriod, type C2CInvoice, type C2CInvoiceStatus } from "@/hooks/use-c2c-invoices";
import { EmployeesTabs } from "@/components/employees-tabs";
import { PageHeader, Panel, StatusPill, EmptyRow, ConfirmDialog } from "@/components/ui";
import { IconArrowLeft } from "@/components/icons";

const money = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n || 0);
const STATUSES: C2CInvoiceStatus[] = ["DRAFT", "SENT", "PAID", "OVERDUE"];
const date = (v?: string | null) => (v ? new Date(v).toLocaleDateString() : "—");

export default function C2CInvoicesPage() {
  return (
    <Suspense fallback={null}>
      <C2CInvoicesView />
    </Suspense>
  );
}

function C2CInvoicesView() {
  const searchParams = useSearchParams();
  const [clientFilter, setClientFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [monthFilter, setMonthFilter] = useState(searchParams.get("month") ?? "");
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; invoiceNumber: string } | null>(null);

  const { data: clients } = useC2CVendors({ status: "ACTIVE", pageSize: 200 });
  const { data, isLoading } = useC2CInvoices({
    clientId: clientFilter, status: statusFilter,
    periodStart: monthFilter ? `${monthFilter}-01` : undefined,
    pageSize: 50,
  });
  const deleteInvoice = useDeleteC2CInvoice();
  const items = data?.items ?? [];

  return (
    <div>
      <EmployeesTabs />
      <PageHeader
        title="C2C Client Invoices"
        subtitle="Generate an invoice from a client's approved monthly timesheets, then track it through Sent and Paid."
        actions={
          <>
            <Link href="/employees/c2c" className="btn-secondary"><IconArrowLeft /> C2C Employees</Link>
            <Link href="/employees/c2c/timesheets" className="btn-primary">Timesheets</Link>
          </>
        }
      />

      <section className="filters">
        <label className="filter-label">CLIENT
          <select value={clientFilter} onChange={(e) => setClientFilter(e.target.value)} className="input ml-1.5 min-w-[160px]">
            <option value="">All clients</option>
            {clients?.items.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label className="filter-label">MONTH
          <input type="month" value={monthFilter} onChange={(e) => setMonthFilter(e.target.value)} className="input ml-1.5" />
        </label>
        <label className="filter-label">STATUS
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input ml-1.5 min-w-[140px]">
            <option value="">All statuses</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>)}
          </select>
        </label>
      </section>

      <Panel title="Invoice list" subtitle={data ? `${data.total} total` : "Loading…"}>
        <div className="overflow-x-auto">
          <table className="data-table min-w-[900px]">
            <thead>
              <tr>
                <th>Invoice</th><th>Client</th><th>Period</th><th>Amount</th><th>Status</th><th>Sent</th><th>Paid</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? <EmptyRow colSpan={8} message="Loading…" />
                : items.length === 0 ? <EmptyRow colSpan={8} message="No invoices match your filters." />
                : items.map((inv) => (
                  <InvoiceRow key={inv.id} invoice={inv} onDelete={() => setDeleteTarget({ id: inv.id, invoiceNumber: inv.invoiceNumber })} />
                ))}
            </tbody>
          </table>
        </div>
      </Panel>

      {deleteTarget && (
        <ConfirmDialog
          title="Delete draft invoice"
          message={`Delete ${deleteTarget.invoiceNumber}? Its hours become billable again.`}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => deleteInvoice.mutate(deleteTarget.id, { onSuccess: () => setDeleteTarget(null) })}
          isPending={deleteInvoice.isPending}
        />
      )}
    </div>
  );
}

function InvoiceRow({ invoice, onDelete }: { invoice: C2CInvoice; onDelete: () => void }) {
  const updateInvoice = useUpdateC2CInvoice(invoice.id);
  const period = toPeriod(invoice.periodStart, invoice.periodEnd);

  return (
    <tr>
      <td>
        <Link href={`/employees/c2c/invoices/${invoice.id}`} className="font-mono text-[12px] font-bold text-blue hover:underline">
          {invoice.invoiceNumber}
        </Link>
      </td>
      <td className="text-[12px]">{invoice.client.name}</td>
      <td className="text-[12px]">{period.label}</td>
      <td className="font-bold">{money(Number(invoice.totalAmount))}</td>
      <td><StatusPill status={invoice.status} /></td>
      <td className="text-[12px]">{date(invoice.sentDate)}</td>
      <td className="text-[12px]">{date(invoice.paidDate)}</td>
      <td>
        <div className="flex flex-wrap gap-1.5">
          <Link href={`/employees/c2c/invoices/${invoice.id}`} className="icon-btn">View</Link>
          {invoice.status === "DRAFT" && (
            <button onClick={() => updateInvoice.mutate({ status: "SENT" })} className="icon-btn text-good">Mark sent</button>
          )}
          {invoice.status === "SENT" && (
            <button onClick={() => updateInvoice.mutate({ status: "PAID" })} className="icon-btn text-good">Mark paid</button>
          )}
          {invoice.status === "DRAFT" && (
            <button onClick={onDelete} className="icon-btn-danger">Delete</button>
          )}
        </div>
      </td>
    </tr>
  );
}
