"use client";

import { buildPayload, EXPENSE_PAYLOAD } from "@/lib/build-payload";

import { useState } from "react";
import Link from "next/link";
import {
  useExpenses, useExpenseSummary, useCreateExpense, useUpdateExpense,
  useSetExpenseApproval, useDeleteExpense, type ExpenseListItem,
} from "@/hooks/use-expenses";
import { ExpenseDialog, type ExpenseFormValues } from "@/components/expense-dialog";
import { EXPENSE_CATEGORIES, PAYROLL_EXPENSE_CATEGORIES } from "@invergis/shared";
import { PageHeader, Metric, Panel, TableFoot, Avatar, StatusPill, EmptyRow, ConfirmDialog, formatEnum } from "@/components/ui";
import { IconArrowLeft, IconDownload, IconPlus, IconSearch, IconRefresh, IconUsers, IconDollar, IconWallet, IconReceipt, IconTrendingUp, IconChart, IconCalendar, IconBriefcase, IconTarget, IconFileText, IconUser, IconBuilding } from "@/components/icons";

const money = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n || 0);

const DEPARTMENTS = ["Engineering", "Operations", "Finance", "Sales"];
const STATUSES = ["PENDING", "APPROVED", "REJECTED", "PAID"];
const FILTER_STATUSES = [...STATUSES, "VOIDED"];
const CATEGORY_OPTIONS = [...Object.values(PAYROLL_EXPENSE_CATEGORIES), ...EXPENSE_CATEGORIES];
const PAGE_SIZE = 10;

