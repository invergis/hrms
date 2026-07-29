"use client";

import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid } from "recharts";
import { useDashboardSummary, useMonthlyPerformance, useTopPerformers } from "@/hooks/use-dashboard";

const money = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);

function SummaryCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-xl border border-border bg-white p-4">
      <div className="text-xs text-slate-500">{label}</div>
      <div className="mt-1 text-2xl font-semibold">{value}</div>
      {sub && <div className="mt-1 text-xs text-slate-400">{sub}</div>}
    </div>
  );
}

export default function DashboardPage() {
  const { data: summary, isLoading: summaryLoading } = useDashboardSummary();
  const { data: monthly, isLoading: chartLoading } = useMonthlyPerformance();
  const { data: topPerformers, isLoading: rankLoading } = useTopPerformers();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg font-semibold">Dashboard</h1>
        <p className="text-sm text-slate-500">Company-wide payroll, expense, revenue, and profitability at a glance.</p>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
        <SummaryCard
          label="Employees"
          value={summaryLoading ? "…" : String(summary?.employeeCount ?? 0)}
          sub={summaryLoading ? undefined : `${summary?.activeEmployeeCount ?? 0} active this period`}
        />
        <SummaryCard label="Payroll cost" value={summaryLoading ? "…" : money(summary?.payrollCost ?? 0)} />
        <SummaryCard label="Other expenses" value={summaryLoading ? "…" : money(summary?.expenseCost ?? 0)} />
        <SummaryCard label="Revenue" value={summaryLoading ? "…" : money(summary?.revenueTotal ?? 0)} />
        <SummaryCard
          label="Profit"
          value={summaryLoading ? "…" : money(summary?.profitTotal ?? 0)}
          sub={summaryLoading ? undefined : `${(summary?.marginPercent ?? 0).toFixed(1)}% profit margin`}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-xl border border-border bg-white p-4 lg:col-span-2">
          <h2 className="mb-4 text-sm font-medium">Performance — last 6 months</h2>
          {chartLoading ? (
            <div className="flex h-64 items-center justify-center text-sm text-slate-400">Loading…</div>
          ) : !monthly?.length ? (
            <div className="flex h-64 items-center justify-center text-sm text-slate-400">No performance history yet</div>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={monthly}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="month" tickLine={false} axisLine={false} fontSize={12} />
                <YAxis tickLine={false} axisLine={false} fontSize={12} tickFormatter={(v) => money(v)} width={80} />
                <Tooltip formatter={(v: number) => money(v)} />
                <Bar dataKey="payroll" name="Payroll" fill="#94a3b8" radius={[3, 3, 0, 0]} />
                <Bar dataKey="revenue" name="Revenue" fill="#2563eb" radius={[3, 3, 0, 0]} />
                <Bar dataKey="profit" name="Profit" fill="#16a34a" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="rounded-xl border border-border bg-white p-4">
          <h2 className="mb-4 text-sm font-medium">Top performers</h2>
          {rankLoading ? (
            <div className="text-sm text-slate-400">Loading…</div>
          ) : !topPerformers?.length ? (
            <div className="text-sm text-slate-400">No profitable employees yet</div>
          ) : (
            <div className="space-y-3">
              {topPerformers.map((p) => (
                <div key={p.id} className="flex items-center gap-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-xs font-medium">
                    {p.initials}
                  </span>
                  <div className="flex-1">
                    <div className="text-sm font-medium">{p.name}</div>
                    <div className="text-xs text-slate-400">
                      {p.department} · {p.margin.toFixed(0)}% margin
                    </div>
                  </div>
                  <span className="text-sm font-medium">{money(p.profit)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
