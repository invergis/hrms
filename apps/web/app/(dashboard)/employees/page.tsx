"use client";

import { useState } from "react";
import Link from "next/link";
import {
  useEmployees, useDeleteEmployee, useBulkDeleteEmployees, useRestoreEmployee, useRelatedCounts,
  type EmployeeListItem,
} from "@/hooks/use-employees";
import { useDashboardSummary } from "@/hooks/use-dashboard";
import { DeleteEmployeeDialog } from "@/components/employee-delete-dialog";
import { PageHeader, Metric, Panel, TableFoot, Avatar, EmptyRow } from "@/components/ui";
import {
  IconUsers, IconUser, IconWallet, IconTrendingUp, IconDollar,
  IconSearch, IconPlus, IconArrowLeft, IconDownload, IconDashboard, IconChart,
} from "@/components/icons";

const money = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n || 0);

const DEPARTMENTS = ["Engineering", "Operations", "Finance", "Sales"];
const PAGE_SIZE = 12;

export default function EmployeesPage() {
  const [view, setView] = useState<"cards" | "table">("table");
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
  const { data: summary } = useDashboardSummary();
  const { data: relatedCounts } = useRelatedCounts(deleteTarget?.id);
  const deleteEmployee = useDeleteEmployee();
  const bulkDelete = useBulkDeleteEmployees();
  const restoreEmployee = useRestoreEmployee();

  const items = data?.items ?? [];
  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;

  function toggleSort(col: typeof sortBy) {
    if (sortBy === col) setSortDir(sortDir === "asc" ? "desc" : "asc");
    else { setSortBy(col); setSortDir("asc"); }
  }

  function toggleSelect(id: string) {
    const next = new Set(selected);
    next.has(id) ? next.delete(id) : next.add(id);
    setSelected(next);
  }

  function exportCsv() {
    const header = ["Employee", "Department", "Payroll cost", "Other expenses", "Revenue", "Profit", "Status"];
    const lines = items.map((e) =>
      [e.name, e.department, e.payrollCost, e.expenseCost, e.revenue, e.profit, e.status].join(","));
    const blob = new Blob([[header.join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url; link.download = "employees.csv"; link.click();
    URL.revokeObjectURL(url);
  }

  const SortHeader = ({ col, children }: { col: typeof sortBy; children: React.ReactNode }) => (
    <th className="cursor-pointer select-none" onClick={() => toggleSort(col)}>
      {children} {sortBy === col ? (sortDir === "asc" ? "↑" : "↓") : ""}
    </th>
  );

  return (
    <div>
      <PageHeader
        title="Employees"
        subtitle="Manage your employee directory and review individual profitability."
        actions={
          <>
            <Link href="/dashboard" className="btn-secondary">
              <IconArrowLeft /> Dashboard
            </Link>
            <button onClick={exportCsv} className="btn-secondary">
              <IconDownload /> Export CSV
            </button>
            <Link href="/employees/new" className="btn-primary">
              <IconPlus /> Add employee
            </Link>
          </>
        }
      />

      <section className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Metric
          label="Total employees" tone="blue" icon={<IconUsers size={20} />}
          value={summary?.employeeCount ?? "…"}
          note={summary ? `${summary.activeEmployeeCount} active this period` : ""}
        />
        <Metric
          label="Payroll cost" tone="blue" icon={<IconDollar size={20} />}
          value={summary ? money(summary.payrollCost) : "…"}
          note="Includes employer liability"
        />
        <Metric
          label="Other expenses" tone="purple" icon={<IconWallet size={20} />}
          value={summary ? money(summary.expenseCost) : "…"}
          note="Training, travel & software"
        />
        <Metric
          label="Revenue generated" tone="green" icon={<IconTrendingUp size={20} />}
          value={summary ? money(summary.revenueTotal) : "…"}
          note="Across all invoices"
        />
        <Metric
          label="Net profit"
          tone={(summary?.profitTotal ?? 0) < 0 ? "red" : "green"}
          icon={<IconChart size={20} />}
          value={summary ? money(summary.profitTotal) : "…"}
          note={summary ? `${summary.marginPercent.toFixed(1)}% margin` : ""}
          good
        />
      </section>

      <section className="filters">
        <span className="relative flex min-w-[220px] flex-1 items-center sm:max-w-[300px]">
          <IconSearch className="pointer-events-none absolute left-3 text-muted" />
          <input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search employees"
            className="input w-full pl-9"
          />
        </span>

        <label className="filter-label flex items-center gap-2">
          STATUS
          <select
            value={status}
            onChange={(e) => { setStatus(e.target.value); setPage(1); }}
            className="input min-w-[160px]"
          >
            <option value="">All employees</option>
            <option value="ACTIVE">Active only</option>
            <option value="INACTIVE">Inactive only</option>
          </select>
        </label>

        <label className="filter-label flex items-center gap-2">
          DEPARTMENT
          <select
            value={department}
            onChange={(e) => { setDepartment(e.target.value); setPage(1); }}
            className="input min-w-[150px]"
          >
            <option value="">All departments</option>
            {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </label>

        <label className="flex cursor-pointer items-center gap-2 text-[12px] font-semibold text-muted">
          <input
            type="checkbox"
            checked={includeDeleted}
            onChange={(e) => { setIncludeDeleted(e.target.checked); setPage(1); }}
          />
          Show deleted
        </label>

        <span className="flex-1" />

        <div className="flex overflow-hidden rounded-[9px] border border-[#dde4ee]">
          <button
            onClick={() => setView("cards")}
            className={`flex items-center gap-1.5 px-3 py-[9px] text-[12.5px] font-semibold transition-colors ${
              view === "cards" ? "bg-blue text-white" : "bg-white text-[#526176] hover:bg-[#f5f8fc]"
            }`}
          >
            <IconDashboard size={14} /> Cards
          </button>
          <button
            onClick={() => setView("table")}
            className={`flex items-center gap-1.5 px-3 py-[9px] text-[12.5px] font-semibold transition-colors ${
              view === "table" ? "bg-blue text-white" : "bg-white text-[#526176] hover:bg-[#f5f8fc]"
            }`}
          >
            <IconChart size={14} /> Table
          </button>
        </div>
      </section>

      {selected.size > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-3 rounded-[12px] bg-blue-soft px-4 py-3 text-[13px] font-semibold text-[#0b5189]">
          <span>{selected.size} selected</span>
          <button onClick={() => setBulkDeleteOpen(true)} className="icon-btn-danger">Delete selected</button>
          <button onClick={() => setSelected(new Set())} className="btn-link">Clear selection</button>
        </div>
      )}

      <Panel
        title="Employee directory"
        subtitle={data ? `Showing ${items.length} of ${data.total}` : "Loading…"}
      >
        {view === "cards" ? (
          <div className="px-5 pb-5">
            {isLoading ? (
              <p className="py-10 text-center text-muted">Loading…</p>
            ) : items.length === 0 ? (
              <p className="py-10 text-center text-muted">No employees match your filters.</p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {items.map((e) => {
                  const isInactive = e.status === "INACTIVE" || e.deleted !== "NONE";
                  return (
                    <div
                      key={e.id}
                      className={`rounded-[12px] border border-line/70 bg-white p-4 transition-all hover:border-blue-bright hover:shadow-[0_6px_20px_rgba(14,101,167,.12)] ${
                        isInactive ? "opacity-70" : ""
                      }`}
                    >
                      <div className="mb-3 flex items-start justify-between">
                        {e.deleted !== "NONE"
                          ? <span className="status-neutral">Deleted</span>
                          : <span className={e.status === "ACTIVE" ? "status-positive" : "status-neutral"}>
                              {e.status === "ACTIVE" ? "Active" : "Inactive"}
                            </span>}
                      </div>
                      <div className="mb-4 flex items-center gap-3">
                        <span className="grid h-11 w-11 place-items-center rounded-full bg-blue-soft text-[13px] font-bold text-blue">
                          {e.initials}
                        </span>
                        <div className="min-w-0">
                          {e.deleted === "PERMANENT"
                            ? <strong className="block truncate text-muted">[Deleted employee]</strong>
                            : <Link href={`/employees/${e.id}`} className="block truncate font-semibold text-ink hover:text-blue">
                                {e.name}
                              </Link>}
                          <small className="text-muted">{e.department}</small>
                        </div>
                      </div>
                      <div className="flex items-center justify-between border-t border-line pt-3 text-[12.5px]">
                        <span className="text-muted">Profit</span>
                        <b className={e.profit < 0 ? "text-bad" : "text-good"}>{money(e.profit)}</b>
                      </div>
                      <div className="mt-3 flex gap-2">
                        {e.deleted !== "NONE" ? (
                          <button onClick={() => restoreEmployee.mutate(e.id)} className="icon-btn">Restore</button>
                        ) : (
                          <>
                            <Link href={`/employees/${e.id}`} className="icon-btn">View</Link>
                            <button onClick={() => setDeleteTarget(e)} className="icon-btn-danger">Delete</button>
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
          <div className="overflow-x-auto">
            <table className="data-table min-w-[980px]">
              <thead>
                <tr>
                  <th className="w-10 text-center">
                    <input
                      type="checkbox"
                      checked={items.length > 0 && selected.size === items.length}
                      onChange={() => setSelected(selected.size === items.length ? new Set() : new Set(items.map((e) => e.id)))}
                    />
                  </th>
                  <SortHeader col="name">Employee</SortHeader>
                  <SortHeader col="department">Department</SortHeader>
                  <th>Payroll cost</th>
                  <th>Other expenses</th>
                  <th>Revenue</th>
                  <SortHeader col="profit">Profit</SortHeader>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? <EmptyRow colSpan={9} message="Loading…" />
                  : items.length === 0 ? <EmptyRow colSpan={9} message="No employees match your filters." />
                  : items.map((e) => (
                    <tr key={e.id}>
                      <td className="text-center">
                        {e.deleted === "NONE" && (
                          <input type="checkbox" checked={selected.has(e.id)} onChange={() => toggleSelect(e.id)} />
                        )}
                      </td>
                      <td>
                        {e.deleted === "PERMANENT" ? (
                          <span className="text-muted">[Deleted employee]</span>
                        ) : (
                          <Link href={`/employees/${e.id}`} className="flex items-center gap-2.5 font-semibold text-ink hover:text-blue">
                            <Avatar initials={e.initials} />{e.name}
                          </Link>
                        )}
                      </td>
                      <td>{e.department}</td>
                      <td>{money(e.payrollCost)}</td>
                      <td>{money(e.expenseCost)}</td>
                      <td>{money(e.revenue)}</td>
                      <td className={`font-bold ${e.profit < 0 ? "text-bad" : "text-good"}`}>{money(e.profit)}</td>
                      <td>
                        {e.deleted !== "NONE"
                          ? <span className="status-neutral">Deleted</span>
                          : <span className={e.status === "ACTIVE" ? "status-positive" : "status-neutral"}>
                              {e.status === "ACTIVE" ? "Active" : "Inactive"}
                            </span>}
                      </td>
                      <td>
                        <div className="flex gap-1.5">
                          {e.deleted !== "NONE" ? (
                            <button onClick={() => restoreEmployee.mutate(e.id)} className="icon-btn">Restore</button>
                          ) : (
                            <>
                              <Link href={`/employees/${e.id}`} className="icon-btn">View</Link>
                              <button onClick={() => setDeleteTarget(e)} className="icon-btn-danger">Delete</button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}

        <TableFoot
          showing={items.length} total={data?.total ?? 0} page={page} totalPages={totalPages}
          label="employees" onPrev={() => setPage((p) => p - 1)} onNext={() => setPage((p) => p + 1)}
        />
      </Panel>

      {deleteTarget && (
        <DeleteEmployeeDialog
          title="Delete employee"
          targetLabel={deleteTarget.name}
          relatedCounts={relatedCounts}
          isPending={deleteEmployee.isPending}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={(d) => deleteEmployee.mutate({ id: deleteTarget.id, ...d }, { onSuccess: () => setDeleteTarget(null) })}
        />
      )}

      {bulkDeleteOpen && (
        <DeleteEmployeeDialog
          title="Delete selected employees"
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
