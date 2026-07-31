"use client";

import { useState } from "react";
import {
  usePayrollList,
  usePayrollSummary,
  useCreatePayroll,
  useUpdatePayroll,
  useDuplicatePayroll,
  useDeletePayroll,
  type PayrollListItem,
} from "@/hooks/use-payroll";
import { PayrollDialog, type PayrollFormValues } from "@/components/payroll-dialog";

const money = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);

const DEPARTMENTS = ["Engineering", "Operations", "Finance", "Sales"];
const STATUSES = ["DRAFT", "PENDING", "PAID", "CANCELLED"];
const METHODS = [
  { value: "CASH", label: "Cash" },
  { value: "CHECK", label: "Check" },
  { value: "BANK_TRANSFER", label: "Bank Transfer" },
];
const PAGE_SIZE = 10;

const statusStyle: Record<string, string> = {
  DRAFT: "bg-slate-200 text-slate-600",
  PENDING: "bg-amber-100 text-amber-700",
  PAID: "bg-green-100 text-green-700",
  CANCELLED: "bg-red-100 text-red-700",
};

export default function PayrollPage() {
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("");
  const [status, setStatus] = useState("");
  const [method, setMethod] = useState("");
  const [sort, setSort] = useState<"newest" | "oldest" | "grossHigh" | "netHigh">("newest");
  const [page, setPage] = useState(1);
  const [dialogMode, setDialogMode] = useState<"add" | "edit" | null>(null);
  const [activeRecord, setActiveRecord] = useState<PayrollListItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PayrollListItem | null>(null);
  const [viewRecord, setViewRecord] = useState<PayrollListItem | null>(null);

  const { data, isLoading } = usePayrollList({ search, department, status, method, sort, page, pageSize: PAGE_SIZE });
  const { data: summary } = usePayrollSummary();
  const createPayroll = useCreatePayroll();
  const updatePayroll = useUpdatePayroll(activeRecord?.id ?? "");
  const duplicatePayroll = useDuplicatePayroll();
  const deletePayroll = useDeletePayroll();

  const items = data?.items ?? [];
  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;

  function handleSave(values: PayrollFormValues) {
    if (dialogMode === "edit" && activeRecord) {
      updatePayroll.mutate(values, { onSuccess: () => { setDialogMode(null); setActiveRecord(null); } });
    } else {
      createPayroll.mutate(values, { onSuccess: () => setDialogMode(null) });
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold">Payroll</h1>
          <p className="text-sm text-slate-500">{data ? `${data.total} payroll records` : "Loading…"}</p>
        </div>
        <button onClick={() => setDialogMode("add")} className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">
          + Add Payroll
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-6">
        <SummaryCard label="Total gross" value={summary ? money(summary.totalGross) : "…"} />
        <SummaryCard label="Total net" value={summary ? money(summary.totalNet) : "…"} />
        <SummaryCard label="Total expense" value={summary ? money(summary.totalExpense) : "…"} />
        <SummaryCard label="Employees paid" value={summary ? String(summary.uniqueEmployees) : "…"} />
        <SummaryCard label="Pending" value={summary ? String(summary.pending) : "…"} />
        <SummaryCard label="Completed" value={summary ? String(summary.completed) : "…"} />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          placeholder="Search employee or payroll ID"
          className="flex-1 min-w-[200px] rounded-md border border-border px-3 py-2 text-sm"
        />
        <select value={department} onChange={(e) => { setDepartment(e.target.value); setPage(1); }} className="rounded-md border border-border px-3 py-2 text-sm">
          <option value="">All departments</option>
          {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="rounded-md border border-border px-3 py-2 text-sm">
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>)}
        </select>
        <select value={method} onChange={(e) => { setMethod(e.target.value); setPage(1); }} className="rounded-md border border-border px-3 py-2 text-sm">
          <option value="">All methods</option>
          {METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value as any)} className="rounded-md border border-border px-3 py-2 text-sm">
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="grossHigh">Highest gross</option>
          <option value="netHigh">Highest net</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-xl border border-border bg-white">
        <table className="w-full text-sm">
          <thead className="border-b border-border bg-slate-50">
            <tr>
              <th className="px-3 py-2 text-left text-xs font-medium text-slate-500">Payroll ID</th>
              <th className="px-3 py-2 text-left text-xs font-medium text-slate-500">Employee</th>
              <th className="px-3 py-2 text-left text-xs font-medium text-slate-500">Department</th>
              <th className="px-3 py-2 text-left text-xs font-medium text-slate-500">Gross</th>
              <th className="px-3 py-2 text-left text-xs font-medium text-slate-500">Net</th>
              <th className="px-3 py-2 text-left text-xs font-medium text-slate-500">Expense</th>
              <th className="px-3 py-2 text-left text-xs font-medium text-slate-500">Method</th>
              <th className="px-3 py-2 text-left text-xs font-medium text-slate-500">Status</th>
              <th className="px-3 py-2 text-left text-xs font-medium text-slate-500">Date</th>
              <th className="px-3 py-2 text-left text-xs font-medium text-slate-500">Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan={10} className="px-3 py-8 text-center text-slate-400">Loading…</td></tr>
            ) : items.length === 0 ? (
              <tr><td colSpan={10} className="px-3 py-8 text-center text-slate-400">No payroll records match your filters.</td></tr>
            ) : (
              items.map((p) => (
                <tr key={p.id} className="border-b border-border last:border-0 hover:bg-slate-50">
                  <td className="px-3 py-2 font-mono text-xs">{p.payrollCode}</td>
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-2">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-xs font-medium">{p.employee.initials}</span>
                      {p.employee.name}
                    </div>
                  </td>
                  <td className="px-3 py-2">{p.department}</td>
                  <td className="px-3 py-2">{money(p.gross)}</td>
                  <td className="px-3 py-2">{money(p.net)}</td>
                  <td className="px-3 py-2">{money(p.expense)}</td>
                  <td className="px-3 py-2">{p.method.replace("_", " ")}</td>
                  <td className="px-3 py-2"><span className={`rounded-full px-2 py-0.5 text-xs ${statusStyle[p.status]}`}>{p.status}</span></td>
                  <td className="px-3 py-2">{new Date(p.payrollDate).toLocaleDateString()}</td>
                  <td className="px-3 py-2">
                    <div className="flex gap-2 text-xs">
                      <button onClick={() => setViewRecord(p)} className="text-primary hover:underline">View</button>
                      <button onClick={() => { setActiveRecord(p); setDialogMode("edit"); }} className="text-primary hover:underline">Edit</button>
                      <button onClick={() => duplicatePayroll.mutate(p.id)} className="text-slate-500 hover:underline">Duplicate</button>
                      <button onClick={() => setDeleteTarget(p)} className="text-red-600 hover:underline">Delete</button>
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
        <PayrollDialog
          title={dialogMode === "edit" ? "Edit payroll" : "Add payroll"}
          initial={
            dialogMode === "edit" && activeRecord
              ? {
                  ...(activeRecord as any),
                  periodStart: activeRecord.periodStart.slice(0, 10),
                  periodEnd: activeRecord.periodEnd.slice(0, 10),
                  payrollDate: activeRecord.payrollDate.slice(0, 10),
                }
              : undefined
          }
          onCancel={() => { setDialogMode(null); setActiveRecord(null); }}
          onSave={handleSave}
          isPending={createPayroll.isPending || updatePayroll.isPending}
          error={(createPayroll.error as Error)?.message || (updatePayroll.error as Error)?.message}
        />
      )}

      {viewRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-lg">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold">Payroll record</h2>
              <button onClick={() => setViewRecord(null)} className="text-slate-400 hover:text-slate-600">×</button>
            </div>
            <div className="space-y-1 text-sm">
              <Row label="Payroll ID" value={viewRecord.payrollCode} />
              <Row label="Employee" value={viewRecord.employee.name} />
              <Row label="Department" value={viewRecord.department} />
              <Row label="Gross pay" value={money(viewRecord.gross)} />
              <Row label="Net pay" value={money(viewRecord.net)} />
              <Row label="Payroll expense" value={money(viewRecord.expense)} />
              <Row label="Method" value={viewRecord.method.replace("_", " ")} />
              <Row label="Status" value={viewRecord.status} />
              <Row label="Date" value={new Date(viewRecord.payrollDate).toLocaleDateString()} />
            </div>
            <div className="mt-4 flex justify-end">
              <button onClick={() => setViewRecord(null)} className="rounded-md border border-border px-4 py-2 text-sm">Close</button>
            </div>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-lg">
            <h2 className="mb-2 text-base font-semibold">Delete payroll record</h2>
            <p className="text-sm text-slate-600">Are you sure you want to delete {deleteTarget.payrollCode}? This cannot be undone.</p>
            <div className="mt-4 flex justify-end gap-2">
              <button onClick={() => setDeleteTarget(null)} className="rounded-md border border-border px-4 py-2 text-sm">Cancel</button>
              <button
                onClick={() => deletePayroll.mutate(deleteTarget.id, { onSuccess: () => setDeleteTarget(null) })}
                disabled={deletePayroll.isPending}
                className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
              >
                {deletePayroll.isPending ? "Deleting…" : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-white p-3">
      <div className="text-xs text-slate-500">{label}</div>
      <div className="mt-1 text-lg font-semibold">{value}</div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between border-b border-border py-1.5 last:border-0">
      <span className="text-slate-500">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}
