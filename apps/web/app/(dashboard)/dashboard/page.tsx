"use client";

import { useState } from "react";
import Link from "next/link";
import { useDashboardSummary, useMonthlyPerformance, useTopPerformers } from "@/hooks/use-dashboard";
import { useEmployeeProfitability } from "@/hooks/use-employee-profitability";
import { useDeleteEmployee } from "@/hooks/use-employees";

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
  const { data: topPerformers } = useTopPerformers();
  const { data: table, isLoading } = useEmployeeProfitability({ search, department, page, pageSize: PAGE_SIZE });

  const rows = table?.items ?? [];
  const totalPages = table ? Math.max(1, Math.ceil(table.total / PAGE_SIZE)) : 1;

  function toggleSelect(id: string) {
    const next = new Set(selected);
    next.has(id) ? next.delete(id) : next.add(id);
    setSelected(next);
  }

  function downloadCsv() {
    const header = ["Employee", "Department", "Payroll cost", "Other expenses", "Revenue", "Profit", "Margin %"];
    const lines = rows.map((r) => [r.name, r.department, r.payrollCost, r.expenseCost, r.revenue, r.profit, r.margin.toFixed(1)].join(","));
    const blob = new Blob([[header.join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "employee-profitability.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  // Bars are scaled against the largest absolute value across all series so
  // negative profit months render below the zero line proportionally.
  const chartMax = Math.max(...(monthly ?? []).flatMap((m) => [m.payroll, m.revenue, Math.abs(m.profit)]), 1);

  return (
    <div>
      <header className="mb-[25px] flex flex-wrap items-center justify-between gap-[18px]">
        <div>
          <h1 className="page-title">Profitability dashboard</h1>
          <div className="subtitle">Track your people costs, revenue, and performance in one place.</div>
        </div>
        <div className="flex flex-wrap gap-[9px]">
          <button onClick={downloadCsv} className="btn-secondary">⇩ Export report</button>
          <Link href="/employees/new" className="btn-primary">＋ Add employee</Link>
        </div>
      </header>

      <section className="filters">
        <label className="filter-label">
          DATE RANGE{" "}
          <select className="input min-w-[135px]" defaultValue="Last 6 months">
            <option>Last 6 months</option>
            <option>This year</option>
            <option>Last quarter</option>
          </select>
        </label>
        <label className="filter-label">
          DEPARTMENT{" "}
          <select className="input min-w-[135px]" value={department} onChange={(e) => { setDepartment(e.target.value); setPage(1); }}>
            <option value="">All departments</option>
            {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </label>
        <label className="filter-label">
          PAY FREQUENCY{" "}
          <select className="input min-w-[135px]" defaultValue="All frequency">
            <option>All frequency</option>
            <option>Monthly</option>
            <option>Biweekly</option>
          </select>
        </label>
        <span className="flex-1" />
        <button onClick={() => { setDepartment(""); setSearch(""); setPage(1); }} className="btn-secondary">Reset filters</button>
      </section>

      <section className="mb-[21px] grid grid-cols-2 gap-3.5 md:grid-cols-3 lg:grid-cols-5">
        <div className="metric">
          <div className="metric-label">TOTAL EMPLOYEES</div>
          <div className="metric-value">{summary?.employeeCount ?? "…"}</div>
          <div className="metric-note-neutral">{summary ? `${summary.activeEmployeeCount} active this period` : ""}</div>
        </div>
        <div className="metric">
          <div className="metric-label">PAYROLL COST</div>
          <div className="metric-value">{summary ? money(summary.payrollCost) : "…"}</div>
          <div className="metric-note-neutral">Includes employer liability</div>
        </div>
        <div className="metric">
          <div className="metric-label">EMPLOYEE EXPENSES</div>
          <div className="metric-value">{summary ? money(summary.expenseCost) : "…"}</div>
          <div className="metric-note-neutral">Training, travel &amp; software</div>
        </div>
        <div className="metric">
          <div className="metric-label">REVENUE RECEIVED</div>
          <div className="metric-value">{summary ? money(summary.revenueTotal) : "…"}</div>
          <div className="metric-note-neutral">Across all invoices</div>
        </div>
        <div className="metric">
          <div className="metric-label">COMPANY PROFIT</div>
          <div className={`metric-value ${(summary?.profitTotal ?? 0) < 0 ? "text-bad" : ""}`}>{summary ? money(summary.profitTotal) : "…"}</div>
          <div className="metric-note">{summary ? `${summary.marginPercent.toFixed(1)}% profit margin` : ""}</div>
        </div>
      </section>

      <section className="mb-[19px] grid gap-[18px] lg:grid-cols-[1.55fr_1fr]">
        <div className="panel">
          <div className="panel-head">
            <div>
              <h2 className="panel-title">Monthly performance</h2>
              <div className="mt-1 flex gap-3.5 text-[12px] text-muted">
                <span><i className="mr-[5px] inline-block h-2 w-2 rounded-full bg-blue-pale" />Payroll</span>
                <span><i className="mr-[5px] inline-block h-2 w-2 rounded-full bg-blue-chart" />Revenue</span>
                <span><i className="mr-[5px] inline-block h-2 w-2 rounded-full bg-good-chart" />Profit</span>
              </div>
            </div>
            <Link href="/reports" className="btn-link">View report</Link>
          </div>
          <div className="h-[250px] px-[18px] pb-[17px]">
            {!monthly?.length ? (
              <div className="flex h-full items-center justify-center text-muted">No performance history yet</div>
            ) : (
              <div className="flex h-[208px] items-end gap-[15px] border-b border-[#dce3ec] px-2 pt-2.5">
                {monthly.map((m) => (
                  <div key={m.month} className="relative flex h-full flex-1 items-end justify-center gap-[5px]">
                    <div className="w-[13px] rounded-t bg-blue-pale" style={{ height: `${(m.payroll / chartMax) * 100}%` }} title={`Payroll ${money(m.payroll)}`} />
                    <div className="w-[13px] rounded-t bg-blue-chart" style={{ height: `${(m.revenue / chartMax) * 100}%` }} title={`Revenue ${money(m.revenue)}`} />
                    <div className={`w-[13px] rounded-t ${m.profit < 0 ? "bg-bad" : "bg-good-chart"}`} style={{ height: `${(Math.abs(m.profit) / chartMax) * 100}%` }} title={`Profit ${money(m.profit)}`} />
                    <span className="absolute -bottom-[23px] text-[11px] text-muted">{m.month}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="panel">
          <div className="panel-head">
            <h2 className="panel-title">Top profitable employees</h2>
            <Link href="/employees" className="btn-link">View all</Link>
          </div>
          <div className="grid gap-3 px-[18px] pb-4">
            {!topPerformers?.length ? (
              <p className="text-muted">No profitable employees yet</p>
            ) : topPerformers.map((p) => (
              <div key={p.id} className="grid grid-cols-[34px_1fr_auto] items-center gap-[9px]">
                <span className="avatar-md">{p.initials}</span>
                <div>
                  <div className="font-bold">{p.name}</div>
                  <div className="text-[12px] text-muted">{p.department} · {p.margin.toFixed(0)}% margin</div>
                </div>
                <span className="font-bold text-good">{money(p.profit)}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="panel">
        <div className="panel-head">
          <div>
            <h2 className="panel-title">Employee profitability</h2>
            <div className="subtitle">Current six-month reporting period</div>
          </div>
          <Link href="/employees" className="btn-link">Manage employees</Link>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 px-[18px] pb-3.5">
          <input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search employee or department"
            className="input max-w-[270px] flex-1"
          />
          {selected.size > 0 && (
            <div className="flex items-center gap-2.5 text-[12px] text-muted">
              <span>{selected.size} selected</span>
              <Link href="/employees" className="btn-secondary">Manage in Employees</Link>
            </div>
          )}
          <button onClick={downloadCsv} className="btn-secondary">Download CSV</button>
        </div>

        <div className="overflow-auto">
          <table className="data-table min-w-[900px]">
            <thead>
              <tr>
                <th className="w-8 text-center">
                  <input
                    type="checkbox"
                    checked={rows.length > 0 && selected.size === rows.length}
                    onChange={() => setSelected(selected.size === rows.length ? new Set() : new Set(rows.map((r) => r.id)))}
                  />
                </th>
                <th>Employee</th>
                <th>Department</th>
                <th>Payroll cost</th>
                <th>Other expenses</th>
                <th>Revenue</th>
                <th>Profit</th>
                <th>Margin</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={10} className="py-8 text-center text-muted">Loading…</td></tr>
              ) : rows.length === 0 ? (
                <tr><td colSpan={10} className="py-8 text-center text-muted">No employees match your filters.</td></tr>
              ) : rows.map((r) => {
                const isLoss = r.profit < 0;
                const label = isLoss ? "Loss" : r.margin >= 40 ? "Highly Profitable" : r.margin > 0 ? "Profitable" : "Break-even";
                return (
                  <tr key={r.id}>
                    <td className="text-center">
                      <input type="checkbox" checked={selected.has(r.id)} onChange={() => toggleSelect(r.id)} />
                    </td>
                    <td>
                      <Link href={`/employees/${r.id}`} className="flex items-center gap-[9px] font-bold text-ink hover:text-blue">
                        <span className="avatar-sm">{r.initials}</span>
                        {r.name}
                      </Link>
                    </td>
                    <td>{r.department}</td>
                    <td>{money(r.payrollCost)}</td>
                    <td>{money(r.expenseCost)}</td>
                    <td>{money(r.revenue)}</td>
                    <td className={`font-bold ${isLoss ? "text-bad" : ""}`}>{money(r.profit)}</td>
                    <td>{r.margin.toFixed(1)}%</td>
                    <td><span className={isLoss ? "status-negative" : r.margin > 0 ? "status-positive" : "status-neutral"}>{label}</span></td>
                    <td>
                      <Link href={`/employees/${r.id}`} className="icon-btn">View</Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="table-foot">
          <span>Showing {rows.length} of {table?.total ?? 0} employees</span>
          <span className="flex items-center gap-1.5">
            <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded-md border border-line bg-white px-2.5 py-[5px] font-semibold text-[#526176] disabled:opacity-40">‹ Previous</button>
            <strong>{page}</strong>
            <button disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} className="rounded-md border border-line bg-white px-2.5 py-[5px] font-semibold text-[#526176] disabled:opacity-40">Next ›</button>
          </span>
        </div>
      </section>
    </div>
  );
}
