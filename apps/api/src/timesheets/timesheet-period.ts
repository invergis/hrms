// Monthly periods: the 1st to the last day of the month. All dates are UTC
// midnight, matching how @db.Date columns round-trip through Prisma.
//
// Timesheets used to be semi-monthly (1st–15th, 16th–month end). Rows entered
// then keep their half-month dates; labelFor still names them correctly, but
// every new timesheet covers a whole month.

const MONTH_RE = /^(\d{4})-(0[1-9]|1[0-2])$/;

export interface MonthPeriod {
  periodStart: Date;
  periodEnd: Date;
  month: string; // "2026-10"
  label: string; // "October 2026"
}

const monthKey = (year: number, monthIndex: number) => `${year}-${String(monthIndex + 1).padStart(2, "0")}`;

function build(year: number, monthIndex: number): MonthPeriod {
  const periodStart = new Date(Date.UTC(year, monthIndex, 1));
  const periodEnd = new Date(Date.UTC(year, monthIndex + 1, 0));
  return { periodStart, periodEnd, month: monthKey(year, monthIndex), label: labelFor(periodStart, periodEnd) };
}

/** "October 2026" for a whole month; "Oct 1–15, 2026" for a legacy half-month row. */
export function labelFor(periodStart: Date, periodEnd: Date): string {
  const lastDay = new Date(Date.UTC(periodStart.getUTCFullYear(), periodStart.getUTCMonth() + 1, 0)).getUTCDate();
  if (periodStart.getUTCDate() === 1 && periodEnd.getUTCDate() === lastDay) {
    return periodStart.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
  }
  const mon = periodStart.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" });
  return `${mon} ${periodStart.getUTCDate()}–${periodEnd.getUTCDate()}, ${periodStart.getUTCFullYear()}`;
}

/** The month period containing a date. Accepts "YYYY-MM-DD" or a Date;
 *  only the calendar day matters, so any time of day snaps to the same period. */
export function periodFor(dateInput: string | Date): MonthPeriod {
  const d = typeof dateInput === "string" ? new Date(`${dateInput.slice(0, 10)}T00:00:00.000Z`) : dateInput;
  if (Number.isNaN(d.getTime())) throw new Error(`Invalid date: ${String(dateInput)}`);
  return build(d.getUTCFullYear(), d.getUTCMonth());
}

/** Parses "YYYY-MM", or returns null when it isn't one. */
export function parseMonth(month: string): { year: number; monthIndex: number } | null {
  const m = MONTH_RE.exec(month ?? "");
  return m ? { year: Number(m[1]), monthIndex: Number(m[2]) - 1 } : null;
}

/** The period of a "YYYY-MM" month, plus the month's bounds. */
export function monthPeriods(month: string) {
  const parsed = parseMonth(month);
  if (!parsed) throw new Error(`Invalid month: ${month}`);
  const period = build(parsed.year, parsed.monthIndex);
  return { month, label: period.label, start: period.periodStart, end: period.periodEnd, periods: [period] as const };
}

/** "YYYY-MM" for a date's UTC month. */
export function monthOf(d: Date): string {
  return monthKey(d.getUTCFullYear(), d.getUTCMonth());
}
