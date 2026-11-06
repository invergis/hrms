// Display rules for the cash surplus figures. The numbers come from the API.

export const SURPLUS_COLORS = { positive: "#16A34A", negative: "#DC2626", zero: "#64748B" } as const;

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const formatMoney = (n: number) => money.format(n || 0);

// Compared in cents: an amount that rounds to $0.00 must read as zero, not "+$0.00".
const cents = (n: number) => Math.round(n * 100);

/** "+$7,800.00", "−$2,200.00" or "$0.00". Uses a true minus sign. */
export function formatSurplus(n: number) {
  const c = cents(n);
  if (c === 0) return money.format(0);
  return `${c > 0 ? "+" : "−"}${money.format(Math.abs(c) / 100)}`;
}

export function surplusColor(n: number) {
  const c = cents(n);
  return c > 0 ? SURPLUS_COLORS.positive : c < 0 ? SURPLUS_COLORS.negative : SURPLUS_COLORS.zero;
}

export type SurplusPeriod = "all" | "month" | "previous" | "custom";

const iso = (y: number, m: number, d: number) => new Date(Date.UTC(y, m, d)).toISOString().slice(0, 10);

/** First and last day of a preset, for the viewer's current month. */
export function periodRange(period: "month" | "previous", today = new Date()) {
  const y = today.getFullYear();
  const m = today.getMonth() - (period === "previous" ? 1 : 0);
  return { from: iso(y, m, 1), to: iso(y, m + 1, 0) };
}
