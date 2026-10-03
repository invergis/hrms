"use client";

import { buildPayload, PAYROLL_PAYLOAD } from "@/lib/build-payload";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  usePayrollList, usePayrollSummary, useCreatePayroll, useUpdatePayroll,
  useDuplicatePayroll, useDeletePayroll, usePayPeriods, useApprovePayroll,
  type PayrollListItem,
} from "@/hooks/use-payroll";
import { PayrollDialog, type PayrollFormValues } from "@/components/payroll-dialog";
import { PageHeader, Metric, Panel, TableFoot, Avatar, StatusPill, EmptyRow, DialogShell, ConfirmDialog, formatEnum } from "@/components/ui";
import { IconDollar, IconWallet, IconReceipt, IconUsers, IconCalendar, IconTrendingUp, IconArrowLeft, IconDownload, IconUpload, IconPlus, IconSearch, IconRefresh } from "@/components/icons";

const money = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n || 0);

// periodStart/periodEnd/payrollDate are calendar dates stored as UTC midnight;
// format them in UTC so they don't shift a day back in timezones behind UTC.
const fmtDate = (v: string, opts: Intl.DateTimeFormatOptions = {}) =>
  new Date(v).toLocaleDateString("en-US", { ...opts, timeZone: "UTC" });

// "Sep 1 – Sep 15, 2026"; repeats the year on the start date when the years
// differ, so a mistyped range like "Jul 1, 2026 – Jul 15, 2031" stands out.
const fmtRange = (start: string, end: string) => {
  const sameYear = start.slice(0, 4) === end.slice(0, 4);
  return `${fmtDate(start, { month: "short", day: "numeric", ...(sameYear ? {} : { year: "numeric" }) })} – ${fmtDate(end, { month: "short", day: "numeric", year: "numeric" })}`;
};

const STATUSES = ["DRAFT", "PENDING", "PAID", "CANCELLED"];
const PAGE_SIZE = 10;

