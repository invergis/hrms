// Longest pay period we accept: a monthly run. Anything longer is almost
// always a typo in the year (e.g. Jul 1, 2026 – Jul 15, 2031).
export const MAX_PAY_PERIOD_DAYS = 31;

const DAY_MS = 86_400_000;

/** Returns why a pay period is invalid, or null if it's fine. */
export function payPeriodError(start: Date, end: Date): string | null {
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return "Pay period start and end must be valid dates.";
  }
  if (start > end) return "Pay period start is after period end.";
  // +1 because both ends are inclusive: the 1st–15th is 15 days.
  const days = Math.round((end.getTime() - start.getTime()) / DAY_MS) + 1;
  if (days > MAX_PAY_PERIOD_DAYS) {
    return `Pay period is ${days} days long; the maximum is ${MAX_PAY_PERIOD_DAYS}. Check the start and end years.`;
  }
  return null;
}
