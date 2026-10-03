"use client";

import { useState } from "react";
import Link from "next/link";
import { useDashboardSummary, useMonthlyPerformance, useTopPerformers } from "@/hooks/use-dashboard";
import { useEmployeeProfitability } from "@/hooks/use-employee-profitability";
import { PageHeader, Metric, Panel, TableFoot, Avatar, EmptyRow } from "@/components/ui";
import { OperationsChecklistPanel } from "@/components/operations-checklist";
import {
  IconUsers, IconWallet, IconGraduation, IconTrendingUp, IconDollar,
  IconDownload, IconPlus, IconSearch, IconCalendar, IconRefresh,
  IconArrowRight, IconMore,
} from "@/components/icons";

const money = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n || 0);

const DEPARTMENTS = ["Engineering", "Operations", "Finance", "Sales"];
const PAGE_SIZE = 10;

/** Rounds a max value up to a clean axis top (e.g. 47,300 → 50,000). */
function niceMax(value: number) {
  if (value <= 0) return 10;
  const magnitude = Math.pow(10, Math.floor(Math.log10(value)));
  const normalized = value / magnitude;
  const step = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10;
  return step * magnitude;
}

/** Axis labels: 1,250,000 → "1.3M", 47,000 → "47K". Without the millions
 *  step the axis showed "1000K", which reads as a mistake. */
