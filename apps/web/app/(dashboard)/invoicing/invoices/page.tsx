"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useVendors } from "@/hooks/use-bench-partners";
import { useInvoices, useGenerateInvoice, useUpdateInvoice, useDeleteInvoice, type InvoiceStatus } from "@/hooks/use-invoicing";
import { PageHeader, Panel, Field, FormSection, formInput, StatusPill, EmptyRow, ConfirmDialog } from "@/components/ui";
import { InvoicingTabs } from "@/components/invoicing-tabs";
import { IconPlus } from "@/components/icons";

const money = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n || 0);
const STATUSES: InvoiceStatus[] = ["DRAFT", "SENT", "PAID", "OVERDUE"];

function monthLabel(monthValue: string) {
  const [y, m] = monthValue.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("en-US", { month: "long", year: "numeric" });
}
function monthBounds(monthValue: string) {
  const [y, m] = monthValue.split("-").map(Number);
  const start = new Date(Date.UTC(y, m - 1, 1));
  const end = new Date(Date.UTC(y, m, 0));
  return { start: start.toISOString().slice(0, 10), end: end.toISOString().slice(0, 10) };
}

export default function InvoicesPage() {
  const router = useRouter();
  const [vendorFilter, setVendorFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [showGenerate, setShowGenerate] = useState(false);
  const [genVendorId, setGenVendorId] = useState("");
  const [genMonth, setGenMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [genError, setGenError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; invoiceNumber: string } | null>(null);

  const { data: vendors } = useVendors({ pageSize: 200, status: "ACTIVE" });
  const { data, isLoading } = useInvoices({ vendorId: vendorFilter, status: statusFilter, pageSize: 50 });
  const generateInvoice = useGenerateInvoice();
  const deleteInvoice = useDeleteInvoice();
  const items = data?.items ?? [];

  function handleGenerate() {
    setGenError("");
    if (!genVendorId) { setGenError("Select a vendor."); return; }
    const { start, end } = monthBounds(genMonth);
    generateInvoice.mutate(
      { vendorId: genVendorId, billingPeriodStart: start, billingPeriodEnd: end, billingPeriodLabel: monthLabel(genMonth) },
      {
        onSuccess: (invoice) => router.push(`/invoicing/invoices/${invoice.id}`),
        onError: (e: any) => setGenError(e.message ?? "Could not generate the invoice."),
      },
    );
  }

  return (
    <div>
      <PageHeader
        title="Invoices"
        subtitle="Generate a draft straight from logged hours, then review, send, and track payment."
        actions={<button onClick={() => setShowGenerate(true)} className="btn-primary"><IconPlus /> Generate invoice</button>}
      />

      <InvoicingTabs />

      {showGenerate && (
        <Panel title="Generate invoice" subtitle="Pulls unbilled hours for the vendor and period you choose" className="mb-5">
          <div className="px-[18px] pb-[18px]">
            {genError && <div className="mb-3 rounded-lg bg-bad-bg px-3 py-2.5 text-[13px] font-semibold text-bad">{genError}</div>}
            <FormSection title="Vendor & period" columns={4}>
              <Field label="Vendor" required>
                <select className={formInput} value={genVendorId} onChange={(e) => setGenVendorId(e.target.value)}>
                  <option value="">Select…</option>
                  {vendors?.items.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
                </select>
              </Field>
              <Field label="Billing period" hint="Month">
                <input type="month" className={formInput} value={genMonth} onChange={(e) => setGenMonth(e.target.value)} />
              </Field>
            </FormSection>
            <div className="mt-4 flex gap-2.5">
              <button onClick={() => setShowGenerate(false)} className="btn-secondary">Cancel</button>
              <button onClick={handleGenerate} disabled={generateInvoice.isPending} className="btn-primary disabled:opacity-60">
                {generateInvoice.isPending ? "Generating…" : "Generate draft"}
              </button>
            </div>
          </div>
        </Panel>
      )}

      <section className="filters">
        <label className="filter-label">VENDOR
          <select value={vendorFilter} onChange={(e) => setVendorFilter(e.target.value)} className="input ml-1.5 min-w-[160px]">
            <option value="">All vendors</option>
            {vendors?.items.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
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
        <div className="overflow-auto">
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

function InvoiceRow({ invoice, onDelete }: { invoice: any; onDelete: () => void }) {
  const updateInvoice = useUpdateInvoice(invoice.id);
  const date = (v?: string | null) => (v ? new Date(v).toLocaleDateString() : "—");

  return (
    <tr>
      <td>
        <Link href={`/invoicing/invoices/${invoice.id}`} className="font-mono text-[12px] font-bold text-blue hover:underline">
          {invoice.invoiceNumber}
        </Link>
      </td>
      <td className="text-[12px]">{invoice.vendor.name}</td>
      <td className="text-[12px]">{invoice.billingPeriodLabel}</td>
      <td className="font-bold">{money(Number(invoice.totalAmount))}</td>
      <td><StatusPill status={invoice.status} /></td>
      <td className="text-[12px]">{date(invoice.sentDate)}</td>
      <td className="text-[12px]">{date(invoice.paidDate)}</td>
      <td>
        <div className="flex flex-wrap gap-1.5">
          <Link href={`/invoicing/invoices/${invoice.id}`} className="icon-btn">View</Link>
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
