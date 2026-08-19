"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useVendors } from "@/hooks/use-bench-partners";
import { usePeriods } from "@/hooks/use-timesheet-periods";
import { useInvoices, useUpdateInvoice, useDeleteInvoice, type Invoice, type InvoiceStatus } from "@/hooks/use-invoices";
import { PageHeader, Panel, StatusPill, EmptyRow, ConfirmDialog } from "@/components/ui";
import { IconArrowLeft } from "@/components/icons";

const money = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n || 0);
const STATUSES: InvoiceStatus[] = ["DRAFT", "SENT", "PAID", "OVERDUE"];
const date = (v?: string | null) => (v ? new Date(v).toLocaleDateString() : "—");

export default function EmployeeInvoicesPage() {
  return (
    <Suspense fallback={null}>
      <EmployeeInvoicesView />
    </Suspense>
  );
}

function EmployeeInvoicesView() {
  const searchParams = useSearchParams();
  const [vendorFilter, setVendorFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [periodFilter, setPeriodFilter] = useState(searchParams.get("periodId") ?? "");
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; invoiceNumber: string } | null>(null);

  const { data: vendors } = useVendors({ pageSize: 200, status: "ACTIVE" });
  const { data: periods } = usePeriods();
  const { data, isLoading } = useInvoices({ vendorId: vendorFilter, status: statusFilter, periodId: periodFilter, pageSize: 50 });
  const deleteInvoice = useDeleteInvoice();
  const items = data?.items ?? [];

  return (
    <div>
      <PageHeader
        title="Vendor invoices"
        subtitle="Invoices are generated automatically when a monthly timesheet period is closed and approved."
        actions={
          <>
            <Link href="/employees" className="btn-secondary"><IconArrowLeft /> Employees</Link>
            <Link href="/employees/timesheets" className="btn-primary">Timesheets &amp; periods</Link>
          </>
        }
      />

      <section className="filters">
        <label className="filter-label">VENDOR
          <select value={vendorFilter} onChange={(e) => setVendorFilter(e.target.value)} className="input ml-1.5 min-w-[160px]">
            <option value="">All vendors</option>
            {vendors?.items.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
          </select>
        </label>
        <label className="filter-label">PERIOD
          <select value={periodFilter} onChange={(e) => setPeriodFilter(e.target.value)} className="input ml-1.5 min-w-[160px]">
            <option value="">All periods</option>
            {periods?.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
          </select>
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
                <th>Invoice</th><th>Vendor</th><th>Period</th><th>Amount</th><th>Status</th><th>Sent</th><th>Paid</th><th>Actions</th>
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

function InvoiceRow({ invoice, onDelete }: { invoice: Invoice; onDelete: () => void }) {
  const updateInvoice = useUpdateInvoice(invoice.id);

  return (
    <tr>
      <td>
        <Link href={`/employees/invoices/${invoice.id}`} className="font-mono text-[12px] font-bold text-blue hover:underline">
          {invoice.invoiceNumber}
        </Link>
      </td>
      <td className="text-[12px]">{invoice.vendor.name}</td>
      <td className="text-[12px]">{invoice.period.label}</td>
      <td className="font-bold">{money(Number(invoice.totalAmount))}</td>
      <td><StatusPill status={invoice.status} /></td>
      <td className="text-[12px]">{date(invoice.sentDate)}</td>
      <td className="text-[12px]">{date(invoice.paidDate)}</td>
      <td>
        <div className="flex flex-wrap gap-1.5">
          <Link href={`/employees/invoices/${invoice.id}`} className="icon-btn">View</Link>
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
