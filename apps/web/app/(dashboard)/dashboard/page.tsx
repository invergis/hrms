"use client";

import { useState } from "react";
import Link from "next/link";
import { useDashboardSummary, useMonthlyPerformance } from "@/hooks/use-dashboard";
import { useEmployeeProfitability } from "@/hooks/use-employee-profitability";
import { Panel, TableFoot, Avatar, EmptyRow } from "@/components/ui";
import { OperationsChecklistPanel } from "@/components/operations-checklist";
import { FinancialSummary } from "@/components/dashboard/financial-summary";
import { PerformanceChart } from "@/components/dashboard/performance-chart";
import { IconUsers, IconDownload, IconPlus, IconSearch, IconRefresh, IconMore } from "@/components/icons";

const money = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n || 0);

const DEPARTMENTS = ["Engineering", "Operations", "Finance", "Sales"];
const PAGE_SIZE = 10;

export default function DashboardPage() {
  const [department, setDepartment] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const { data: summary } = useDashboardSummary();
  const { data: monthly } = useMonthlyPerformance();
  const { data: table, isLoading } = useEmployeeProfitability({ search, department, page, pageSize: PAGE_SIZE });

  const rows = table?.items ?? [];
  const totalPages = table ? Math.max(1, Math.ceil(table.total / PAGE_SIZE)) : 1;

  function toggleSelect(id: string) {
    const next = new Set(selected);
    next.has(id) ? next.delete(id) : next.add(id);
    setSelected(next);
  }

  function downloadCsv() {
    const header = ["Employee", "Department", "Payroll cost", "Other expenses", "Total invoices", "Payments received", "Profit", "Margin %"];
    const lines = rows.map((r) =>
      [r.name, r.department, r.payrollCost, r.expenseCost, r.invoiceTotal, r.paymentsReceived, r.profit, r.margin.toFixed(1)].join(","));
    const blob = new Blob([[header.join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url; link.download = "employee-profitability.csv"; link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      {/* Top bar */}
      <div className="-mx-[clamp(16px,3vw,38px)] -mt-[clamp(18px,2.5vw,28px)] mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-line bg-white px-[clamp(16px,3vw,38px)] py-3">
        <nav aria-label="Breadcrumb" className="text-[12.5px] text-muted">
          <span>Workspace</span>
          <span className="mx-1.5 text-[#c4cddb]">/</span>
          <span className="font-medium text-ink" aria-current="page">Dashboard</span>
        </nav>
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={downloadCsv} className="btn-secondary whitespace-nowrap">
            <IconDownload /> Export report
          </button>
          <Link href="/employees/new" className="btn-primary whitespace-nowrap">
            <IconPlus /> Add employee
          </Link>
        </div>
      </div>

      {/* Header: title left, filters right */}
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="page-title">Profitability dashboard</h1>
          <p className="m-0 mt-1 text-[13px] text-muted">Track your people costs, revenue, and performance in one place.</p>
        </div>
        <div className="filters mb-0">
          {/* Date range and pay frequency are presentational today; only
              department filters (the table). Unchanged by this refactor. */}
          <select className="input min-w-[140px]" defaultValue="Last 6 months" aria-label="Date range">
            <option>Last 6 months</option>
            <option>This year</option>
            <option>Last quarter</option>
          </select>
          <select
            className="input min-w-[150px]"
            value={department}
            onChange={(e) => { setDepartment(e.target.value); setPage(1); }}
            aria-label="Department"
          >
            <option value="">All departments</option>
            {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
          <select className="input min-w-[130px]" defaultValue="All frequency" aria-label="Pay frequency">
            <option>All frequency</option>
            <option>Monthly</option>
            <option>Biweekly</option>
          </select>
          <button
            onClick={() => { setDepartment(""); setSearch(""); setPage(1); }}
            className="btn-link inline-flex items-center gap-1 px-1 text-[12.5px]"
          >
            <IconRefresh size={14} /> Reset
          </button>
        </div>
      </div>

      <FinancialSummary summary={summary} monthly={monthly} />

      {/* Two columns: trend chart left, operations checklist right; stacked
          below 900px. The chart is hidden outright when the API returns []
          (role can't see payroll or revenue) — an empty chart would imply
          "no data", not "not permitted". */}
      <section className="my-7 grid gap-8 min-[900px]:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] xl:gap-10">
        {(monthly === undefined || monthly.length > 0) && <PerformanceChart series={monthly ?? []} />}
        <div className="min-w-0 min-[900px]:border-l min-[900px]:border-line min-[900px]:pl-8 xl:pl-10">
          <OperationsChecklistPanel />
        </div>
      </section>

      <Panel
        className="panel-flat border-t border-line pt-6"
        title="Employee profitability"
        subtitle="Current six-month reporting period"
        action={
          <Link href="/employees" className="btn-link inline-flex items-center gap-1.5">
            <IconUsers size={14} /> Manage employees
          </Link>
        }
      >
        <div className="flex flex-wrap items-center gap-2.5 pb-4">
          <span className="relative flex min-w-0 flex-[1_1_220px] items-center sm:max-w-[300px]">
            <IconSearch className="pointer-events-none absolute left-3 text-muted" />
            <input
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search employee or department"
              className="input w-full pl-9"
            />
          </span>
          {selected.size > 0 && (
            <span className="text-[12px] font-semibold text-muted">{selected.size} selected</span>
          )}
          <button onClick={downloadCsv} className="btn-secondary">
            <IconDownload /> Download CSV
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="data-table min-w-[1100px]">
            <thead>
              <tr>
                <th className="w-10 text-center">
                  <input
                    type="checkbox"
                    checked={rows.length > 0 && selected.size === rows.length}
                    onChange={() => setSelected(selected.size === rows.length ? new Set() : new Set(rows.map((r) => r.id)))}
                  />
                </th>
                {["Employee", "Department", "Payroll cost", "Other expenses", "Total invoices", "Payments received", "Profit", "Margin", "Status", "Actions"]
                  .map((h) => <th key={h}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {isLoading ? <EmptyRow colSpan={11} message="Loading…" />
                : rows.length === 0 ? <EmptyRow colSpan={11} message="No employees match your filters." />
                : rows.map((r) => {
                  const isLoss = r.profit < 0;
                  const label = isLoss ? "Loss" : r.margin >= 40 ? "Highly Profitable" : r.margin > 0 ? "Profitable" : "Break-even";
                  return (
                    <tr key={r.id}>
                      <td className="text-center">
                        <input type="checkbox" checked={selected.has(r.id)} onChange={() => toggleSelect(r.id)} />
                      </td>
                      <td>
                        <Link href={`/employees/${r.id}`} className="flex items-center gap-2.5 whitespace-nowrap font-semibold text-ink hover:text-blue">
                          <Avatar initials={r.initials} />
                          {r.name}
                        </Link>
                      </td>
                      <td>{r.department}</td>
                      <td>{money(r.payrollCost)}</td>
                      <td>{money(r.expenseCost)}</td>
                      <td>{money(r.invoiceTotal)}</td>
                      <td>{money(r.paymentsReceived)}</td>
                      <td className={`font-bold ${isLoss ? "text-bad" : "text-good"}`}>{money(r.profit)}</td>
                      <td>{r.margin.toFixed(1)}%</td>
                      <td>
                        <span className={isLoss ? "status-negative" : r.margin > 0 ? "status-positive" : "status-neutral"}>
                          {label}
                        </span>
                      </td>
                      <td>
                        <div className="flex items-center gap-1.5">
                          <Link href={`/employees/${r.id}`} className="icon-btn">View</Link>
                          <Link href={`/employees/${r.id}`} className="rounded-md p-1.5 text-muted transition-colors hover:bg-[#f0f4f9] hover:text-ink">
                            <IconMore />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>

        <TableFoot
          showing={rows.length} total={table?.total ?? 0} page={page} totalPages={totalPages}
          label="employees" onPrev={() => setPage((p) => p - 1)} onNext={() => setPage((p) => p + 1)}
        />
      </Panel>
    </div>
  );
}
