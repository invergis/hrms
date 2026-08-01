import { describe, it, expect } from "vitest";
import { computeRevenueTotals } from "./revenue-calc";

describe("computeRevenueTotals (web)", () => {
  it("computes revenue amount as hours times rate", () => {
    const result = computeRevenueTotals({ hoursWorked: 80, billingRate: 95, discount: 0, taxAmount: 0, amountReceived: 0 });
    expect(result.revenueAmount).toBe(7600);
  });

  it("floors outstanding at zero when payment exceeds revenue", () => {
    const result = computeRevenueTotals({ hoursWorked: 10, billingRate: 100, discount: 0, taxAmount: 0, amountReceived: 5000 });
    expect(result.outstandingAmount).toBe(0);
  });

  it("matches the seeded RV-9003 partially-paid example, same as the backend test", () => {
    const result = computeRevenueTotals({ hoursWorked: 100, billingRate: 120, discount: 0, taxAmount: 300, amountReceived: 6000 });
    expect(result.revenueAmount).toBe(12000);
    expect(result.netRevenue).toBe(11700);
    expect(result.outstandingAmount).toBe(6000);
  });
});
