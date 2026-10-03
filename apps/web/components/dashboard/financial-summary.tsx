"use client";

import type { DashboardSummary, MonthlyPerformance } from "@/hooks/use-dashboard";
import { latestComparison, profitChange } from "@/lib/dashboard-insights";

const money = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n || 0);

type Figure = { key: string; label: string; value: string; note: React.ReactNode; tone?: "good" | "bad" };

/**
 * Inline row of headline figures separated by hairline dividers.
 *
 * A figure is omitted when the API returns null for it — that's how the
 * summary endpoint hides modules the signed-in role can't see — and the
 * remaining figures close up.
 */
export function FinancialSummary({ summary, monthly }: {
  summary: DashboardSummary | undefined;
  monthly: MonthlyPerformance[] | undefined;
}) {
  const loading = !summary;
  const show = (v: number | null | undefined) => loading || v !== null;
  const cmp = monthly ? latestComparison(monthly) : null;
  const change = cmp ? profitChange(cmp) : null;

  const figures: Figure[] = [];
  if (show(summary?.profitTotal)) {
    const profit = summary?.profitTotal ?? 0;
    figures.push({
      key: "profit", label: "Company profit",
      value: loading ? "…" : money(profit),
      tone: profit < 0 ? "bad" : "good",
      note: (
        <>
          {change && change.direction !== "flat" && (
            <span className={change.direction === "up" ? "font-semibold text-good" : "font-semibold text-bad"}>
              {change.direction === "up" ? "▲" : "▼"} {change.text}{" "}
              <span className="font-normal text-muted">{change.month} vs {change.vs}</span>
            </span>
          )}
          {summary?.marginPercent != null && <span className="text-muted">{summary.marginPercent.toFixed(1)}% margin</span>}
        </>
      ),
    });
  }
  if (show(summary?.revenueTotal)) {
    figures.push({ key: "revenue", label: "Revenue received", value: loading ? "…" : money(summary!.revenueTotal!), note: "Across all invoices" });
  }
  if (show(summary?.payrollCost)) {
    figures.push({ key: "payroll", label: "Payroll cost", value: loading ? "…" : money(summary!.payrollCost!), note: "Incl. employer liability" });
  }
  if (show(summary?.expenseCost)) {
    figures.push({ key: "expenses", label: "Expenses", value: loading ? "…" : money(summary!.expenseCost!), note: "Employee & company" });
  }
  if (show(summary?.employeeCount)) {
    figures.push({
      key: "people", label: "People",
      value: loading ? "…" : String(summary!.employeeCount),
      note: loading ? "" : `${summary!.activeEmployeeCount} active`,
    });
  }

  if (!figures.length) return null;

  return (
    <section aria-label="Financial summary" className="grid grid-cols-2 border-y border-line sm:grid-cols-3 xl:flex">
      {figures.map((f, i) => (
        <div
          key={f.key}
          className={`min-w-0 py-5 pr-4 xl:flex-1 xl:px-5 ${i === 0 ? "col-span-2 sm:col-span-1 xl:pl-0" : ""} ` +
            // Vertical hairlines between figures on wide screens.
            `xl:border-l xl:border-line xl:first:border-l-0`}
        >
          <div className="text-[12px] font-medium text-muted">{f.label}</div>
          <div className={`mt-1 text-[24px] font-semibold leading-tight tracking-[-.5px] tabular-nums ${
            f.tone === "bad" ? "text-bad" : "text-ink"}`}>
            {f.value}
          </div>
          <div className="mt-1 flex flex-wrap gap-x-1.5 text-[12px] text-muted">{f.note}</div>
        </div>
      ))}
    </section>
  );
}
