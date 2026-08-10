"use client";

import { useState } from "react";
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
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n || 0);

const DEPARTMENTS = ["Engineering", "Operations", "Finance", "Sales"];
const STATUSES = ["DRAFT", "PENDING", "PAID", "CANCELLED"];
const METHODS = [
  { value: "CASH", label: "Cash" },
  { value: "CHECK", label: "Check" },
  { value: "BANK_TRANSFER", label: "Bank Transfer" },
];
const PAGE_SIZE = 10;

/**
 * Builds the payload the API will accept.
 *
 * The edit dialog is seeded from the API response, which carries read-only
 * fields (id, employee, createdAt) and computed totals (grossPay, netPay,
 * payrollExpense) that the DTO rejects outright. Prisma also serializes
 * Decimal columns as strings, so every numeric field has to be coerced or
 * validation fails on "80.00" not being a number.
 */
function toPayrollPayload(values: any) {
  const num = (v: unknown) => {
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
  };

  return {
    payrollCode: values.payrollCode,
    employeeId: values.employeeId,
    department: values.department,
    periodStart: values.periodStart,
    periodEnd: values.periodEnd,
    payrollDate: values.payrollDate,
    hours: num(values.hours),
    overtimeHours: num(values.overtimeHours),
    rate: num(values.rate),
    bonus: num(values.bonus),
    commission: num(values.commission),
    allowance: num(values.allowance),
    tax: num(values.tax),
    insurance: num(values.insurance),
    retirement: num(values.retirement),
    otherDeductions: num(values.otherDeductions),
    employerLiability: num(values.employerLiability),
    method: values.method,
    checkNumber: values.checkNumber || null,
    bankRef: values.bankRef || null,
    status: values.status,
    notes: values.notes || null,
  };
}

export default function PayrollPage() {
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("");
  const [status, setStatus] = useState("");
  const [method, setMethod] = useState("");
  const [sort, setSort] = useState<"newest" | "oldest" | "grossHigh" | "netHigh">("newest");
  const [page, setPage] = useState(1);
  const [dialogMode, setDialogMode] = useState<"add" | "edit" | null>(null);
  const [active, setActive] = useState<PayrollListItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PayrollListItem | null>(null);
  const [period, setPeriod] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [approveOpen, setApproveOpen] = useState(false);
  const [viewRecord, setViewRecord] = useState<PayrollListItem | null>(null);

  const { data, isLoading } = usePayrollList({ search, department, status, method, sort, page,
    periodStart: period ? period.split("_")[0] : undefined,
    periodEnd: period ? period.split("_")[1] : undefined, pageSize: PAGE_SIZE });
  const { data: payPeriods } = usePayPeriods();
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
      updatePayroll.mutate(toPayrollPayload(values), { onSuccess: () => { setDialogMode(null); setActive(null); } });
    } else {
      createPayroll.mutate(toPayrollPayload(values), { onSuccess: () => setDialogMode(null) });
    }
  }

  function exportCsv() {
    const header = ["Payroll ID", "Employee", "Department", "Gross", "Net", "Expense", "Method", "Status", "Date"];
    const lines = items.map((p) => [p.payrollCode, p.employee.name, p.department, p.gross, p.net, p.expense, p.method, p.status, new Date(p.payrollDate).toLocaleDateString()].join(","));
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
        <label className="filter-label">DEPARTMENT
          <select value={department} onChange={(e) => { setDepartment(e.target.value); setPage(1); }} className="input ml-1.5 min-w-[135px]">
            <option value="">All departments</option>
            {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </label>
        <label className="filter-label">STATUS
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="input ml-1.5 min-w-[130px]">
            <option value="">All statuses</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>)}
          </select>
        </label>
        <label className="filter-label">METHOD
          <select value={method} onChange={(e) => { setMethod(e.target.value); setPage(1); }} className="input ml-1.5 min-w-[135px]">
            <option value="">All methods</option>
            {METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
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
                {new Date(p.periodStart).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                {" – "}
                {new Date(p.periodEnd).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                {" ("}{p.count}{p.pending > 0 ? `, ${p.pending} pending` : ""}{")"}
              </option>
            ))}
          </select>
        </label>
        <span className="flex-1" />
        <button onClick={() => { setSearch(""); setDepartment(""); setStatus(""); setMethod(""); setSort("newest"); setPage(1); }} className="btn-secondary"><IconRefresh /> Reset filters</button>
      </section>

      <Panel title="Payroll records" subtitle="All pay periods">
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
              {isLoading ? <EmptyRow colSpan={11} message="Loading…" />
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
                      {new Date(p.periodStart).toLocaleDateString()} – {new Date(p.periodEnd).toLocaleDateString()}
                    </td>
                    <td>{money(p.gross)}</td>
                    <td className="font-bold">{money(p.net)}</td>
                    <td>{money(p.expense)}</td>
                    <td>{formatEnum(p.method)}</td>
                    <td><StatusPill status={p.status} /></td>
                    <td>{new Date(p.payrollDate).toLocaleDateString()}</td>
                    <td>
                      <div className="flex flex-wrap gap-1.5">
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
              ["Pay period", `${new Date(viewRecord.periodStart).toLocaleDateString()} – ${new Date(viewRecord.periodEnd).toLocaleDateString()}`],
              ["Gross pay", money(viewRecord.gross)],
              ["Net pay", money(viewRecord.net)],
              ["Payroll expense", money(viewRecord.expense)],
              ["Payment method", viewRecord.method.replace(/_/g, " ")],
              ["Status", viewRecord.status],
              ["Payroll date", new Date(viewRecord.payrollDate).toLocaleDateString()],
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
