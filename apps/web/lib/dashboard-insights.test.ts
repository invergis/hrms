import { describe, it, expect } from "vitest";
import { latestComparison, profitChange, performanceInsight } from "./dashboard-insights";

const m = (month: string, revenue: number, payroll: number, profit: number) => ({ month, revenue, payroll, profit });
const OCT_3 = new Date(2026, 9, 3);

describe("latestComparison", () => {
  it("skips the in-progress month", () => {
    const cmp = latestComparison([m("Aug", 10, 5, 5), m("Sep", 12, 5, 7), m("Oct", 1, 0, 1)], OCT_3);
    expect([cmp?.previous.month, cmp?.current.month]).toEqual(["Aug", "Sep"]);
  });

  it("returns null when the last two complete months aren't consecutive", () => {
    expect(latestComparison([m("Jun", 10, 5, 5), m("Aug", 12, 5, 7)], OCT_3)).toBeNull();
  });

  it("treats Dec → Jan as consecutive", () => {
    expect(latestComparison([m("Dec", 10, 5, 5), m("Jan", 12, 5, 7)], new Date(2027, 2, 1))).not.toBeNull();
  });
});

describe("profitChange", () => {
  it("uses a percentage off a positive base", () => {
    expect(profitChange({ previous: m("Aug", 0, 0, 1000), current: m("Sep", 0, 0, 1124) }))
      .toMatchObject({ direction: "up", text: "12.4%", vs: "Aug" });
  });

  it("uses dollars off a loss", () => {
    expect(profitChange({ previous: m("Aug", 0, 0, -500), current: m("Sep", 0, 0, 1500) }))
      .toMatchObject({ direction: "up", text: "$2K" });
  });
});

describe("performanceInsight", () => {
  it("explains the change from the data", () => {
    const s = performanceInsight([m("Jul", 20000, 8000, 10000), m("Aug", 24200, 8000, 14000), m("Sep", 30000, 8000, 19000)], OCT_3);
    expect(s).toBe("Profit rose 35.7% in Sep vs Aug as revenue grew $5.8K and payroll held steady. Strongest profit in the last 3 months.");
  });

  it("makes no trend claim without a comparable pair", () => {
    expect(performanceInsight([m("Jul", 26000, 0, 23000)], OCT_3)).toBe("1 month of history so far. Jul: $26K revenue, $23K profit.");
  });

  it("returns null for no data", () => {
    expect(performanceInsight([], OCT_3)).toBeNull();
  });
});
