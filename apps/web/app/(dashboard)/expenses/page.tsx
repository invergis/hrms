"use client";

import { useState } from "react";
import { useExpenses, useExpenseSummary, useCreateExpense, useUpdateExpense, useSetExpenseApproval, useDeleteExpense, type ExpenseListItem } from "@/hooks/use-expenses";
import { ExpenseDialog, type ExpenseFormValues } from "@/components/expense-dialog";
import { EXPENSE_CATEGORIES } from "@invergis/shared";

const money = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);
const DEPARTMENTS = ["Engineering", "Operations", "Finance", "Sales"];
const STATUSES = ["PENDING", "APPROVED", "REJECTED", "PAID"];
const PAGE_SIZE = 10;

const statusStyle: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-700",
  APPROVED: "bg-blue-100 text-blue-700",
  REJECTED: "bg-red-100 text-red-700",
  PAID: "bg-green-100 text-green-700",
};

export default function ExpensesPage() {
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("");
  const [category, setCategory] = useState("");
  const [approvalStatus, setApprovalStatus] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [dialogMode, setDialogMode] = useState<"add" | "edit" | null>(null);
  const [active, setActive] = useState<ExpenseListItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ExpenseListItem | null>(null);

  const { data, isLoading } = useExpenses({ search, department, category, approvalStatus, sort, page, pageSize: PAGE_SIZE });
  const { data: summary } = useExpenseSummary();
  const createExpense = useCreateExpense();
  const updateExpense = useUpdateExpense(active?.id ?? "");
  const setApproval = useSetExpenseApproval();
  const deleteExpense = useDeleteExpense();

  const items = data?.items ?? [];
  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;

  function handleSave(values: ExpenseFormValues) {
    if (dialogMode === "edit" && active) {
      updateExpense.mutate(values, { onSuccess: () => { setDialogMode(null); setActive(null); } });
    } else {
      createExpense.mutate(values, { onSuccess: () => setDialogMode(null) });
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold">Expenses</h1>
          <p className="text-sm text-slate-500">{data ? `${data.total} expense records` : "Loading…"}</p>
        </div>
        <button onClick={() => setDialogMode("add")} className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">+ Add Expense</button>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <Card label="Total expenses" value={summary ? money(summary.totalAmount) : "…"} />
        <Card label="Records" value={summary ? String(summary.recordCount) : "…"} />
        <Card label="Pending" value={summary ? String(summary.pendingCount) : "…"} />
        <Card label="Pending amount" value={summary ? money(summary.pendingAmount) : "…"} />
        <Card label="Paid" value={summary ? money(summary.paidAmount) : "…"} />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search vendor, employee, or expense ID" className="flex-1 min-w-[200px] rounded-md border border-border px-3 py-2 text-sm" />
        <select value={department} onChange={(e) => { setDepartment(e.target.value); setPage(1); }} className="rounded-md border border-border px-3 py-2 text-sm">
          <option value="">All departments</option>
          {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
        <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} className="rounded-md border border-border px-3 py-2 text-sm">
          <option value="">All categories</option>
          {EXPENSE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select value={approvalStatus} onChange={(e) => { setApprovalStatus(e.target.value); setPage(1); }} className="rounded-md border border-border px-3 py-2 text-sm">
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>)}
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value)} className="rounded-md border border-border px-3 py-2 text-sm">
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="amountHigh">Highest amount</option>
          <option value="amountLow">Lowest amount</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-xl border border-border bg-white">
        <table className="w-full text-sm">
          <thead className="border-b border-border bg-slate-50">
            <tr>
              {["Expense ID", "Employee", "Category", "Vendor", "Amount", "Status", "Date", "Actions"].map((h) => (
                <th key={h} className="px-3 py-2 text-left text-xs font-medium text-slate-500">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan={8} className="px-3 py-8 text-center text-slate-400">Loading…</td></tr>
            ) : items.length === 0 ? (
              <tr><td colSpan={8} className="px-3 py-8 text-center text-slate-400">No expense records match your filters.</td></tr>
            ) : (
              items.map((x) => (
                <tr key={x.id} className="border-b border-border last:border-0 hover:bg-slate-50">
                  <td className="px-3 py-2 font-mono text-xs">{x.expenseCode}</td>
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-2">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-xs font-medium">{x.employee.initials}</span>
                      {x.employee.name}
                    </div>
                  </td>
                  <td className="px-3 py-2">{x.category}</td>
                  <td className="px-3 py-2">{x.vendor}</td>
                  <td className="px-3 py-2">{money(Number(x.amount))}</td>
                  <td className="px-3 py-2"><span className={`rounded-full px-2 py-0.5 text-xs ${statusStyle[x.approvalStatus]}`}>{x.approvalStatus}</span></td>
                  <td className="px-3 py-2">{new Date(x.expenseDate).toLocaleDateString()}</td>
                  <td className="px-3 py-2">
                    <div className="flex gap-2 text-xs">
                      {x.approvalStatus === "PENDING" && (
                        <>
                          <button onClick={() => setApproval.mutate({ id: x.id, approvalStatus: "APPROVED" })} className="text-green-600 hover:underline">Approve</button>
                          <button onClick={() => setApproval.mutate({ id: x.id, approvalStatus: "REJECTED" })} className="text-red-600 hover:underline">Reject</button>
                        </>
                      )}
                      <button onClick={() => { setActive(x); setDialogMode("edit"); }} className="text-primary hover:underline">Edit</button>
                      <button onClick={() => setDeleteTarget(x)} className="text-red-600 hover:underline">Delete</button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between text-sm text-slate-500">
        <span>Showing {items.length} of {data?.total ?? 0} records</span>
        <div className="flex items-center gap-2">
          <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded-md border border-border px-3 py-1 disabled:opacity-40">‹ Prev</button>
          <span>{page} / {totalPages}</span>
          <button disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} className="rounded-md border border-border px-3 py-1 disabled:opacity-40">Next ›</button>
        </div>
      </div>

      {dialogMode && (
        <ExpenseDialog
          title={dialogMode === "edit" ? "Edit expense" : "Add expense"}
          initial={dialogMode === "edit" && active ? { ...(active as any), amount: Number(active.amount), expenseDate: active.expenseDate.slice(0, 10) } : undefined}
          onCancel={() => { setDialogMode(null); setActive(null); }}
          onSave={handleSave}
          isPending={createExpense.isPending || updateExpense.isPending}
          error={(createExpense.error as Error)?.message || (updateExpense.error as Error)?.message}
        />
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-lg">
            <h2 className="mb-2 text-base font-semibold">Delete expense record</h2>
            <p className="text-sm text-slate-600">Are you sure you want to delete {deleteTarget.expenseCode}? This cannot be undone.</p>
            <div className="mt-4 flex justify-end gap-2">
              <button onClick={() => setDeleteTarget(null)} className="rounded-md border border-border px-4 py-2 text-sm">Cancel</button>
              <button onClick={() => deleteExpense.mutate(deleteTarget.id, { onSuccess: () => setDeleteTarget(null) })} disabled={deleteExpense.isPending} className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-60">
                {deleteExpense.isPending ? "Deleting…" : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Card({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-white p-3">
      <div className="text-xs text-slate-500">{label}</div>
      <div className="mt-1 text-lg font-semibold">{value}</div>
    </div>
  );
}
