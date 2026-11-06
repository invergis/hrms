import { describe, it, expect } from "vitest";
import { JOINING_DATE_MESSAGE, monthProblem, monthRule, overrideReady } from "./joining-date";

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
