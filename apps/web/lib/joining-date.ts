// Mirrors apps/api/src/timesheets/joining-date.ts so a form can say what's
// allowed as you type. The API enforces the rule either way.

export const JOINING_DATE_MESSAGE = "Timesheet entries cannot be created before the employee's joining date.";
export const OVERRIDE_ROLE = "Administrator";
export const MIN_OVERRIDE_REASON = 10;
const HOURS_PER_DAY = 8;
const DAY_MS = 86_400_000;

export const formatJoined = (day: string) =>
  new Date(`${day.slice(0, 10)}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

function weekdaysBetween(from: string, to: string) {
  let count = 0;
  for (let t = Date.parse(`${from}T00:00:00Z`); t <= Date.parse(`${to}T00:00:00Z`); t += DAY_MS) {
    const day = new Date(t).getUTCDay();
    if (day !== 0 && day !== 6) count++;
  }
  return count;
}

export type MonthRule =
  | { kind: "open" }
  | { kind: "before"; joinDate: string }
  | { kind: "partial"; joinDate: string; weekdays: number; maxHours: number };

/** What a "YYYY-MM" month allows for someone who joined on `joinDate`. */
export function monthRule(joinDate: string | null | undefined, month: string): MonthRule {
  if (!joinDate || !month) return { kind: "open" };
  const day = joinDate.slice(0, 10);
  const joinMonth = day.slice(0, 7);
  if (month < joinMonth) return { kind: "before", joinDate: day };
  if (month > joinMonth || day.endsWith("-01")) return { kind: "open" };
  const [y, m] = month.split("-").map(Number);
  const lastDay = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
  const weekdays = weekdaysBetween(day, lastDay);
  return { kind: "partial", joinDate: day, weekdays, maxHours: weekdays * HOURS_PER_DAY };
}

/** The sentence to show, or null when these hours are fine. */
export function monthProblem(rule: MonthRule, workdayHours: number, name: string) {
  if (rule.kind === "before") return `${JOINING_DATE_MESSAGE} ${name} joined on ${formatJoined(rule.joinDate)}.`;
  if (rule.kind === "partial" && workdayHours > rule.maxHours) {
    return `${JOINING_DATE_MESSAGE} ${name} joined on ${formatJoined(rule.joinDate)}: up to ${rule.maxHours} regular, PTO and holiday hours this month.`;
  }
  return null;
}

export const overrideReady = (o: JoiningOverrideValue) =>
  o.overrideJoiningDate && o.overrideReason.trim().length >= MIN_OVERRIDE_REASON;

export interface JoiningOverrideValue {
  overrideJoiningDate: boolean;
  overrideReason: string;
}

export const NO_OVERRIDE: JoiningOverrideValue = { overrideJoiningDate: false, overrideReason: "" };
