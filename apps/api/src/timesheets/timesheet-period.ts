// Semi-monthly periods, matching payroll runs: the 1st–15th, and the 16th to
// the last day of the month. All dates are UTC midnight, matching how
// @db.Date columns round-trip through Prisma.

const MONTH_RE = /^(\d{4})-(0[1-9]|1[0-2])$/;

export type Half = 1 | 2;

export interface HalfMonthPeriod {
  periodStart: Date;
  periodEnd: Date;
  half: Half;
  month: string; // "2026-10"
  label: string; // "Oct 1–15, 2026"
}

const monthKey = (year: number, monthIndex: number) => `${year}-${String(monthIndex + 1).padStart(2, "0")}`;

function build(year: number, monthIndex: number, half: Half): HalfMonthPeriod {
  const periodStart = new Date(Date.UTC(year, monthIndex, half === 1 ? 1 : 16));
  const periodEnd = half === 1
    ? new Date(Date.UTC(year, monthIndex, 15))
    : new Date(Date.UTC(year, monthIndex + 1, 0));
  const mon = periodStart.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" });
  return {
    periodStart, periodEnd, half,
    month: monthKey(year, monthIndex),
    label: `${mon} ${periodStart.getUTCDate()}–${periodEnd.getUTCDate()}, ${year}`,
  };
}

/** The half-month period containing a date. Accepts "YYYY-MM-DD" or a Date;
 *  only the calendar day matters, so any time of day snaps to the same period. */
export function periodFor(dateInput: string | Date): HalfMonthPeriod {
  const d = typeof dateInput === "string" ? new Date(`${dateInput.slice(0, 10)}T00:00:00.000Z`) : dateInput;
  if (Number.isNaN(d.getTime())) throw new Error(`Invalid date: ${String(dateInput)}`);
  return build(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() <= 15 ? 1 : 2);
}

/** Parses "YYYY-MM", or returns null when it isn't one. */
export function parseMonth(month: string): { year: number; monthIndex: number } | null {
  const m = MONTH_RE.exec(month ?? "");
  return m ? { year: Number(m[1]), monthIndex: Number(m[2]) - 1 } : null;
}

/** Both half-month periods of a "YYYY-MM" month, plus the month's bounds. */
export function monthPeriods(month: string) {
  const parsed = parseMonth(month);
  if (!parsed) throw new Error(`Invalid month: ${month}`);
  const first = build(parsed.year, parsed.monthIndex, 1);
  const second = build(parsed.year, parsed.monthIndex, 2);
  const label = first.periodStart.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
  return { month, label, start: first.periodStart, end: second.periodEnd, periods: [first, second] as const };
}

/** "YYYY-MM" for a date's UTC month. */
export function monthOf(d: Date): string {
  return monthKey(d.getUTCFullYear(), d.getUTCMonth());
}