const compact = (n: number) => {
  if (n >= 1_000_000) {
    const m = n / 1_000_000;
    return `${m >= 10 ? Math.round(m) : m.toFixed(1).replace(/\.0$/, "")}M`;
  }
  if (n >= 1000) return `${Math.round(n / 1000)}K`;
  return String(Math.round(n));
};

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
    const lines = rows.map((r) =>
      [r.name, r.department, r.payrollCost, r.expenseCost, r.revenue, r.profit, r.margin.toFixed(1)].join(","));
    const blob = new Blob([[header.join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url; link.download = "employee-profitability.csv"; link.click();
    URL.revokeObjectURL(url);
  }

  // Chart scale: one shared axis across all three series so the bars are
  // directly comparable, with a rounded top for readable gridline labels.
  const series = monthly ?? [];
  const rawMax = Math.max(...series.flatMap((m) => [m.payroll, m.revenue, Math.abs(m.profit)]), 0);
  const axisMax = niceMax(rawMax);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => axisMax * f).reverse();

  // With only a couple of months on the axis, six-month bar widths look like
  // hairlines — scale the bars up as the dataset shrinks.
  const barWidth = series.length <= 2 ? 30 : series.length <= 4 ? 22 : 15;
  const groupGap = series.length <= 2 ? 8 : 6;

  return (
    <div>
      <PageHeader
        title="Profitability dashboard"
        subtitle="Track your people costs, revenue, and performance in one place."
        actions={
          <>
            <button onClick={downloadCsv} className="btn-secondary">
              <IconDownload /> Export report
            </button>
            <Link href="/employees/new" className="btn-primary">
              <IconPlus /> Add employee
            </Link>
          </>
        }
      />

      <section className="filters">
        <label className="filter-label flex items-center gap-2">
          DATE RANGE
          <span className="relative flex items-center">
            <IconCalendar className="pointer-events-none absolute left-2.5 text-muted" />
            <select className="input min-w-[150px] pl-8" defaultValue="Last 6 months">
              <option>Last 6 months</option>
              <option>This year</option>
              <option>Last quarter</option>
            </select>
          </span>
        </label>

        <label className="filter-label flex items-center gap-2">
          DEPARTMENT
          <span className="relative flex items-center">
            <IconUsers size={15} className="pointer-events-none absolute left-2.5 text-muted" />
            <select
              className="input min-w-[160px] pl-8"
              value={department}
              onChange={(e) => { setDepartment(e.target.value); setPage(1); }}
            >
              <option value="">All departments</option>
              {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </span>
        </label>

        <label className="filter-label flex items-center gap-2">
          PAY FREQUENCY
          <span className="relative flex items-center">
            <IconCalendar className="pointer-events-none absolute left-2.5 text-muted" />
            <select className="input min-w-[150px] pl-8" defaultValue="All frequency">
              <option>All frequency</option>
              <option>Monthly</option>
              <option>Biweekly</option>
            </select>
          </span>
        </label>

        <span className="flex-1" />
        <button
          onClick={() => { setDepartment(""); setSearch(""); setPage(1); }}
          className="btn-secondary"
        >
          <IconRefresh /> Reset filters
        </button>
      </section>

      {/* A card is omitted entirely when the API returns null for it, which
          happens when the signed-in role can't see that module. */}
      <section className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {(!summary || summary.employeeCount !== null) && (
          <Metric
            label="Total employees" tone="blue" icon={<IconUsers size={20} />}
            value={summary?.employeeCount ?? "…"}
            note={summary ? `${summary.activeEmployeeCount} active this period` : ""}
          />
        )}
        {(!summary || summary.payrollCost !== null) && (
          <Metric
            label="Payroll cost" tone="blue" icon={<IconDollar size={20} />}
            value={summary ? money(summary.payrollCost!) : "…"}
            note="Includes employer liability"
          />
        )}
        {(!summary || summary.expenseCost !== null) && (
          <Metric
            label="Expenses" tone="purple" icon={<IconGraduation size={20} />}
            value={summary ? money(summary.expenseCost!) : "…"}
            note="Employee & company spending"
          />
        )}
        {(!summary || summary.revenueTotal !== null) && (
          <Metric
            label="Revenue received" tone="green" icon={<IconTrendingUp size={20} />}
            value={summary ? money(summary.revenueTotal!) : "…"}
            note="Across all invoices"
          />
        )}
        {(!summary || summary.profitTotal !== null) && (
          <Metric
            label="Company profit"
            tone={(summary?.profitTotal ?? 0) < 0 ? "red" : "green"}
            icon={<IconWallet size={20} />}
            value={summary ? money(summary.profitTotal!) : "…"}
            note={summary?.marginPercent != null ? `${summary.marginPercent.toFixed(1)}% profit margin` : ""}
            good
          />
        )}
      </section>

      {/* Hidden outright rather than shown empty — an empty chart implies
          "no data", not "not permitted". */}
      <section className="mb-5 grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <Panel
          title="Monthly performance"
          action={
            <Link href="/reports" className="btn-link inline-flex items-center gap-1.5">
              View report <IconArrowRight size={14} />
            </Link>
          }
        >
          <div className="px-5 pb-5">
            <div className="mb-4 flex flex-wrap gap-4 text-[12.5px] text-muted">
              <span className="inline-flex items-center gap-1.5">
                <i className="h-2.5 w-2.5 rounded-full bg-blue" />Payroll
              </span>
              <span className="inline-flex items-center gap-1.5">
                <i className="h-2.5 w-2.5 rounded-full bg-bad" />Revenue
              </span>
              <span className="inline-flex items-center gap-1.5">
                <i className="h-2.5 w-2.5 rounded-full bg-good" />Profit
              </span>
            </div>

            {series.length === 0 ? (
              <div className="flex h-[240px] items-center justify-center text-muted">
                No performance history yet
              </div>
            ) : (
              <div className="flex gap-3">
                {/* Y axis */}
                <div className="flex h-[240px] w-11 shrink-0 flex-col justify-between py-[2px] text-right text-[11px] text-muted">
                  {ticks.map((t) => <span key={t}>{compact(t)}</span>)}
                </div>

                <div className="relative min-w-0 flex-1">
                  {/* Gridlines sit behind the bars */}
                  <div className="absolute inset-0 flex h-[240px] flex-col justify-between">
                    {ticks.map((t) => <span key={t} className="border-t border-dashed border-[#e8edf4]" />)}
                  </div>

                  <div className="relative flex h-[240px] items-end gap-[clamp(6px,2vw,26px)] px-1">
                    {series.map((m) => (
                      <div key={m.month} className="flex h-full flex-1 items-end justify-center" style={{ gap: groupGap }}>
                        <Bar value={m.payroll} max={axisMax} width={barWidth} color="bg-blue" label={`Payroll ${money(m.payroll)}`} />
                        <Bar value={m.revenue} max={axisMax} width={barWidth} color="bg-bad" label={`Revenue ${money(m.revenue)}`} />
                        <Bar
                          value={Math.abs(m.profit)} max={axisMax} width={barWidth}
                          color={m.profit < 0 ? "bg-expense" : "bg-good"}
                          label={`Profit ${money(m.profit)}`}
                        />
                      </div>
                    ))}
                  </div>

                  <div className="mt-2.5 flex gap-[clamp(6px,2vw,26px)] px-1">
                    {series.map((m) => (
                      <span key={m.month} className="flex-1 text-center text-[11.5px] text-muted">{m.month}</span>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </Panel>

        {/* Right column: Top performers (when it has data) above the
            operations checklist, which fills the column on its own otherwise. */}
        <div className="grid content-start gap-4">
          {(topPerformers === undefined || topPerformers.length > 0) && <Panel
            title="Top profitable employees"
            action={
              <Link href="/employees" className="btn-link inline-flex items-center gap-1.5">
                View all <IconArrowRight size={14} />
              </Link>
            }
          >
            <div className="grid gap-1 px-5 pb-5">
              {!topPerformers?.length ? (
                <p className="py-6 text-center text-muted">No profitable employees yet</p>
              ) : topPerformers.map((p) => (
                <Link
                  key={p.id}
                  href={`/employees/${p.id}`}
                  className="grid grid-cols-[38px_1fr_auto] items-center gap-3 rounded-[10px] px-2 py-2.5 no-underline transition-colors hover:bg-[#f5f8fc]"
                >
                  <span className="grid h-[38px] w-[38px] place-items-center rounded-full bg-blue-soft text-[12px] font-bold text-blue">
                    {p.initials}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-semibold text-ink">{p.name}</span>
                    <span className="block text-[12px] text-muted">{p.department} · {p.margin.toFixed(0)}% margin</span>
                  </span>
                  <span className="font-bold text-good">{money(p.profit)}</span>
                </Link>
              ))}
            </div>
          </Panel>}
          <OperationsChecklistPanel />
        </div>
      </section>

      <Panel
        title="Employee profitability"
        subtitle="Current six-month reporting period"
        action={
          <Link href="/employees" className="btn-link inline-flex items-center gap-1.5">
            <IconUsers size={14} /> Manage employees
          </Link>
        }
      >
        <div className="flex flex-wrap items-center gap-2.5 px-5 pb-4">
          <span className="relative flex min-w-[220px] flex-1 items-center sm:max-w-[300px]">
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
          <table className="data-table min-w-[980px]">
            <thead>
              <tr>
                <th className="w-10 text-center">
                  <input
                    type="checkbox"
                    checked={rows.length > 0 && selected.size === rows.length}
                    onChange={() => setSelected(selected.size === rows.length ? new Set() : new Set(rows.map((r) => r.id)))}
                  />
                </th>
                {["Employee", "Department", "Payroll cost", "Other expenses", "Revenue", "Profit", "Margin", "Status", "Actions"]
                  .map((h) => <th key={h}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {isLoading ? <EmptyRow colSpan={10} message="Loading…" />
                : rows.length === 0 ? <EmptyRow colSpan={10} message="No employees match your filters." />
                : rows.map((r) => {
                  const isLoss = r.profit < 0;
                  const label = isLoss ? "Loss" : r.margin >= 40 ? "Highly Profitable" : r.margin > 0 ? "Profitable" : "Break-even";
                  return (
                    <tr key={r.id}>
                      <td className="text-center">
                        <input type="checkbox" checked={selected.has(r.id)} onChange={() => toggleSelect(r.id)} />
                      </td>
                      <td>
                        <Link href={`/employees/${r.id}`} className="flex items-center gap-2.5 font-semibold text-ink hover:text-blue">
                          <Avatar initials={r.initials} />
                          {r.name}
                        </Link>
                      </td>
                      <td>{r.department}</td>
                      <td>{money(r.payrollCost)}</td>
                      <td>{money(r.expenseCost)}</td>
                      <td>{money(r.revenue)}</td>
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

/** A single chart column. Zero-height bars still render a 2px stub so an empty
 *  month reads as "no value" rather than a rendering glitch. */
function Bar({ value, max, color, label, width }: {
  value: number; max: number; color: string; label: string; width: number;
}) {
  const pct = max > 0 ? (value / max) * 100 : 0;
  return (
    <div
      className={`rounded-t-[4px] ${color} transition-all`}
      style={{
        width,
        maxWidth: "100%",
        // A zero value still shows a sliver, so an empty month reads as "none"
        // rather than looking like a rendering failure.
        height: `${Math.max(pct, value > 0 ? 1 : 0.5)}%`,
      }}
      title={label}
    />
  );
}
