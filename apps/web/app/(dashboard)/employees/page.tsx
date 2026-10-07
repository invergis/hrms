"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useEmployees, useEmployeeSummary, useDeleteEmployee, useBulkDeleteEmployees, useRestoreEmployee, useRelatedCounts,
  type EmployeeListItem, type EmployeeSort,
} from "@/hooks/use-employees";
import { DeleteEmployeeDialog } from "@/components/employee-delete-dialog";
import { EmployeesTabs } from "@/components/employees-tabs";
import { PageHeader, Metric, Avatar, TableFoot } from "@/components/ui";
import { IconPlus, IconDownload, IconSearch, IconUsers, IconUser, IconArrowLeft, IconX } from "@/components/icons";
import { EMPLOYMENT_OPTIONS, employmentLabel, formatDate, locationText } from "@/components/employee-ui";

const PAGE_SIZE = 15;

const SORTS: { value: string; label: string; sortBy: EmployeeSort; sortDir: "asc" | "desc" }[] = [
  { value: "name-asc", label: "Name A–Z", sortBy: "name", sortDir: "asc" },
  { value: "name-desc", label: "Name Z–A", sortBy: "name", sortDir: "desc" },
  { value: "start-desc", label: "Newest hires", sortBy: "startDate", sortDir: "desc" },
  { value: "start-asc", label: "Longest serving", sortBy: "startDate", sortDir: "asc" },
  { value: "dept-asc", label: "Department", sortBy: "department", sortDir: "asc" },
  { value: "title-asc", label: "Job title", sortBy: "title", sortDir: "asc" },
];

type StatusFilter = "" | "ACTIVE" | "INACTIVE";

/** Waits for typing to pause before searching. */
function useDebounced<T>(value: T, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return v;
}

