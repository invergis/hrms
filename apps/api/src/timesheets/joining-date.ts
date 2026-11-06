// Nobody has hours before they joined. This is the one place that rule lives:
// timesheet create and update and C2C timesheets and daily entries all use it,
// and a bulk import should too, row by row.
//
// Monthly timesheets hold a total, not daily dates, so a month is checked in
// two steps. A month ending before joining is refused. In the joining month,
// days before joining can't be blocked directly, so hours are capped at what
// the remaining weekdays can hold (8 hours a day, the 2080-hour year used
// elsewhere). C2C daily entries have real dates and are checked exactly.
//
// A period ending before joining is locked: nobody but an Administrator can
// edit, submit, approve, reject or delete what's in it. Nothing is stored, so
// changing a joining date moves the line on its own.
//
// Override: an Administrator may break the rule by giving a reason. It's
// enforced here rather than in the UI, and each use goes in the audit log.

import { BadRequestException, ForbiddenException } from "@nestjs/common";

export const JOINING_DATE_MESSAGE = "Timesheet entries cannot be created before the employee's joining date.";
export const UNAVAILABLE_LABEL = "Unavailable – Before Joining Date";
export const OVERRIDE_ROLE = "Administrator";
export const MIN_OVERRIDE_REASON = 10;
const HOURS_PER_DAY = 8;
const DAY_MS = 86_400_000;

export interface Joiner {
  name: string;
  startDate: Date | null;
}

export interface Period {
  periodStart: Date;
  periodEnd: Date;
  label: string;
}

export interface OverrideRequest {
  overrideJoiningDate?: boolean;
  overrideReason?: string;
}

const dayOf = (d: Date) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
const fmt = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

/** True when a period ends before the person joined. */
export function isBeforeJoining(startDate: Date | null | undefined, periodEnd: Date) {
  return !!startDate && dayOf(periodEnd) < dayOf(startDate);
}

export const canOverride = (actorRole: string | undefined) => actorRole === OVERRIDE_ROLE;

/** Refuses any change to a locked period, however the request was made. */
export function assertUnlocked(startDate: Date | null | undefined, periodEnd: Date, actorRole: string | undefined) {
  if (isBeforeJoining(startDate, periodEnd) && !canOverride(actorRole)) {
    throw new ForbiddenException(`${UNAVAILABLE_LABEL}. Only an ${OVERRIDE_ROLE} can change this timesheet.`);
  }
}

/** Monday-to-Friday days from `from` to `to`, both included. */
export function weekdaysBetween(from: Date, to: Date) {
  let count = 0;
  for (let t = dayOf(from).getTime(); t <= dayOf(to).getTime(); t += DAY_MS) {
    const day = new Date(t).getUTCDay();
    if (day !== 0 && day !== 6) count++;
  }
  return count;
}

/** Why a month's hours break the rule, or null. `workdayHours` is regular, PTO
 *  and holiday hours; overtime is left out because it can fall on a weekend. */
export function periodViolation(person: Joiner, period: Period, workdayHours: number): string | null {
  if (!person.startDate) return null;
  const joined = dayOf(person.startDate);
  if (period.periodEnd < joined) {
    return `${JOINING_DATE_MESSAGE} ${person.name} joined on ${fmt(joined)}, so ${period.label} isn't available.`;
  }
  if (joined <= period.periodStart) return null;

  const weekdays = weekdaysBetween(joined, period.periodEnd);
  const maxHours = weekdays * HOURS_PER_DAY;
  if (workdayHours <= maxHours) return null;
  return `${JOINING_DATE_MESSAGE} ${person.name} joined on ${fmt(joined)}, which leaves ${weekdays} working `
    + `day${weekdays === 1 ? "" : "s"} in ${period.label}: up to ${maxHours} regular, PTO and holiday hours.`;
}

/** Why a single work date breaks the rule, or null. */
export function workDateViolation(person: Joiner, workDate: Date): string | null {
  if (!person.startDate) return null;
  const joined = dayOf(person.startDate);
  if (dayOf(workDate) >= joined) return null;
  return `${JOINING_DATE_MESSAGE} ${person.name} joined on ${fmt(joined)}.`;
}

/**
 * Lets a save through or refuses it. Returns the reason to audit when an
 * Administrator overrode the rule, and null when there was nothing to override.
 */
export function enforceJoiningRule(violation: string | null, actorRole: string | undefined, request: OverrideRequest) {
  if (!violation) return null;
  if (!request.overrideJoiningDate) throw new BadRequestException(violation);
  if (!canOverride(actorRole)) {
    throw new ForbiddenException(`Only an ${OVERRIDE_ROLE} can override the joining date rule.`);
  }
  const reason = request.overrideReason?.trim() ?? "";
  if (reason.length < MIN_OVERRIDE_REASON) {
    throw new BadRequestException(`Give a reason of at least ${MIN_OVERRIDE_REASON} characters for the override.`);
  }
  return reason;
}
