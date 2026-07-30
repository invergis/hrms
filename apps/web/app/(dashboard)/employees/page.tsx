"use client";

import { useState } from "react";
import Link from "next/link";
import {
  useEmployees,
  useDeleteEmployee,
  useBulkDeleteEmployees,
  useRestoreEmployee,
  useRelatedCounts,
  type EmployeeListItem,
} from "@/hooks/use-employees";
import { DeleteEmployeeDialog } from "@/components/employee-delete-dialog";

const money = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);

const DEPARTMENTS = ["Engineering", "Operations", "Finance", "Sales"];
const PAGE_SIZE = 10;

export default function EmployeesPage() {
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("");
  const [status, setStatus] = useState("");
  const [includeDeleted, setIncludeDeleted] = useState(false);
  const [sortBy, setSortBy] = useState<"name" | "department" | "startDate" | "profit">("name");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [deleteTarget, setDeleteTarget] = useState<EmployeeListItem | null>(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);

  const { data, isLoading } = useEmployees({ search, department, status, includeDeleted, sortBy, sortDir, page, pageSize: PAGE_SIZE });
  const { data: relatedCounts } = useRelatedCounts(deleteTarget?.id);
  const deleteEmployee = useDeleteEmployee();
  const bulkDelete = useBulkDeleteEmployees();
  const restoreEmployee = useRestoreEmployee();

  const items = data?.items ?? [];
  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;

  function toggleSort(col: typeof sortBy) {
    if (sortBy === col) setSortDir(sortDir === "asc" ? "desc" : "asc");
    else {
      setSortBy(col);
      setSortDir("asc");
    }
  }

  function toggleSelect(id: string) {
    const next = new Set(selected);
    next.has(id) ? next.delete(id) : next.add(id);
    setSelected(next);
  }

  function toggleSelectAll() {
    if (selected.size === items.length) setSelected(new Set());
    else setSelected(new Set(items.map((e) => e.id)));
  }

  const SortHeader = ({ col, children }: { col: typeof sortBy; children: React.ReactNode }) => (
    <th className="cursor-pointer select-none px-3 py-2 text-left text-xs font-medium text-slate-500" onClick={() => toggleSort(col)}>
      {children} {sortBy === col ? (sortDir === "asc" ? "↑" : "↓") : ""}
    </th>
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold">Employees</h1>
          <p className="text-sm text-slate-500">{data ? `${data.total} employees in your organization` : "Loading…"}</p>
        </div>
        <Link href="/employees/new" className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">
          + Add Employee
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          placeholder="Search employee or department"
          className="flex-1 min-w-[200px] rounded-md border border-border px-3 py-2 text-sm"
        />
        <select value={department} onChange={(e) => { setDepartment(e.target.value); setPage(1); }} className="rounded-md border border-border px-3 py-2 text-sm">
          <option value="">All departments</option>
          {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="rounded-md border border-border px-3 py-2 text-sm">
          <option value="">All statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
        </select>
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <input type="checkbox" checked={includeDeleted} onChange={(e) => { setIncludeDeleted(e.target.checked); setPage(1); }} />
          Show deleted
        </label>
      </div>

      {selected.size > 0 && (
        <div className="flex items-center gap-3 rounded-md bg-slate-100 px-4 py-2 text-sm">
          <span>{selected.size} selected</span>
          <button onClick={() => setBulkDeleteOpen(true)} className="rounded-md border border-red-300 px-3 py-1 text-red-600">
            Delete Selected
          </button>
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-border bg-white">
        <table className="w-full text-sm">
          <thead className="border-b border-border bg-slate-50">
            <tr>
              <th className="w-10 px-3 py-2">
                <input type="checkbox" checked={items.length > 0 && selected.size === items.length} onChange={toggleSelectAll} />
              </th>
              <SortHeader col="name">Employee</SortHeader>
              <SortHeader col="department">Department</SortHeader>
              <th className="px-3 py-2 text-left text-xs font-medium text-slate-500">Payroll cost</th>
              <th className="px-3 py-2 text-left text-xs font-medium text-slate-500">Revenue</th>
              <SortHeader col="profit">Profit</SortHeader>
              <th className="px-3 py-2 text-left text-xs font-medium text-slate-500">Status</th>
              <th className="px-3 py-2 text-left text-xs font-medium text-slate-500">Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan={8} className="px-3 py-8 text-center text-slate-400">Loading…</td></tr>
            ) : items.length === 0 ? (
              <tr><td colSpan={8} className="px-3 py-8 text-center text-slate-400">No employees match your filters.</td></tr>
            ) : (
              items.map((e) => (
                <tr key={e.id} className="border-b border-border last:border-0 hover:bg-slate-50">
                  <td className="px-3 py-2">
                    {e.deleted === "NONE" && <input type="checkbox" checked={selected.has(e.id)} onChange={() => toggleSelect(e.id)} />}
                  </td>
                  <td className="px-3 py-2">
                    {e.deleted === "PERMANENT" ? (
                      <span className="text-slate-400">[Deleted Employee]</span>
                    ) : (
                      <Link href={`/employees/${e.id}`} className="flex items-center gap-2 hover:underline">
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-xs font-medium">{e.initials}</span>
                        {e.name}
                      </Link>
                    )}
                  </td>
                  <td className="px-3 py-2">{e.department}</td>
                  <td className="px-3 py-2">{money(e.payrollCost)}</td>
                  <td className="px-3 py-2">{money(e.revenue)}</td>
                  <td className={`px-3 py-2 font-medium ${e.profit < 0 ? "text-red-600" : ""}`}>{money(e.profit)}</td>
                  <td className="px-3 py-2">
                    {e.deleted !== "NONE" ? (
                      <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs">Deleted</span>
                    ) : (
                      <span className={`rounded-full px-2 py-0.5 text-xs ${e.status === "ACTIVE" ? "bg-green-100 text-green-700" : "bg-slate-200 text-slate-600"}`}>
                        {e.status === "ACTIVE" ? "Active" : "Inactive"}
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    {e.deleted !== "NONE" ? (
                      <button onClick={() => restoreEmployee.mutate(e.id)} className="text-xs text-primary hover:underline">↺ Restore</button>
                    ) : (
                      <button onClick={() => setDeleteTarget(e)} className="text-xs text-red-600 hover:underline">🗑 Delete</button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between text-sm text-slate-500">
        <span>Showing {items.length} of {data?.total ?? 0} employees</span>
        <div className="flex items-center gap-2">
          <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded-md border border-border px-3 py-1 disabled:opacity-40">‹ Previous</button>
          <span>{page} / {totalPages}</span>
          <button disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} className="rounded-md border border-border px-3 py-1 disabled:opacity-40">Next ›</button>
        </div>
      </div>

      {deleteTarget && (
        <DeleteEmployeeDialog
          title="Delete Employee"
          targetLabel={deleteTarget.name}
          relatedCounts={relatedCounts}
          isPending={deleteEmployee.isPending}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={(data) => {
            deleteEmployee.mutate({ id: deleteTarget.id, ...data }, { onSuccess: () => setDeleteTarget(null) });
          }}
        />
      )}

      {bulkDeleteOpen && (
        <DeleteEmployeeDialog
          title="Delete Selected Employees"
          targetLabel={`${selected.size} selected employees`}
          isPending={bulkDelete.isPending}
          onCancel={() => setBulkDeleteOpen(false)}
          onConfirm={(data) => {
            bulkDelete.mutate({ ids: Array.from(selected), ...data }, {
              onSuccess: () => { setBulkDeleteOpen(false); setSelected(new Set()); },
            });
          }}
        />
      )}
    </div>
  );
}
