"use client";

import type { DashboardSummary, MonthlyPerformance } from "@/hooks/use-dashboard";
import { latestComparison, profitChange } from "@/lib/dashboard-insights";
import { formatMoney, formatSurplus, surplusColor } from "@/lib/cash-surplus";
import { InfoTip } from "@/components/ui";

const money = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n || 0);

type Figure = { key: string; label: string; value: string; note: React.ReactNode; tone?: "good" | "bad"; color?: string; tip?: string };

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
    figures.push({
      key: "revenue", label: "Total invoices",
      value: loading ? "…" : money(summary!.revenueTotal!),
      note: loading ? "" : <>
        <span>{summary!.invoiceCount ?? 0} invoice{summary!.invoiceCount === 1 ? "" : "s"}</span><span>·</span>
        <span>W2 {money(summary!.w2Revenue ?? 0)}</span><span>·</span><span>C2C {money(summary!.c2cRevenue ?? 0)}</span>
      </>,
    });
  }
  if (show(summary?.paymentsReceived)) {
    const invoiced = summary?.invoiceTotal ?? 0;
    const received = summary?.paymentsReceived ?? 0;
    figures.push({
      key: "payments", label: "Payments received",
      value: loading ? "…" : money(received),
      note: loading ? "" : invoiced
        ? <><span>{Math.round((received / invoiced) * 100)}% collected</span><span>·</span><span>{money(summary!.outstanding ?? 0)} due</span></>
        : "Nothing invoiced yet",
    });
  }
  if (show(summary?.payrollCost)) {
    figures.push({ key: "payroll", label: "Payroll cost", value: loading ? "…" : money(summary!.payrollCost!), note: "Finalized, incl. employer liability" });
  }
  if (show(summary?.employerLiabilityOwed)) {
    figures.push({ key: "liability", label: "Employer liability owed", value: loading ? "…" : money(summary!.employerLiabilityOwed!), note: "Unpaid, already in payroll cost" });
  }
  if (show(summary?.c2cCost)) {
    figures.push({
      key: "c2c", label: "C2C payouts",
      value: loading ? "…" : money(summary!.c2cCost!),
      note: loading ? "" : `${money(summary!.c2cMargin ?? 0)} margin`,
    });
  }
  if (show(summary?.expenseCost)) {
    figures.push({ key: "expenses", label: "Expenses", value: loading ? "…" : money(summary!.expenseCost!), note: "Employee & company, excl. payroll" });
  }
  if (show(summary?.companyCashSurplus)) {
    const surplus = summary?.companyCashSurplus ?? 0;
    figures.push({
      key: "cash-surplus", label: "Company Cash Surplus",
      value: loading ? "…" : formatSurplus(surplus),
      color: loading ? undefined : surplusColor(surplus),
      tip: "Payments actually received, minus payroll (with employer liabilities), C2C payouts and recorded expenses. "
        + "Rejected and voided items are left out, and payroll is counted once. Not profit or a bank balance.",
      note: loading ? "" : `${formatMoney(summary!.companyPaymentsReceived ?? 0)} in · ${formatMoney(summary!.companyExpenses ?? 0)} out`,
    });
  }

  if (!figures.length) return null;

  return (
    // .metric-row draws hairlines between figures at every width, whether
    // they sit in one row, four across, three across or in pairs.
    <section aria-label="Financial summary" className="metric-row mb-0 sm:grid-cols-3 lg:grid-cols-4 2xl:flex">
      {figures.map((f, i) => (
        <div
          key={f.key}
          className={`min-w-0 bg-white px-4 py-4 sm:px-5 xl:py-5 2xl:flex-1 ${i === 0 ? "min-[420px]:col-span-2 sm:col-span-1" : ""}`}
        >
          <div className="text-[12px] font-medium text-label">{f.label}{f.tip && <InfoTip text={f.tip} />}</div>
          <div style={f.color ? { color: f.color } : undefined} className={`mt-1 break-words text-[22px] font-bold leading-tight tracking-[-.5px] tabular-nums sm:text-[26px] ${
            f.tone === "bad" ? "text-bad" : "text-ink"}`}>
            {f.value}
          </div>
          <div className="mt-1 flex flex-wrap gap-x-1.5 text-[12px] text-muted">{f.note}</div>
        </div>
      ))}
    </section>
  );
}
