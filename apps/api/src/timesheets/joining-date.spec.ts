import { assertUnlocked, enforceJoiningRule, isBeforeJoining, JOINING_DATE_MESSAGE, periodViolation, weekdaysBetween, workDateViolation } from "./joining-date";

const day = (d: string) => new Date(`${d}T00:00:00.000Z`);
const person = { name: "Ana", startDate: day("2026-08-15") };
const august = { periodStart: day("2026-08-01"), periodEnd: day("2026-08-31"), label: "August 2026" };
const july = { periodStart: day("2026-07-01"), periodEnd: day("2026-07-31"), label: "July 2026" };
const september = { periodStart: day("2026-09-01"), periodEnd: day("2026-09-30"), label: "September 2026" };

describe("weekdaysBetween", () => {
  it("skips weekends and includes both ends", () => {
    expect(weekdaysBetween(day("2026-08-15"), day("2026-08-31"))).toBe(11);
    expect(weekdaysBetween(day("2026-08-17"), day("2026-08-17"))).toBe(1);
    expect(weekdaysBetween(day("2026-08-15"), day("2026-08-16"))).toBe(0);
  });
});

describe("periodViolation", () => {
  it("refuses a month before joining, using the required message", () => {
    expect(periodViolation(person, july, 0)).toContain(JOINING_DATE_MESSAGE);
  });

  it("allows the spec's example up to what Aug 15-31 can hold", () => {
    expect(periodViolation(person, august, 88)).toBeNull();
    expect(periodViolation(person, august, 88.25)).toMatch(/11 working days in August 2026: up to 88/);
  });

  it("leaves later months alone", () => {
    expect(periodViolation(person, september, 300)).toBeNull();
  });

  it("doesn't cap someone who joined on the 1st", () => {
    expect(periodViolation({ name: "Ana", startDate: day("2026-08-01") }, august, 300)).toBeNull();
  });

  it("has nothing to check with no joining date", () => {
    expect(periodViolation({ name: "Ana", startDate: null }, july, 300)).toBeNull();
  });

  it("ignores the time of day on a joining date", () => {
    const joined = { name: "Ana", startDate: new Date("2026-07-31T23:00:00.000Z") };
    expect(periodViolation(joined, july, 0)).toBeNull();
  });
});

describe("workDateViolation", () => {
  it("allows the joining date itself and later", () => {
    expect(workDateViolation(person, day("2026-08-15"))).toBeNull();
    expect(workDateViolation(person, day("2026-08-16"))).toBeNull();
  });

  it("refuses the day before", () => {
    expect(workDateViolation(person, day("2026-08-14"))).toContain(JOINING_DATE_MESSAGE);
  });
});

describe("enforceJoiningRule", () => {
  const reason = { overrideJoiningDate: true, overrideReason: "  Start date was mistyped  " };

  it("does nothing when there's no violation", () => {
    expect(enforceJoiningRule(null, "Employee", reason)).toBeNull();
  });

  it("refuses a violation with no override", () => {
    expect(() => enforceJoiningRule("nope", "Administrator", {})).toThrow("nope");
  });

  it("returns the trimmed reason for an Administrator", () => {
    expect(enforceJoiningRule("nope", "Administrator", reason)).toBe("Start date was mistyped");
  });

  it("forbids other roles", () => {
    expect(() => enforceJoiningRule("nope", "HR Manager", reason)).toThrow(/Only an Administrator/);
    expect(() => enforceJoiningRule("nope", undefined, reason)).toThrow(/Only an Administrator/);
  });

  it("needs a reason of real length", () => {
    expect(() => enforceJoiningRule("nope", "Administrator", { overrideJoiningDate: true, overrideReason: "too short" })).toThrow(/at least 10/);
  });
});

describe("isBeforeJoining", () => {
  it("matches the spec: July locked, August and September open", () => {
    expect(isBeforeJoining(person.startDate, july.periodEnd)).toBe(true);
    expect(isBeforeJoining(person.startDate, august.periodEnd)).toBe(false);
    expect(isBeforeJoining(person.startDate, september.periodEnd)).toBe(false);
  });

  it("doesn't lock a period ending on the joining date", () => {
    expect(isBeforeJoining(day("2026-07-31"), july.periodEnd)).toBe(false);
  });

  it("locks nothing with no joining date", () => {
    expect(isBeforeJoining(null, july.periodEnd)).toBe(false);
  });
});

describe("assertUnlocked", () => {
  it("refuses a locked period except for an Administrator", () => {
    expect(() => assertUnlocked(person.startDate, july.periodEnd, "HR Manager")).toThrow("Unavailable – Before Joining Date");
    expect(() => assertUnlocked(person.startDate, july.periodEnd, undefined)).toThrow("Unavailable");
    expect(() => assertUnlocked(person.startDate, july.periodEnd, "Administrator")).not.toThrow();
  });
});