export default function PayrollPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState<"newest" | "oldest" | "grossHigh" | "netHigh">("newest");
  const [page, setPage] = useState(1);
  const [dialogMode, setDialogMode] = useState<"add" | "edit" | null>(null);
  const [active, setActive] = useState<PayrollListItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PayrollListItem | null>(null);
  // null = not chosen yet, so the page opens on the current pay period; "" = all periods.
  const [periodChoice, setPeriodChoice] = useState<string | null>(null);
  const [checkDate, setCheckDate] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [approveOpen, setApproveOpen] = useState(false);
  const [viewRecord, setViewRecord] = useState<PayrollListItem | null>(null);

  const { data: payPeriods } = usePayPeriods();
  const currentPeriod = useMemo(() => {
    if (!payPeriods?.length) return "";
    // Periods come newest first by start date, so the first one that has
    // started is the current one. Deliberately ignores the end date: a single
    // mistyped end year (e.g. 2031) would otherwise make a stale period
    // "contain" today and win.
    const today = new Date().toISOString().slice(0, 10);
    return (payPeriods.find((p) => p.key.split("_")[0] <= today) ?? payPeriods[0]).key;
  }, [payPeriods]);
  const period = periodChoice ?? currentPeriod;
  const setPeriod = (v: string) => setPeriodChoice(v);

  const { data, isLoading } = usePayrollList({ search, status, sort, page, checkDate,
    periodStart: period ? period.split("_")[0] : undefined,
    periodEnd: period ? period.split("_")[1] : undefined, pageSize: PAGE_SIZE });
  const approvePayroll = useApprovePayroll();
  const { data: summary } = usePayrollSummary();
  const createPayroll = useCreatePayroll();
  const updatePayroll = useUpdatePayroll(active?.id ?? "");
  const duplicatePayroll = useDuplicatePayroll();
  const deletePayroll = useDeletePayroll();

  const items = data?.items ?? [];
  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;

  function handleSave(values: PayrollFormValues) {
    if (dialogMode === "edit" && active) {
      updatePayroll.mutate(buildPayload(values, PAYROLL_PAYLOAD) as any, { onSuccess: () => { setDialogMode(null); setActive(null); } });
    } else {
      createPayroll.mutate(buildPayload(values, PAYROLL_PAYLOAD) as any, { onSuccess: () => setDialogMode(null) });
    }
  }

  function exportCsv() {
    const header = ["Payroll ID", "Employee", "Department", "Gross", "Net", "Expense", "Method", "Status", "Date"];
    const lines = items.map((p) => [p.payrollCode, p.employee.name, p.department, p.gross, p.net, p.expense, p.method, p.status, fmtDate(p.payrollDate)].join(","));
    const blob = new Blob([[header.join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url; link.download = "payroll.csv"; link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <PageHeader
        title="Payroll management"
        subtitle="Process, review, and track every payroll run."
        actions={
          <>
            <Link href="/dashboard" className="btn-secondary"><IconArrowLeft /> Dashboard</Link>
            <button onClick={exportCsv} className="btn-secondary"><IconDownload /> Export CSV</button>
            <Link href="/payroll/import" className="btn-secondary"><IconUpload /> Import file</Link>
            <button onClick={() => setDialogMode("add")} className="btn-primary"><IconPlus /> Add payroll</button>
          </>
        }
      />

      <section className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <Metric label="Total payroll" tone="blue" icon={<IconDollar size={20} />}
          value={summary ? money(summary.totalGross) : "…"} note="Gross across all runs" />
        <Metric label="Total net pay" tone="green" icon={<IconWallet size={20} />}
          value={summary ? money(summary.totalNet) : "…"} note="Paid to employees" />
        <Metric label="Payroll expense" tone="purple" icon={<IconReceipt size={20} />}
          value={summary ? money(summary.totalExpense) : "…"} note="Gross + employer liability" />
        <Metric label="Employees paid" tone="blue" icon={<IconUsers size={20} />}
          value={summary ? String(summary.uniqueEmployees) : "…"} note="Unique on record" />
        <Metric label="Pending payroll" tone="amber" icon={<IconCalendar size={20} />}
          value={summary ? String(summary.pending) : "…"} note="Draft + pending runs" />
        <Metric label="Completed payroll" tone="green" icon={<IconTrendingUp size={20} />}
          value={summary ? String(summary.completed) : "…"} note="Marked as paid" good />
      </section>

      <section className="filters">
        <span className="relative flex min-w-[220px] flex-1 items-center sm:max-w-[280px]">
          <IconSearch className="pointer-events-none absolute left-3 text-muted" />
          <input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search employee or payroll ID"
            className="input w-full pl-9"
          />
        </span>
        <label className="filter-label">STATUS
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="input ml-1.5 min-w-[130px]">
            <option value="">All statuses</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>)}
          </select>
        </label>
        <label className="filter-label">SORT
          <select value={sort} onChange={(e) => setSort(e.target.value as any)} className="input ml-1.5 min-w-[150px]">
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
            <option value="grossHigh">Highest gross pay</option>
            <option value="netHigh">Highest net pay</option>
          </select>
        </label>

        <label className="filter-label flex items-center gap-2">
          PAY PERIOD
          <select
            value={period}
            onChange={(e) => { setPeriod(e.target.value); setPage(1); setSelected(new Set()); }}
            className="input min-w-[210px]"
          >
            <option value="">All pay periods</option>
            {payPeriods?.map((p) => (
              <option key={p.key} value={p.key}>
                {fmtRange(p.key.split("_")[0], p.key.split("_")[1])}
                {" ("}{p.count}{p.pending > 0 ? `, ${p.pending} pending` : ""}{")"}
                {p.key === currentPeriod ? " · current" : ""}
              </option>
            ))}
          </select>
        </label>
        <label className="filter-label flex items-center gap-2">
          PAYCHECK DATE
          <input
            type="date"
            value={checkDate}
            onChange={(e) => { setCheckDate(e.target.value); setPage(1); }}
            className="input"
          />
        </label>
        <span className="flex-1" />
        <button onClick={() => { setSearch(""); setStatus(""); setSort("newest"); setPeriodChoice(null); setCheckDate(""); setPage(1); }} className="btn-secondary"><IconRefresh /> Reset filters</button>
      </section>

      <Panel title="Payroll records" subtitle={!period ? "All pay periods"
        : `${fmtRange(period.split("_")[0], period.split("_")[1])}${period === currentPeriod ? " (current pay period)" : ""}`}>
        <div className="overflow-auto">
          <table className="data-table min-w-[1000px]">
            <thead>
              <tr>
                <th>Payroll ID</th><th>Employee</th><th>Department</th><th>Pay period</th>
                <th>Gross pay</th><th>Net pay</th><th>Payroll expense</th>
                <th>Method</th><th>Status</th><th>Date</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading || !payPeriods ? <EmptyRow colSpan={11} message="Loading…" />
                : items.length === 0 ? <EmptyRow colSpan={11} message="No payroll records match your filters." />
                : items.map((p) => (
                  <tr key={p.id}>
                    <td className="font-mono text-[12px]">{p.payrollCode}</td>
                    <td>
                      <div className="flex items-center gap-[9px] font-bold">
                        <Avatar initials={p.employee.initials} />{p.employee.name}
                      </div>
                    </td>
                    <td>{p.department}</td>
                    <td className="text-[12px] text-muted">
                      {fmtDate(p.periodStart)} – {fmtDate(p.periodEnd)}
                    </td>
                    <td>{money(p.gross)}</td>
                    <td className="font-bold">{money(p.net)}</td>
                    <td>{money(p.expense)}</td>
                    <td>{formatEnum(p.method)}</td>
                    <td><StatusPill status={p.status} /></td>
                    <td>{fmtDate(p.payrollDate)}</td>
                    <td>
                      <div className="flex flex-wrap gap-1.5">
                        {(p.status === "PENDING" || p.status === "DRAFT") && (
                          <button
                            onClick={() => approvePayroll.mutate([p.id])}
                            disabled={approvePayroll.isPending && approvePayroll.variables?.[0] === p.id}
                            className="icon-btn-success"
                            title="Mark as paid"
                          >
                            {approvePayroll.isPending && approvePayroll.variables?.[0] === p.id ? "Approving…" : "Approve"}
                          </button>
                        )}
                        <button onClick={() => setViewRecord(p)} className="icon-btn">View</button>
                        <button onClick={() => { setActive(p); setDialogMode("edit"); }} className="icon-btn">Edit</button>
                        <button onClick={() => duplicatePayroll.mutate(p.id)} className="icon-btn">Copy</button>
                        <button onClick={() => setDeleteTarget(p)} className="icon-btn-danger">Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
        <TableFoot
          showing={items.length} total={data?.total ?? 0} page={page} totalPages={totalPages}
          onPrev={() => setPage((p) => p - 1)} onNext={() => setPage((p) => p + 1)}
        />
      </Panel>

      {dialogMode && (
        <PayrollDialog
          title={dialogMode === "edit" ? "Edit payroll" : "Add payroll"}
          initial={dialogMode === "edit" && active ? {
            ...(active as any),
            periodStart: active.periodStart.slice(0, 10),
            periodEnd: active.periodEnd.slice(0, 10),
            payrollDate: active.payrollDate.slice(0, 10),
          } : undefined}
          onCancel={() => { setDialogMode(null); setActive(null); }}
          onSave={handleSave}
          isPending={createPayroll.isPending || updatePayroll.isPending}
          error={(createPayroll.error as Error)?.message || (updatePayroll.error as Error)?.message}
        />
      )}

      {viewRecord && (
        <DialogShell
          title={`Payroll ${viewRecord.payrollCode}`}
          onCancel={() => setViewRecord(null)}
          footer={<button onClick={() => setViewRecord(null)} className="btn-secondary">Close</button>}
        >
          <div className="grid gap-2">
            {[
              ["Employee", viewRecord.employee.name],
              ["Department", viewRecord.department],
              ["Pay period", `${fmtDate(viewRecord.periodStart)} – ${fmtDate(viewRecord.periodEnd)}`],
              ["Gross pay", money(viewRecord.gross)],
              ["Net pay", money(viewRecord.net)],
              ["Payroll expense", money(viewRecord.expense)],
              ["Payment method", viewRecord.method.replace(/_/g, " ")],
              ["Status", viewRecord.status],
              ["Payroll date", fmtDate(viewRecord.payrollDate)],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4 border-b border-[#edf0f4] pb-2 last:border-0">
                <span className="text-muted">{label}</span>
                <b className="text-right">{value}</b>
              </div>
            ))}
          </div>
        </DialogShell>
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="Delete payroll record"
          message={`Are you sure you want to delete ${deleteTarget.payrollCode}?`}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => deletePayroll.mutate(deleteTarget.id, { onSuccess: () => setDeleteTarget(null) })}
          isPending={deletePayroll.isPending}
        />
      )}
    </div>
  );
}
