"use client";

import { useState } from "react";
import Link from "next/link";
import { useC2CVendors } from "@/hooks/use-c2c-vendors";
import { useCreateC2CTimesheet, useC2CTimesheets, type C2CTimesheetStatus } from "@/hooks/use-c2c-timesheets";
import { useGenerateC2CInvoice } from "@/hooks/use-c2c-invoices";
import { EmployeesTabs } from "@/components/employees-tabs";
import { PageHeader, Panel, StatusPill, EmptyRow } from "@/components/ui";
import { IconArrowLeft, IconPlus } from "@/components/icons";
import { C2CTimesheetDialog } from "@/components/c2c-timesheet-dialogs";

const STATUSES: C2CTimesheetStatus[] = ["DRAFT", "SUBMITTED", "APPROVED", "INVOICED"];
const date = (v?: string | null) => (v ? new Date(v).toLocaleDateString() : "—");

export default function C2CTimesheetsPage() {
  const [clientFilter, setClientFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [monthFilter, setMonthFilter] = useState("");
  const [createOpen, setCreateOpen] = useState(false);

  const { data: clients } = useC2CVendors({ status: "ACTIVE", pageSize: 200 });
  const { data, isLoading } = useC2CTimesheets({
    clientId: clientFilter, status: statusFilter,
    periodStart: monthFilter ? `${monthFilter}-01` : undefined,
    pageSize: 50,
  });
  const createTimesheet = useCreateC2CTimesheet();
  const items = data?.items ?? [];

  return (
    <div>
      <EmployeesTabs />
      <PageHeader
        title="C2C Timesheets"
        subtitle="Monthly timesheets, one per consultant and client. Submit for approval, then generate a client invoice from approved hours."
        actions={
          <>
            <Link href="/employees/c2c" className="btn-secondary"><IconArrowLeft /> C2C Employees</Link>
            <Link href="/employees/c2c/invoices" className="btn-secondary">Invoices</Link>
            <Link href="/employees/c2c/payments" className="btn-secondary">Payments</Link>
            <button onClick={() => setCreateOpen(true)} className="btn-primary"><IconPlus /> New timesheet</button>
          </>
        }
      />

      <GenerateInvoicePanel />

      <section className="filters mt-5">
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

      <Panel title="Timesheet list" subtitle={data ? `${data.total} total` : "Loading…"} className="mt-5">
        <div className="overflow-x-auto">
          <table className="data-table min-w-[760px]">
            <thead>
              <tr>{["Consultant", "Client", "Billing month", "Total hours", "Status", ""].map((h) => <th key={h}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {isLoading ? <EmptyRow colSpan={6} message="Loading…" />
                : items.length === 0 ? <EmptyRow colSpan={6} message="No timesheets match your filters." />
                : items.map((t) => (
                  <tr key={t.id}>
                    <td className="font-semibold">{t.consultant.name}</td>
                    <td>{t.client.name}</td>
                    <td className="text-[12px] text-muted">{t.label}</td>
                    <td className="font-semibold">{Number(t.totalHours).toFixed(2)}</td>
                    <td><StatusPill status={t.status} /></td>
                    <td className="text-right">
                      <Link href={`/employees/c2c/timesheets/${t.id}`} className="icon-btn">View</Link>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </Panel>

      {createOpen && (
        <C2CTimesheetDialog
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
  const { data: clients } = useC2CVendors({ status: "ACTIVE", pageSize: 200 });
  const [clientId, setClientId] = useState("");
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const generateInvoice = useGenerateC2CInvoice();

  return (
    <Panel title="Generate client invoice" subtitle="Pulls every approved timesheet for the client and month into one draft invoice">
      <div className="flex flex-wrap items-end gap-3 px-5 pb-5">
        <label className="filter-label">CLIENT
          <select value={clientId} onChange={(e) => setClientId(e.target.value)} className="input ml-1.5 min-w-[180px]">
            <option value="">Select…</option>
            {clients?.items.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label className="filter-label">MONTH
          <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="input ml-1.5" />
        </label>
        <button
          disabled={!clientId || !month || generateInvoice.isPending}
          onClick={() => generateInvoice.mutate({ clientId, periodStart: `${month}-01` })}
          className="btn-primary disabled:opacity-60"
        >
          {generateInvoice.isPending ? "Generating…" : "Generate invoice"}
        </button>
        {generateInvoice.isError && (
          <span className="text-[12px] font-semibold text-bad">{(generateInvoice.error as any)?.message ?? "Could not generate the invoice."}</span>
        )}
        {generateInvoice.isSuccess && generateInvoice.data && (
          <div className="flex flex-col gap-1 text-[12px] font-semibold">
            <span className="text-good">
              {generateInvoice.data.invoiceNumber} — {date(generateInvoice.data.invoiceDate)}.{" "}
              <Link href={`/employees/c2c/invoices/${generateInvoice.data.id}`} className="underline">View invoice</Link>
            </span>
            {(generateInvoice.data.autoGeneratedPayments?.length ?? 0) > 0 && (
              <span className="text-good">
                {generateInvoice.data.autoGeneratedPayments!.length} vendor payment{generateInvoice.data.autoGeneratedPayments!.length === 1 ? "" : "s"} auto-generated —{" "}
                {generateInvoice.data.autoGeneratedPayments!.map((p, i) => (
                  <span key={p.id}>
                    {i > 0 && ", "}
                    <Link href={`/employees/c2c/payments/${p.id}`} className="underline">{p.paymentNumber}</Link>
                  </span>
                ))}
              </span>
            )}
            {(generateInvoice.data.paymentWarnings?.length ?? 0) > 0 && (
              <span className="text-warn">{generateInvoice.data.paymentWarnings!.join(" ")}</span>
            )}
          </div>
        )}
      </div>
    </Panel>
  );
}
