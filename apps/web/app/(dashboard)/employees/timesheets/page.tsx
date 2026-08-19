"use client";

import { useState } from "react";
import Link from "next/link";
import { useVendors } from "@/hooks/use-bench-partners";
import { useCreateTimesheet, useTimesheets, type TimesheetStatus } from "@/hooks/use-timesheets";
import { useGenerateInvoice } from "@/hooks/use-invoices";
import { PageHeader, Panel, StatusPill, EmptyRow } from "@/components/ui";
import { IconArrowLeft, IconPlus } from "@/components/icons";
import { TimesheetDialog } from "@/components/timesheet-dialogs";

const STATUSES: TimesheetStatus[] = ["DRAFT", "SUBMITTED", "APPROVED", "INVOICED"];
const date = (v?: string | null) => (v ? new Date(v).toLocaleDateString() : "—");

export default function TimesheetsPage() {
  const [vendorFilter, setVendorFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [monthFilter, setMonthFilter] = useState("");
  const [createOpen, setCreateOpen] = useState(false);

  const { data: vendors } = useVendors({ pageSize: 200, status: "ACTIVE" });
  const { data, isLoading } = useTimesheets({
    vendorId: vendorFilter, status: statusFilter,
    periodStart: monthFilter ? `${monthFilter}-01` : undefined,
    pageSize: 50,
  });
  const createTimesheet = useCreateTimesheet();
  const items = data?.items ?? [];

  return (
    <div>
      <PageHeader
        title="Timesheets"
        subtitle="Monthly timesheets, one per employee and vendor. Submit for approval, then generate an invoice from approved hours."
        actions={
          <>
            <Link href="/employees" className="btn-secondary"><IconArrowLeft /> Employees</Link>
            <Link href="/employees/invoices" className="btn-secondary">Invoices</Link>
            <button onClick={() => setCreateOpen(true)} className="btn-primary"><IconPlus /> New timesheet</button>
          </>
        }
      />

      <GenerateInvoicePanel />

      <section className="filters mt-5">
        <label className="filter-label">VENDOR
          <select value={vendorFilter} onChange={(e) => setVendorFilter(e.target.value)} className="input ml-1.5 min-w-[160px]">
            <option value="">All vendors</option>
            {vendors?.items.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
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

      <Panel title="Timesheet list" subtitle={data ? `${data.total} total` : "Loading…"} className="mt-5">
        <div className="overflow-x-auto">
          <table className="data-table min-w-[760px]">
            <thead>
              <tr>{["Employee", "Vendor", "Billing month", "Total hours", "Status", ""].map((h) => <th key={h}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {isLoading ? <EmptyRow colSpan={6} message="Loading…" />
                : items.length === 0 ? <EmptyRow colSpan={6} message="No timesheets match your filters." />
                : items.map((t) => (
                  <tr key={t.id}>
                    <td className="font-semibold">{t.employee.name}</td>
                    <td>{t.vendor.name}</td>
                    <td className="text-[12px] text-muted">{t.label}</td>
                    <td className="font-semibold">{Number(t.totalHours).toFixed(2)}</td>
                    <td><StatusPill status={t.status} /></td>
                    <td className="text-right">
                      <Link href={`/employees/timesheets/${t.id}`} className="icon-btn">View</Link>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </Panel>

      {createOpen && (
        <TimesheetDialog
          isPending={createTimesheet.isPending}
          error={createTimesheet.error as any}
          onCancel={() => setCreateOpen(false)}
          onSave={(v) => createTimesheet.mutate(v, { onSuccess: () => setCreateOpen(false) })}
        />
      )}
    </div>
  );
}

function GenerateInvoicePanel() {
  const { data: vendors } = useVendors({ pageSize: 200, status: "ACTIVE" });
  const [vendorId, setVendorId] = useState("");
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const generateInvoice = useGenerateInvoice();

  return (
    <Panel title="Generate invoice" subtitle="Pulls every approved timesheet for the vendor and month into one draft invoice">
      <div className="flex flex-wrap items-end gap-3 px-5 pb-5">
        <label className="filter-label">VENDOR
          <select value={vendorId} onChange={(e) => setVendorId(e.target.value)} className="input ml-1.5 min-w-[180px]">
            <option value="">Select…</option>
            {vendors?.items.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
          </select>
        </label>
        <label className="filter-label">MONTH
          <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="input ml-1.5" />
        </label>
        <button
          disabled={!vendorId || !month || generateInvoice.isPending}
          onClick={() => generateInvoice.mutate({ vendorId, periodStart: `${month}-01` })}
          className="btn-primary disabled:opacity-60"
        >
          {generateInvoice.isPending ? "Generating…" : "Generate invoice"}
        </button>
        {generateInvoice.isError && (
          <span className="text-[12px] font-semibold text-bad">{(generateInvoice.error as any)?.message ?? "Could not generate the invoice."}</span>
        )}
        {generateInvoice.isSuccess && generateInvoice.data && (
          <span className="text-[12px] font-semibold text-good">
            {generateInvoice.data.invoiceNumber} — {date(generateInvoice.data.invoiceDate)}.{" "}
            <Link href={`/employees/invoices/${generateInvoice.data.id}`} className="underline">View invoice</Link>
          </span>
        )}
      </div>
    </Panel>
  );
}
