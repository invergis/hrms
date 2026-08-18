"use client";

import { useState } from "react";
import Link from "next/link";
import { useCurrentPeriod, usePeriods, useClosePeriod, type CloseResult } from "@/hooks/use-timesheet-periods";
import { PageHeader, Panel, ConfirmDialog, EmptyRow } from "@/components/ui";
import { IconArrowLeft } from "@/components/icons";

const money = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n || 0);
const date = (v?: string | null) => (v ? new Date(v).toLocaleDateString() : "—");

export default function TimesheetPeriodsPage() {
  const { data: current, isLoading: currentLoading } = useCurrentPeriod();
  const { data: history, isLoading: historyLoading } = usePeriods();
  const closePeriod = useClosePeriod();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [closeError, setCloseError] = useState<string | undefined>();
  const [justClosed, setJustClosed] = useState<CloseResult | null>(null);

  return (
    <div>
      <PageHeader
        title="Timesheet periods"
        subtitle="Employees log hours into the current month. Closing a period locks its hours and generates one invoice per vendor for the month."
        actions={
          <>
            <Link href="/employees" className="btn-secondary"><IconArrowLeft /> Employees</Link>
            <Link href="/employees/invoices" className="btn-secondary">Invoices</Link>
          </>
        }
      />

      {closeError && (
        <div className="mb-5 rounded-lg bg-bad-bg px-3 py-2.5 text-[13px] font-semibold text-bad">{closeError}</div>
      )}

      {justClosed && (
        <Panel title={`${justClosed.period.label} closed`} subtitle={`${justClosed.invoices.length} invoice(s) generated`} className="mb-5">
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead><tr><th>Invoice</th><th>Vendor</th><th>Amount</th></tr></thead>
              <tbody>
                {justClosed.invoices.map((inv) => (
                  <tr key={inv.id}>
                    <td>
                      <Link href={`/employees/invoices/${inv.id}`} className="font-mono text-[12px] font-bold text-blue hover:underline">
                        {inv.invoiceNumber}
                      </Link>
                    </td>
                    <td className="text-[12px]">{inv.vendor.name}</td>
                    <td className="font-bold">{money(Number(inv.totalAmount))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      <Panel
        title="Current period"
        subtitle={currentLoading ? "Loading…" : current?.label}
        action={
          current && current.stats.totalHours > 0 ? (
            <button onClick={() => setConfirmOpen(true)} className="btn-primary">Close &amp; approve period</button>
          ) : undefined
        }
      >
        {current && (
          <div className="grid grid-cols-2 gap-4 px-5 pb-5 sm:grid-cols-4">
            <Stat label="Period" value={`${date(current.periodStart)} – ${date(current.periodEnd)}`} />
            <Stat label="Total hours logged" value={current.stats.totalHours.toFixed(2)} />
            <Stat label="Employees" value={String(current.stats.employeeCount)} />
            <Stat label="Vendors" value={String(current.stats.vendorCount)} />
          </div>
        )}
        {current && current.stats.totalHours === 0 && (
          <p className="px-5 pb-5 text-[13px] text-muted">
            No hours logged yet this period — log hours from an employee's Timesheets tab before closing.
          </p>
        )}
      </Panel>

      <Panel title="Period history" subtitle={history ? `${history.length} period(s)` : "Loading…"} className="mt-5">
        <div className="overflow-x-auto">
          <table className="data-table min-w-[680px]">
            <thead>
              <tr>{["Period", "Status", "Closed", "Invoices", "Total"].map((h) => <th key={h}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {historyLoading ? <EmptyRow colSpan={5} message="Loading…" />
                : !history || history.length === 0 ? <EmptyRow colSpan={5} message="No periods yet." />
                : history.map((p) => (
                  <tr key={p.id}>
                    <td className="font-semibold">{p.label}</td>
                    <td>{p.status === "OPEN" ? <span className="status-pending">Open</span> : <span className="status-positive">Closed</span>}</td>
                    <td className="text-[12px] text-muted">{date(p.closedAt)}</td>
                    <td>
                      {p.invoiceCount > 0 ? (
                        <Link href={`/employees/invoices?periodId=${p.id}`} className="text-blue hover:underline">
                          {p.invoiceCount}
                        </Link>
                      ) : "0"}
                    </td>
                    <td className="font-semibold">{money(p.invoiceTotal)}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </Panel>

      {confirmOpen && current && (
        <ConfirmDialog
          title="Close & approve period"
          message={`Close ${current.label}? This locks all ${current.stats.totalHours.toFixed(2)} logged hours, generates one draft invoice per vendor with hours this period, and opens next month for logging. This can't be undone.`}
          confirmLabel="Close & approve"
          danger
          isPending={closePeriod.isPending}
          onCancel={() => setConfirmOpen(false)}
          onConfirm={() => {
            setCloseError(undefined);
            closePeriod.mutate(current.id, {
              onSuccess: (result) => { setJustClosed(result); setConfirmOpen(false); },
              onError: (e: any) => { setCloseError(e.message ?? "Could not close the period."); setConfirmOpen(false); },
            });
          }}
        />
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[11px] font-bold uppercase text-muted">{label}</div>
      <div className="mt-1 text-[16px] font-bold">{value}</div>
    </div>
  );
}
