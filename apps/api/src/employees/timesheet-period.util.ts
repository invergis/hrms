function monthLabel(d: Date) {
  return d.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
}

/** First and last calendar day (UTC) of the month containing `dateInput`,
 *  plus a display label — shared by C2CTimesheetsService (billing month a
 *  timesheet belongs to) and C2CPaymentsService (the month it pays). */
export function resolveMonthPeriod(dateInput: string | Date) {
  const d = new Date(dateInput);
  const periodStart = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));
  const periodEnd = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0));
  return { periodStart, periodEnd, label: monthLabel(periodStart) };
}