export default function ExpensesPage() {
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("");
  const [category, setCategory] = useState("");
  const [approvalStatus, setApprovalStatus] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [dialogMode, setDialogMode] = useState<"add-employee" | "add-company" | "edit" | null>(null);
  const [active, setActive] = useState<ExpenseListItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ExpenseListItem | null>(null);

  const { data, isLoading } = useExpenses({ search, department, category, approvalStatus, sort, page, pageSize: PAGE_SIZE });
  const { data: summary } = useExpenseSummary();
  const createExpense = useCreateExpense();
  const updateExpense = useUpdateExpense(active?.id ?? "");
  const setApproval = useSetExpenseApproval();
  const deleteExpense = useDeleteExpense();

  const items = data?.items ?? [];
  const liveItems = items.filter((x) => x.approvalStatus !== "VOIDED");
  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;

  // Category breakdown for the horizontal bar panel, computed from the
  // current page's rows (matches the original's "Expense by category").
  const byCategory = Object.entries(
    liveItems.reduce<Record<string, number>>((acc, x) => {
      acc[x.category] = (acc[x.category] ?? 0) + Number(x.amount);
      return acc;
    }, {}),
  ).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const catMax = Math.max(...byCategory.map(([, v]) => v), 1);
  const barColors = ["bg-blue-chart", "bg-good-chart", "bg-expense", "bg-[#a35fd0]", "bg-bad", "bg-[#26abc2]"];

  function exportCsv() {
    const header = ["Expense ID", "Employee", "Category", "Vendor", "Amount", "Status", "Date"];
    const lines = items.map((x) => [x.expenseCode, x.employee?.name ?? "Company", x.category, x.vendor, x.amount, x.approvalStatus, new Date(x.expenseDate).toLocaleDateString()].join(","));
    const blob = new Blob([[header.join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url; link.download = "expenses.csv"; link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <PageHeader
        title="Expenses"
        subtitle="Track, approve, and report on employee and company spending."
        actions={
          <>
            <Link href="/dashboard" className="btn-secondary"><IconArrowLeft /> Dashboard</Link>
            <button onClick={exportCsv} className="btn-secondary"><IconDownload /> Export CSV</button>
            <button onClick={() => setDialogMode("add-employee")} className="btn-secondary"><IconUser /> Add employee expense</button>
            <button onClick={() => setDialogMode("add-company")} className="btn-primary"><IconBuilding /> Add company expense</button>
          </>
        }
      />

      <section className="metric-row md:grid-cols-3 xl:grid-cols-5">
        <Metric label="Total expenses" tone="blue" icon={<IconDollar size={20} />} value={summary ? money(summary.totalAmount) : "…"} note="Payroll and other expenses" />
        <Metric label="Payroll – Employee Compensation" tone="purple" icon={<IconWallet size={20} />} value={summary ? money(summary.payrollCompensation) : "…"} note="Gross employee earnings" />
        <Metric label="Employer Payroll Liability" tone="purple" icon={<IconReceipt size={20} />} value={summary ? money(summary.employerLiability) : "…"} note={summary && summary.otherEmployerCosts ? `Plus ${money(summary.otherEmployerCosts)} other employer costs` : "Employer taxes and contributions"} />
        <Metric label="Unpaid employer liability" tone="amber" icon={<IconCalendar size={20} />} value={summary ? money(summary.employerLiabilityUnpaid) : "…"} note="Owed, already expensed" />
        <Metric label="Other expenses" tone="blue" icon={<IconDollar size={20} />} value={summary ? money(summary.operatingExpenses) : "…"} note="Employee and company, excl. payroll" />
        <Metric label="Expense records" tone="purple" icon={<IconReceipt size={20} />} value={summary ? String(summary.recordCount) : "…"} note="All time" />
        <Metric label="Pending approvals" tone="amber" icon={<IconCalendar size={20} />} value={summary ? String(summary.pendingCount) : "…"} note="Awaiting review" />
        <Metric label="Pending amount" tone="amber" icon={<IconCalendar size={20} />} value={summary ? money(summary.pendingAmount) : "…"} note="Not yet approved" />
        <Metric label="Paid expenses" tone="green" icon={<IconTrendingUp size={20} />} value={summary ? money(summary.paidAmount) : "…"} note="Marked paid" good />
      </section>

      <section className="mb-[19px] grid gap-[18px] lg:grid-cols-2">
        <Panel title="Expense by category" subtitle="Current page">
          <div className="grid gap-[11px] px-[18px] pb-[18px] pt-0.5">
            {byCategory.length === 0 ? (
              <p className="py-4 text-muted">No expense data yet.</p>
            ) : byCategory.map(([cat, val], i) => (
              <div key={cat} className="grid grid-cols-[minmax(0,170px)_1fr_auto] items-center gap-2.5 text-[12px]">
                <span className="truncate font-semibold text-muted">{cat}</span>
                <div className="h-2 overflow-hidden rounded-md bg-[#eef1f6]">
                  <div className={`h-full rounded-md ${barColors[i % barColors.length]}`} style={{ width: `${(val / catMax) * 100}%` }} />
                </div>
                <b className="font-bold">{money(val)}</b>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="Approval status" subtitle="Breakdown of current records">
          <div className="grid grid-cols-2 gap-3 px-[18px] pb-[18px]">
            {STATUSES.map((s) => {
              const count = liveItems.filter((x) => x.approvalStatus === s).length;
              const total = liveItems.filter((x) => x.approvalStatus === s).reduce((sum, x) => sum + Number(x.amount), 0);
              return (
                <div key={s} className="rounded-[10px] bg-[#f6f8fc] p-[15px]">
                  <span className="block text-[12px] font-bold uppercase text-muted">{s}</span>
                  <strong className="mt-2 block text-[24px] tracking-tight">{count}</strong>
                  <span className="text-[12px] text-muted">{money(total)}</span>
                </div>
              );
            })}
          </div>
        </Panel>
      </section>

      <section className="filters">
        <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search vendor, employee, or expense ID" className="input min-w-[220px]" />
        <label className="filter-label">DEPARTMENT
          <select value={department} onChange={(e) => { setDepartment(e.target.value); setPage(1); }} className="input ml-1.5 min-w-[135px]">
            <option value="">All departments</option>
            {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </label>
        <label className="filter-label">CATEGORY
          <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} className="input ml-1.5 min-w-[150px]">
            <option value="">All categories</option>
            {CATEGORY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <label className="filter-label">STATUS
          <select value={approvalStatus} onChange={(e) => { setApprovalStatus(e.target.value); setPage(1); }} className="input ml-1.5 min-w-[130px]">
            <option value="">All statuses</option>
            {FILTER_STATUSES.map((s) => <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>)}
          </select>
        </label>
        <label className="filter-label">SORT
          <select value={sort} onChange={(e) => setSort(e.target.value)} className="input ml-1.5 min-w-[150px]">
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
            <option value="amountHigh">Highest amount</option>
            <option value="amountLow">Lowest amount</option>
          </select>
        </label>
        <span className="flex-1" />
        <button onClick={() => { setSearch(""); setDepartment(""); setCategory(""); setApprovalStatus(""); setSort("newest"); setPage(1); }} className="btn-secondary"><IconRefresh /> Reset filters</button>
      </section>

      <Panel title="Expense records" subtitle="All submitted expenses">
        <div className="overflow-auto">
          <table className="data-table min-w-[1000px]">
            <thead>
              <tr>
                <th>Expense ID</th><th>Employee</th><th>Department</th><th>Category</th>
                <th>Vendor</th><th>Amount</th><th>Method</th><th>Status</th><th>Date</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? <EmptyRow colSpan={10} message="Loading…" />
                : items.length === 0 ? <EmptyRow colSpan={10} message="No expense records match your filters." />
                : items.map((x) => (
                  <tr key={x.id}>
                    <td className="font-mono text-[12px]">{x.expenseCode}</td>
                    <td>
                      {x.employee ? (
                        <div className="flex items-center gap-[9px] font-bold">
                          <Avatar initials={x.employee.initials} />{x.employee.name}
                        </div>
                      ) : (
                        <div className="flex items-center gap-[9px] font-bold text-muted">
                          <span className="grid h-[27px] w-[27px] place-items-center rounded-full bg-[#eef1f6] text-[#718198]">
                            <IconBuilding size={14} />
                          </span>
                          Company
                        </div>
                      )}
                    </td>
                    <td>{x.department}</td>
                    <td>{x.category}</td>
                    <td>{x.vendor}</td>
                    <td className="font-bold">{money(Number(x.amount))}</td>
                    <td className="text-[12px]">{formatEnum(x.paymentMethod)}</td>
                    <td><StatusPill status={x.approvalStatus} /></td>
                    <td>{new Date(x.expenseDate).toLocaleDateString()}</td>
                    <td>
                      {x.payrollRecord ? (
                        <Link href="/payroll" className="icon-btn" title="Payroll expenses are managed from the payroll record">
                          {x.payrollRecord.payrollCode}
                        </Link>
                      ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {x.approvalStatus === "PENDING" && (
                          <>
                            <button onClick={() => setApproval.mutate({ id: x.id, approvalStatus: "APPROVED" })} className="icon-btn text-good">✓ Approve</button>
                            <button onClick={() => setApproval.mutate({ id: x.id, approvalStatus: "REJECTED" })} className="icon-btn-danger">✕ Reject</button>
                          </>
                        )}
                        <button onClick={() => { setActive(x); setDialogMode("edit"); }} className="icon-btn">Edit</button>
                        <button onClick={() => setDeleteTarget(x)} className="icon-btn-danger">Delete</button>
                      </div>
                      )}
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
        <ExpenseDialog
          title={dialogMode === "edit" ? "Edit expense" : dialogMode === "add-company" ? "Add company expense" : "Add employee expense"}
          defaultCompanyExpense={dialogMode === "add-company"}
          initial={dialogMode === "edit" && active ? { ...(active as any), amount: Number(active.amount), expenseDate: active.expenseDate.slice(0, 10) } : undefined}
          onCancel={() => { setDialogMode(null); setActive(null); }}
          onSave={(v: ExpenseFormValues) => {
            if (dialogMode === "edit" && active) updateExpense.mutate(buildPayload(v, EXPENSE_PAYLOAD) as any, { onSuccess: () => { setDialogMode(null); setActive(null); } });
            else createExpense.mutate(buildPayload(v, EXPENSE_PAYLOAD) as any, { onSuccess: () => setDialogMode(null) });
          }}
          isPending={createExpense.isPending || updateExpense.isPending}
          error={(createExpense.error as Error)?.message || (updateExpense.error as Error)?.message}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="Delete expense record"
          message={`Are you sure you want to delete ${deleteTarget.expenseCode}?`}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => deleteExpense.mutate(deleteTarget.id, { onSuccess: () => setDeleteTarget(null) })}
          isPending={deleteExpense.isPending}
        />
      )}
    </div>
  );
}
