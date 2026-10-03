import type { MonthlyPerformance } from "@/hooks/use-dashboard";

// Month labels come from the API as short names ("Jun"), with no year, so
// consecutiveness is read from the label order.
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const isNextMonth = (a: string, b: string) => {
  const ia = MONTHS.indexOf(a), ib = MONTHS.indexOf(b);
  return ia >= 0 && ib >= 0 && (ib - ia + 12) % 12 === 1;
};

const compactMoney = (n: number) => {
  const abs = Math.abs(n);
  const s = abs >= 1_000_000 ? `$${(abs / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`
    : abs >= 1000 ? `$${(abs / 1000).toFixed(1).replace(/\.0$/, "")}K`
    : `$${Math.round(abs)}`;
  return n < 0 ? `-${s}` : s;
};

export interface MonthComparison {
  current: MonthlyPerformance;
  previous: MonthlyPerformance;
}

/**
 * The latest two consecutive *complete* months. The in-progress month is
 * skipped — comparing three days of October against all of September would
 * always read as a collapse. Null when there's no consecutive pair.
 */
export function latestComparison(series: MonthlyPerformance[], now = new Date()): MonthComparison | null {
  const thisMonth = MONTHS[now.getMonth()];
  const complete = series.length && series[series.length - 1].month === thisMonth ? series.slice(0, -1) : series;
  if (complete.length < 2) return null;
  const previous = complete[complete.length - 2];
  const current = complete[complete.length - 1];
  return isNextMonth(previous.month, current.month) ? { current, previous } : null;
}

/** Signed change in profit between the two months, as a percentage when the
 *  base is positive (a % change off a loss is meaningless) or else in dollars. */
export function profitChange(cmp: MonthComparison) {
  const delta = cmp.current.profit - cmp.previous.profit;
  const pct = cmp.previous.profit > 0 ? (delta / cmp.previous.profit) * 100 : null;
  return {
    direction: delta > 0 ? "up" as const : delta < 0 ? "down" as const : "flat" as const,
    text: pct !== null ? `${Math.abs(pct).toFixed(1)}%` : compactMoney(Math.abs(delta)),
    vs: cmp.previous.month,
    month: cmp.current.month,
  };
}

/** One sentence describing the chart, derived from the data. */
export function performanceInsight(series: MonthlyPerformance[], now = new Date()): string | null {
  if (!series.length) return null;

  const cmp = latestComparison(series, now);
  if (!cmp) {
    const last = series[series.length - 1];
    return `${series.length} month${series.length === 1 ? "" : "s"} of history so far. ` +
      `${last.month}: ${compactMoney(last.revenue)} revenue, ${compactMoney(last.profit)} profit.`;
  }

  const { current, previous } = cmp;
  const change = profitChange(cmp);
  const revDelta = current.revenue - previous.revenue;
  const payDelta = current.payroll - previous.payroll;
  const moved = (d: number, up: string, down: string) =>
    Math.abs(d) < 1 ? "held steady" : `${d > 0 ? up : down} ${compactMoney(Math.abs(d))}`;

  let s = change.direction === "flat"
    ? `Profit was flat in ${current.month} vs ${previous.month}`
    : `Profit ${change.direction === "up" ? "rose" : "fell"} ${change.text} in ${current.month} vs ${previous.month}`;
  s += ` as revenue ${moved(revDelta, "grew", "fell")} and payroll ${moved(payDelta, "rose", "fell")}.`;

  const best = Math.max(...series.map((m) => m.profit));
  if (series.length >= 3 && current.profit === best && current.profit > 0) {
    s += ` Strongest profit in the last ${series.length} months.`;
  }
  return s;
}