export default function EmployeesPage() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  // Opens on everyone, with active employees listed first (the API orders
  // active → inactive → deleted ahead of the chosen sort).
  const [status, setStatus] = useState<StatusFilter>("");
  const [includeDeleted, setIncludeDeleted] = useState(false);
  const [department, setDepartment] = useState("");
  const [employment, setEmployment] = useState("");
  const [sort, setSort] = useState("name-asc");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [deleteTarget, setDeleteTarget] = useState<EmployeeListItem | null>(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);

  const q = useDebounced(search.trim());
  const { sortBy, sortDir } = SORTS.find((s) => s.value === sort)!;
  const { data, isLoading, isFetching } = useEmployees({ search: q, status, includeDeleted, department, employment, sortBy, sortDir, page, pageSize: PAGE_SIZE });
  const { data: summary } = useEmployeeSummary();
  const { data: relatedCounts } = useRelatedCounts(deleteTarget?.id);
  const deleteEmployee = useDeleteEmployee();
  const bulkDelete = useBulkDeleteEmployees();
  const restoreEmployee = useRestoreEmployee();

  const items = data?.items ?? [];
  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;
  const filtered = !!(q || status || department || employment || includeDeleted);
  const activeCount = items.filter((e) => e.status === "ACTIVE" && e.deleted === "NONE").length;
  const selectable = items.filter((e) => e.deleted === "NONE");

  // Any filter change starts again from page 1 with nothing selected.
  const resetPaging = () => { setPage(1); setSelected(new Set()); };
  useEffect(resetPaging, [q]);
  const clearFilters = () => { setSearch(""); setStatus(""); setIncludeDeleted(false); setDepartment(""); setEmployment(""); resetPaging(); };

  function toggle(id: string) {
    setSelected((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  }

  function exportCsv() {
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = [
      ["Employee ID", "Name", "Job title", "Department", "Location", "Employment type", "Date of joining", "Status", "Email"],
      ...items.map((e) => [
        e.employeeCode, e.name, e.title, e.department, locationText(e), employmentLabel(e.employment),
        e.startDate?.slice(0, 10), e.deleted !== "NONE" ? "Deleted" : e.status === "ACTIVE" ? "Active" : "Inactive", e.email,
      ]),
    ];
    const url = URL.createObjectURL(new Blob([rows.map((r) => r.map(esc).join(",")).join("\n")], { type: "text/csv;charset=utf-8;" }));
    const a = document.createElement("a");
    a.href = url; a.download = "employees.csv"; a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <EmployeesTabs />
      <PageHeader
        title="Employees"
        subtitle="Manage your employee directory and review individual profitability."
        extra={data ? <div className="subtitle mt-[3px] font-semibold">{data.total} employees · {activeCount} active on this page</div> : undefined}
        actions={
          <>
            <Link href="/dashboard" className="btn-secondary"><IconArrowLeft /> Dashboard</Link>
            <button onClick={exportCsv} disabled={!items.length} className="btn-secondary"><IconDownload /> Export CSV</button>
            <Link href="/employees/new" className="btn-primary"><IconPlus /> Add employee</Link>
          </>
        }
      />

      <section className="metric-row md:grid-cols-3 xl:grid-cols-5">
        <Metric label="Total employees" tone="blue" icon={<IconUsers size={20} />} value={summary?.total ?? "…"} note="Excluding deleted" />
        <Metric label="Active" tone="green" icon={<IconUser size={20} />} value={summary?.active ?? "…"} note="Currently employed" good />
        <Metric label="Inactive" tone="slate" icon={<IconUser size={20} />} value={summary?.inactive ?? "…"} note="No longer active" />
        <Metric label="Deleted" tone="red" icon={<IconUser size={20} />} value={summary?.deleted ?? "…"} note="Soft or permanently removed" />
        <Metric
          label="On visa" tone="purple" icon={<IconUsers size={20} />} value={summary?.onVisa ?? "…"}
          note={summary?.topVisaType ? `Most common: ${summary.topVisaType} (${summary.topVisaCount})` : "No visa data recorded"}
        />
      </section>

      <section className="panel" aria-busy={isLoading || isFetching}>
        <div className="panel-head flex-wrap gap-3">
          <div>
            <h2 className="panel-title">Employee directory</h2>
            <div className="subtitle">{data ? `Showing ${items.length} of ${data.total}` : "Loading…"}</div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select value={status} onChange={(e) => { setStatus(e.target.value as StatusFilter); resetPaging(); }} className="input h-10" aria-label="Status">
              <option value="">All Employees</option>
              <option value="ACTIVE">Active Employees</option>
              <option value="INACTIVE">Inactive Employees</option>
            </select>
            <select value={department} onChange={(e) => { setDepartment(e.target.value); resetPaging(); }} className="input h-10" aria-label="Department">
              <option value="">All departments</option>
              {summary?.departments.map((d) => <option key={d.name} value={d.name}>{d.name} ({d.count})</option>)}
            </select>
            <select value={employment} onChange={(e) => { setEmployment(e.target.value); resetPaging(); }} className="input h-10" aria-label="Employment type">
              <option value="">All employment types</option>
              {EMPLOYMENT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            <select value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }} className="input h-10" aria-label="Sort by">
              {SORTS.map((s) => <option key={s.value} value={s.value}>Sort: {s.label}</option>)}
            </select>
            <label className="relative flex min-w-[200px] items-center">
              <span className="sr-only">Search employees</span>
              <IconSearch className="pointer-events-none absolute left-3 text-muted" />
              <input
                type="search" value={search} onChange={(e) => setSearch(e.target.value)}
                placeholder="Search employees" className="input h-10 w-full pl-9"
              />
            </label>
            <label className="flex items-center gap-2 text-[12px] font-semibold text-muted">
              <input type="checkbox" checked={includeDeleted} onChange={(e) => { setIncludeDeleted(e.target.checked); resetPaging(); }} />
              Show Deleted Employees
            </label>
            {filtered && (
              <button onClick={clearFilters} className="btn-link inline-flex items-center gap-1 text-[12.5px]"><IconX size={13} /> Clear filters</button>
            )}
          </div>
        </div>

      {selected.size > 0 && (
        <div className="mx-[18px] mb-3 flex flex-wrap items-center gap-3 rounded-[10px] border border-[#cfe0f3] bg-blue-soft px-4 py-2.5 text-[13px] font-semibold text-link">
          <span>{selected.size} selected</span>
          <button onClick={() => setBulkDeleteOpen(true)} className="icon-btn-danger">Delete selected</button>
          <button onClick={() => setSelected(new Set())} className="btn-link text-[12.5px]">Clear selection</button>
        </div>
      )}

        {isLoading ? (
          <LoadingRows />
        ) : items.length === 0 ? (
          filtered ? (
            <EmptyState
              title="No employees match these filters"
              text="Try a different search, or clear the filters."
              action={<button onClick={clearFilters} className="btn-secondary">Clear filters</button>}
            />
          ) : (
            <EmptyState
              title="No employees yet"
              text="Add your first employee to start tracking timesheets, payroll and documents."
              action={<Link href="/employees/new" className="btn-primary"><IconPlus /> Add employee</Link>}
            />
          )
        ) : (
          <>
            {/* Desktop: table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="data-table min-w-[900px]">
                <thead>
                  <tr>
                    <th className="w-10 text-center">
                      <input
                        type="checkbox" aria-label="Select all on this page"
                        checked={selectable.length > 0 && selectable.every((e) => selected.has(e.id))}
                        onChange={() => setSelected(selectable.every((e) => selected.has(e.id)) ? new Set() : new Set(selectable.map((e) => e.id)))}
                      />
                    </th>
                    <th>Employee</th>
                    <th>Job title</th>
                    <th>Department</th>
                    <th>Location</th>
                    <th>Type</th>
                    <th>Status</th>
                    <th className="w-24"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((e) => (
                    <tr
                      key={e.id}
                      onClick={() => e.deleted !== "PERMANENT" && router.push(`/employees/${e.id}`)}
                      className={e.deleted !== "PERMANENT" ? "cursor-pointer" : ""}
                    >
                      <td className="text-center" onClick={(ev) => ev.stopPropagation()}>
                        {e.deleted === "NONE" && (
                          <input type="checkbox" checked={selected.has(e.id)} onChange={() => toggle(e.id)} aria-label={`Select ${e.name}`} />
                        )}
                      </td>
                      <td>
                        <PersonCell e={e} />
                      </td>
                      <td>{e.title || <Muted />}</td>
                      <td>{e.department}</td>
                      <td>{locationText(e) || <Muted />}</td>
                      <td className="whitespace-nowrap">{employmentLabel(e.employment)}</td>
                      <td><StatusBadge e={e} /></td>
                      <td className="text-right" onClick={(ev) => ev.stopPropagation()}>
                        <RowAction e={e} onDelete={() => setDeleteTarget(e)} onRestore={() => restoreEmployee.mutate(e.id)} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Phones and small tablets: one card per person */}
            <ul className="m-0 list-none divide-y divide-line p-0 md:hidden">
              {items.map((e) => (
                <li key={e.id} className="flex items-start gap-3 px-4 py-3.5">
                  <div className="min-w-0 flex-1">
                    <PersonCell e={e} />
                    <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 pl-[42px] text-[12.5px] text-muted">
                      {e.title && <span className="text-ink">{e.title}</span>}
                      <span>{e.department}</span>
                      <span>{employmentLabel(e.employment)}</span>
                      {locationText(e) && <span>{locationText(e)}</span>}
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-2">
                    <StatusBadge e={e} />
                    <RowAction e={e} onDelete={() => setDeleteTarget(e)} onRestore={() => restoreEmployee.mutate(e.id)} />
                  </div>
                </li>
              ))}
            </ul>

            <TableFoot
              showing={items.length} total={data?.total ?? 0} page={page} totalPages={totalPages}
              label="employees" onPrev={() => setPage((p) => p - 1)} onNext={() => setPage((p) => p + 1)}
            />
          </>
        )}
      </section>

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
          targetLabel={`${selected.size} selected employee${selected.size === 1 ? "" : "s"}`}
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

function PersonCell({ e }: { e: EmployeeListItem }) {
  if (e.deleted === "PERMANENT") {
    return <span className="text-muted">[Deleted employee]</span>;
  }
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Avatar initials={e.initials} size="md" />
      <div className="min-w-0">
        <Link
          href={`/employees/${e.id}`} onClick={(ev) => ev.stopPropagation()}
          className="block truncate font-semibold text-ink no-underline hover:text-blue"
        >
          {e.name}
        </Link>
        <div className="truncate text-[12px] text-muted">
          {e.employeeCode}{e.startDate ? ` · Joined ${formatDate(e.startDate)}` : ""}
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ e }: { e: EmployeeListItem }) {
  if (e.deleted !== "NONE") return <span className="status-negative">Deleted</span>;
  return e.status === "ACTIVE"
    ? <span className="status-positive">Active</span>
    : <span className="status-neutral">Inactive</span>;
}

function RowAction({ e, onDelete, onRestore }: { e: EmployeeListItem; onDelete: () => void; onRestore: () => void }) {
  if (e.deleted !== "NONE") return <button onClick={onRestore} className="icon-btn">Restore</button>;
  return <button onClick={onDelete} className="icon-btn-danger" aria-label={`Delete ${e.name}`}>Delete</button>;
}

const Muted = () => <span className="text-muted">—</span>;

function LoadingRows() {
  return (
    <div className="divide-y divide-line" aria-label="Loading employees">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="flex animate-pulse items-center gap-3 px-5 py-4">
          <span className="h-[33px] w-[33px] rounded-full bg-surface" />
          <span className="h-3 w-40 rounded bg-surface" />
          <span className="ml-auto hidden h-3 w-24 rounded bg-surface md:block" />
          <span className="hidden h-3 w-20 rounded bg-surface md:block" />
          <span className="h-5 w-14 rounded-full bg-surface" />
        </div>
      ))}
    </div>
  );
}

function EmptyState({ title, text, action }: { title: string; text: string; action: React.ReactNode }) {
  return (
    <div className="grid justify-items-center px-6 py-14 text-center">
      <span className="mb-3 grid h-11 w-11 place-items-center rounded-full bg-blue-soft text-blue"><IconUsers size={20} /></span>
      <h2 className="m-0 text-[15px] font-semibold">{title}</h2>
      <p className="mb-4 mt-1 max-w-[380px] text-[13px] text-muted">{text}</p>
      {action}
    </div>
  );
}
