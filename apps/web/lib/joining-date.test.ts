import { describe, it, expect } from "vitest";
import { beforeJoining, JOINING_DATE_MESSAGE, monthOptions, monthProblem, monthRule, overrideReady } from "./joining-date";

describe("monthRule", () => {
  it("matches the spec's example: joining Aug 15, 2026 leaves 11 weekdays", () => {
    expect(monthRule("2026-08-15", "2026-08")).toEqual({ kind: "partial", joinDate: "2026-08-15", weekdays: 11, maxHours: 88 });
  });

  it("blocks months before the joining month", () => {
    expect(monthRule("2026-08-15", "2026-07").kind).toBe("before");
  });

  it("leaves later months open", () => {
    expect(monthRule("2026-08-15", "2026-09").kind).toBe("open");
  });

  it("leaves a month open when they joined on the 1st", () => {
    expect(monthRule("2026-08-01", "2026-08").kind).toBe("open");
  });

  it("leaves everything open with no joining date", () => {
    expect(monthRule(null, "2020-01").kind).toBe("open");
  });
});

describe("monthProblem", () => {
  const partial = monthRule("2026-08-15", "2026-08");

  it("allows hours up to the limit", () => {
    expect(monthProblem(partial, 88, "Ana")).toBeNull();
  });

  it("refuses hours past the limit, using the required message", () => {
    expect(monthProblem(partial, 88.25, "Ana")).toContain(JOINING_DATE_MESSAGE);
  });
});

describe("overrideReady", () => {
  it("needs the box ticked and a real reason", () => {
    expect(overrideReady({ overrideJoiningDate: true, overrideReason: "  short " })).toBe(false);
    expect(overrideReady({ overrideJoiningDate: false, overrideReason: "A proper reason" })).toBe(false);
    expect(overrideReady({ overrideJoiningDate: true, overrideReason: "A proper reason" })).toBe(true);
  });
});

describe("beforeJoining", () => {
  it("matches the spec: July locked, August and September open", () => {
    expect(beforeJoining("2026-08-15", "2026-07-31")).toBe(true);
    expect(beforeJoining("2026-08-15", "2026-08-31")).toBe(false);
    expect(beforeJoining("2026-08-15", "2026-09-30")).toBe(false);
  });

  it("locks nothing with no joining date", () => {
    expect(beforeJoining(null, "2020-01-31")).toBe(false);
  });
});

describe("monthOptions", () => {
  const today = new Date(2026, 10, 6);
  const options = monthOptions("2026-08-15", "2026-11", today);
  const find = (m: string) => options.find((o) => o.month === m);

  it("marks only months before the joining month unavailable", () => {
    expect(find("2026-07")?.unavailable).toBe(true);
    expect(find("2026-08")?.unavailable).toBe(false);
    expect(find("2026-09")?.unavailable).toBe(false);
  });

  it("lists newest first, with readable labels", () => {
    expect(options[0].month > options[1].month).toBe(true);
    expect(find("2026-08")?.label).toBe("August 2026");
  });

  it("always includes the selected month, however old", () => {
    expect(monthOptions(null, "2019-03", today).some((o) => o.month === "2019-03")).toBe(true);
  });

  it("has nothing unavailable with no joining date", () => {
    expect(monthOptions(null, "2026-11", today).some((o) => o.unavailable)).toBe(false);
  });
});
