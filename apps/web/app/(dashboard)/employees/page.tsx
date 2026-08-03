"use client";

import { useState } from "react";
import Link from "next/link";
import {
  useEmployees, useDeleteEmployee, useBulkDeleteEmployees, useRestoreEmployee, useRelatedCounts,
  type EmployeeListItem,
} from "@/hooks/use-employees";
import { DeleteEmployeeDialog } from "@/components/employee-delete-dialog";

const money = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n || 0);

const DEPARTMENTS = ["Engineering", "Operations", "Finance", "Sales"];
const PAGE_SIZE = 12;

export default function EmployeesPage() {
  const [view, setView] = useState<"cards" | "table">("cards");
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
  const activeCount = items.filter((e) => e.status === "ACTIVE" && e.deleted === "NONE").length;

  function toggleSort(col: typeof sortBy) {
    if (sortBy === col) setSortDir(sortDir === "asc" ? "desc" : "asc");
    else { setSortBy(col); setSortDir("asc"); }
  }

  function toggleSelect(id: string) {
    const next = new Set(selected);
    next.has(id) ? next.delete(id) : next.add(id);
    setSelected(next);
  }

  return (
    <div>
      <header className="mb-[25px] flex flex-wrap items-center justify-between gap-[18px]">
        <div>
          <h1 className="page-title">Employees</h1>
          <div className="subtitle">Manage your employee directory and review individual profitability.</div>
          {data && <div className="subtitle mt-[3px] font-semibold">{data.total} employees · {activeCount} active on this page</div>}
        </div>
        <div className="flex flex-wrap gap-[9px]">
          <Link href="/dashboard" className="btn-secondary">← Dashboard</Link>
          <Link href="/employees/new" className="btn-primary">＋ Add employee</Link>
        </div>
      </header>

      <section className="panel">
        <div className="panel-head flex-wrap">
          <div>
            <h2 className="panel-title">Employee directory</h2>
            <div className="subtitle">{data ? `Showing ${items.length} of ${data.total}` : "Loading…"}</div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex overflow-hidden rounded-lg border border-line">
              <button
                onClick={() => setView("cards")}
                className={`px-3 py-1.5 text-[12px] font-semibold ${view === "cards" ? "bg-blue text-white" : "bg-white text-[#526176] hover:bg-[#f3f6fb]"}`}
              >▦ Cards</button>
              <button
                onClick={() => setView("table")}
                className={`px-3 py-1.5 text-[12px] font-semibold ${view === "table" ? "bg-blue text-white" : "bg-white text-[#526176] hover:bg-[#f3f6fb]"}`}
              >▤ Table</button>
            </div>
            <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="input min-w-[170px]">
              <option value="">All Employees</option>
              <option value="ACTIVE">Active Employees</option>
              <option value="INACTIVE">Inactive Employees</option>
            </select>
            <select value={department} onChange={(e) => { setDepartment(e.target.value); setPage(1); }} className="input">
              <option value="">All departments</option>
              {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
            <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search employees" className="input" />
            <label className="flex items-center gap-2 text-[12px] font-semibold text-muted">
              <input type="checkbox" checked={includeDeleted} onChange={(e) => { setIncludeDeleted(e.target.checked); setPage(1); }} />
              Show Deleted Employees
            </label>
          </div>
        </div>

        {selected.size > 0 && (
          <div className="mx-[18px] mb-3 flex items-center gap-2.5 rounded-lg bg-blue-soft px-3 py-2 text-[12px] font-semibold text-[#0b5189]">
            <span>{selected.size} selected</span>
            <button onClick={() => setBulkDeleteOpen(true)} className="icon-btn-danger">Delete Selected</button>
            <button onClick={() => setSelected(new Set())} className="btn-link">Clear</button>
          </div>
        )}

        {view === "cards" ? (
          <div className="p-[18px] pt-0">
            {isLoading ? (
              <p className="py-8 text-center text-muted">Loading…</p>
            ) : items.length === 0 ? (
              <p className="py-8 text-center text-muted">No employees match your filters.</p>
            ) : (
              <div className="grid gap-[13px] sm:grid-cols-2 lg:grid-cols-3">
                {items.map((e) => {
                  const isInactive = e.status === "INACTIVE" || e.deleted !== "NONE";
                  return (
                    <div key={e.id} className={`rounded-[10px] border border-line bg-white p-[15px] transition-shadow hover:border-[#3d92d4] hover:shadow-[0_4px_12px_#0E65A726] ${isInactive ? "bg-[#f0f1f4] opacity-[.82] hover:opacity-100" : ""}`}>
                      <div className="mb-2.5">
                        {e.deleted !== "NONE" ? (
                          <span className="status-neutral">Deleted</span>
                        ) : (
                          <span className={e.status === "ACTIVE" ? "status-positive" : "status-neutral"}>{e.status === "ACTIVE" ? "Active" : "Inactive"}</span>
                        )}
                      </div>
                      <div className="mb-3.5 flex items-center gap-2.5">
                        <span className="grid h-[38px] w-[38px] place-items-center rounded-full bg-[#e7f1f9] text-[12px] font-bold text-[#0E65A7]">{e.initials}</span>
                        <div className="min-w-0">
                          {e.deleted === "PERMANENT" ? (
                            <strong className="block truncate text-muted">[Deleted Employee]</strong>
                          ) : (
                            <Link href={`/employees/${e.id}`} className="block truncate font-bold text-ink hover:text-blue hover:underline">{e.name}</Link>
                          )}
                          <small className="text-muted">{e.department}</small>
                        </div>
                      </div>
                      <div className="flex justify-between border-t border-line pt-2.5 text-[12px] text-muted">
                        <span>Profit</span>
                        <b className={e.profit < 0 ? "text-bad" : "text-good"}>{money(e.profit)}</b>
                      </div>
                      <div className="mt-2.5 flex gap-1.5">
                        {e.deleted !== "NONE" ? (
                          <button onClick={() => restoreEmployee.mutate(e.id)} className="icon-btn">↺ Restore</button>
                        ) : (
                          <>
                            <Link href={`/employees/${e.id}`} className="icon-btn">View</Link>
                            <button onClick={() => setDeleteTarget(e)} className="icon-btn-danger">🗑 Delete</button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <div className="overflow-auto">
            <table className="data-table min-w-[900px]">
              <thead>
                <tr>
                  <th className="w-8 text-center">
                    <input type="checkbox" checked={items.length > 0 && selected.size === items.length}
                      onChange={() => setSelected(selected.size === items.length ? new Set() : new Set(items.map((e) => e.id)))} />
                  </th>
                  <th className="cursor-pointer" onClick={() => toggleSort("name")}>Employee {sortBy === "name" ? (sortDir === "asc" ? "↑" : "↓") : ""}</th>
                  <th className="cursor-pointer" onClick={() => toggleSort("department")}>Department {sortBy === "department" ? (sortDir === "asc" ? "↑" : "↓") : ""}</th>
                  <th>Payroll cost</th>
                  <th>Other expenses</th>
                  <th>Revenue</th>
                  <th className="cursor-pointer" onClick={() => toggleSort("profit")}>Profit {sortBy === "profit" ? (sortDir === "asc" ? "↑" : "↓") : ""}</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr><td colSpan={9} className="py-8 text-center text-muted">Loading…</td></tr>
                ) : items.length === 0 ? (
                  <tr><td colSpan={9} className="py-8 text-center text-muted">No employees match your filters.</td></tr>
                ) : items.map((e) => (
                  <tr key={e.id}>
                    <td className="text-center">
                      {e.deleted === "NONE" && <input type="checkbox" checked={selected.has(e.id)} onChange={() => toggleSelect(e.id)} />}
                    </td>
                    <td>
                      {e.deleted === "PERMANENT" ? (
                        <span className="text-muted">[Deleted Employee]</span>
                      ) : (
                        <Link href={`/employees/${e.id}`} className="flex items-center gap-[9px] font-bold text-ink hover:text-blue">
                          <span className="avatar-sm">{e.initials}</span>{e.name}
                        </Link>
                      )}
                    </td>
                    <td>{e.department}</td>
                    <td>{money(e.payrollCost)}</td>
                    <td>{money(e.expenseCost)}</td>
                    <td>{money(e.revenue)}</td>
                    <td className={`font-bold ${e.profit < 0 ? "text-bad" : ""}`}>{money(e.profit)}</td>
                    <td>
                      {e.deleted !== "NONE" ? <span className="status-neutral">Deleted</span>
                        : <span className={e.status === "ACTIVE" ? "status-positive" : "status-neutral"}>{e.status === "ACTIVE" ? "Active" : "Inactive"}</span>}
                    </td>
                    <td>
                      <div className="flex gap-1.5">
                        {e.deleted !== "NONE" ? (
                          <button onClick={() => restoreEmployee.mutate(e.id)} className="icon-btn">↺ Restore</button>
                        ) : (
                          <button onClick={() => setDeleteTarget(e)} className="icon-btn-danger">🗑 Delete</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="table-foot">
          <span>Showing {items.length} of {data?.total ?? 0} employees</span>
          <span className="flex items-center gap-1.5">
            <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded-md border border-line bg-white px-2.5 py-[5px] font-semibold text-[#526176] disabled:opacity-40">‹ Previous</button>
            <strong>{page}</strong> / {totalPages}
            <button disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} className="rounded-md border border-line bg-white px-2.5 py-[5px] font-semibold text-[#526176] disabled:opacity-40">Next ›</button>
          </span>
        </div>
      </section>

      {deleteTarget && (
        <DeleteEmployeeDialog
          title="Delete Employee"
          targetLabel={deleteTarget.name}
          relatedCounts={relatedCounts}
          isPending={deleteEmployee.isPending}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={(d) => deleteEmployee.mutate({ id: deleteTarget.id, ...d }, { onSuccess: () => setDeleteTarget(null) })}
        />
      )}

      {bulkDeleteOpen && (
        <DeleteEmployeeDialog
          title="Delete Selected Employees"
          targetLabel={`${selected.size} selected employees`}
          isPending={bulkDelete.isPending}
          onCancel={() => setBulkDeleteOpen(false)}
          onConfirm={(d) => bulkDelete.mutate({ ids: Array.from(selected), ...d }, {
            onSuccess: () => { setBulkDeleteOpen(false); setSelected(new Set()); },
          })}
        />
      )}
    </div>
  );
}
