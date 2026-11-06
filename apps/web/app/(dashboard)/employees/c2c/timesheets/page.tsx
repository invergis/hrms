"use client";

import { useState } from "react";
import Link from "next/link";
import { useC2CVendors } from "@/hooks/use-c2c-vendors";
import { useCreateC2CTimesheet, useC2CTimesheets, type C2CTimesheet, type C2CTimesheetStatus } from "@/hooks/use-c2c-timesheets";
import { useCan } from "@/hooks/use-permissions";
import { UnavailableBadge } from "@/components/joining-override";
import { beforeJoining, OVERRIDE_ROLE } from "@/lib/joining-date";
import { EmployeesTabs } from "@/components/employees-tabs";
import { PageHeader, Panel, StatusPill, EmptyRow } from "@/components/ui";
import { IconArrowLeft, IconPlus } from "@/components/icons";
import { C2CTimesheetDialog } from "@/components/c2c-timesheet-dialogs";

const STATUSES: C2CTimesheetStatus[] = ["DRAFT", "SUBMITTED", "APPROVED", "INVOICED"];

const isLocked = (t: C2CTimesheet) => beforeJoining(t.consultant.startDate, t.periodEnd);

export default function C2CTimesheetsPage() {
  const { user } = useCan();
  const isAdmin = user?.role === OVERRIDE_ROLE;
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
        subtitle="Monthly timesheets, one per consultant and client. Submit for approval; approved hours can then be paid to the employer from Payments."
        actions={
          <>
            <Link href="/employees/c2c" className="btn-secondary"><IconArrowLeft /> C2C Employees</Link>
            <Link href="/employees/c2c/payments" className="btn-secondary">Payments</Link>
            <button onClick={() => setCreateOpen(true)} className="btn-primary"><IconPlus /> New timesheet</button>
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
                  <tr key={t.id} className={isLocked(t) ? "bg-[#f6f8fc] text-muted" : ""}>
                    <td className="font-semibold">{t.consultant.name}</td>
                    <td>{t.client.name}</td>
                    <td className="text-[12px] text-muted">{t.label}</td>
                    <td className="font-semibold">{Number(t.totalHours).toFixed(2)}</td>
                    <td><StatusPill status={t.status} /></td>
                    <td className="text-right">
                      {isLocked(t) && !isAdmin
                        ? <UnavailableBadge />
                        : <Link href={`/employees/c2c/timesheets/${t.id}`} className="icon-btn">View</Link>}
                      {isLocked(t) && isAdmin && <div className="mt-1"><UnavailableBadge /></div>}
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
