import { describe, it, expect } from "vitest";
import { formatSurplus, periodRange, SURPLUS_COLORS, surplusColor } from "./cash-surplus";

describe("formatSurplus", () => {
  it("always signs the amount, with commas and two decimals", () => {
    expect(formatSurplus(7800)).toBe("+$7,800.00");
    expect(formatSurplus(-2200)).toBe("−$2,200.00");
  });

  it("shows zero unsigned", () => {
    expect(formatSurplus(0)).toBe("$0.00");
  });

  it("treats less than half a cent as zero", () => {
    expect(formatSurplus(0.004)).toBe("$0.00");
    expect(formatSurplus(-0.004)).toBe("$0.00");
  });
});

describe("surplusColor", () => {
  it("uses green, red and gray", () => {
    expect(surplusColor(1)).toBe(SURPLUS_COLORS.positive);
    expect(surplusColor(-1)).toBe(SURPLUS_COLORS.negative);
    expect(surplusColor(0)).toBe(SURPLUS_COLORS.zero);
    expect(surplusColor(-0.001)).toBe(SURPLUS_COLORS.zero);
  });
});

describe("periodRange", () => {
  const today = new Date(2026, 10, 6);

  it("covers the whole current month", () => {
    expect(periodRange("month", today)).toEqual({ from: "2026-11-01", to: "2026-11-30" });
  });

  it("covers the whole previous month", () => {
    expect(periodRange("previous", today)).toEqual({ from: "2026-10-01", to: "2026-10-31" });
  });

  it("crosses a year boundary", () => {
    expect(periodRange("previous", new Date(2026, 0, 15))).toEqual({ from: "2025-12-01", to: "2025-12-31" });
  });

  it("handles a leap February", () => {
    expect(periodRange("month", new Date(2028, 1, 10))).toEqual({ from: "2028-02-01", to: "2028-02-29" });
  });
});
