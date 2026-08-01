import { computeRevenueTotals } from "./revenue.calc";

describe("computeRevenueTotals", () => {
  it("computes revenue amount as hours times rate", () => {
    const result = computeRevenueTotals({ hoursWorked: 80, billingRate: 95, discount: 0, taxAmount: 0, amountReceived: 0 });
    expect(result.revenueAmount).toBe(7600);
  });

  it("subtracts discount and tax to get net revenue", () => {
    const result = computeRevenueTotals({ hoursWorked: 100, billingRate: 100, discount: 500, taxAmount: 300, amountReceived: 0 });
    // revenue = 10000; net = 10000 - 500 - 300 = 9200
    expect(result.revenueAmount).toBe(10000);
    expect(result.netRevenue).toBe(9200);
  });

  it("computes outstanding as revenue minus amount received", () => {
    const result = computeRevenueTotals({ hoursWorked: 50, billingRate: 100, discount: 0, taxAmount: 0, amountReceived: 3000 });
    // revenue = 5000; outstanding = 5000 - 3000 = 2000
    expect(result.outstandingAmount).toBe(2000);
  });

  it("floors outstanding at zero when payment exceeds revenue (never negative)", () => {
    const result = computeRevenueTotals({ hoursWorked: 10, billingRate: 100, discount: 0, taxAmount: 0, amountReceived: 5000 });
    // revenue = 1000; a naive subtraction would give -4000
    expect(result.outstandingAmount).toBe(0);
  });

  it("does not let discount/tax affect the outstanding calculation", () => {
    // Outstanding is based on gross revenueAmount, not netRevenue — this
    // guards against someone "fixing" it to subtract net instead by mistake.
    const result = computeRevenueTotals({ hoursWorked: 100, billingRate: 100, discount: 1000, taxAmount: 1000, amountReceived: 0 });
    expect(result.revenueAmount).toBe(10000);
    expect(result.netRevenue).toBe(8000);
    expect(result.outstandingAmount).toBe(10000); // based on revenueAmount, not netRevenue
  });

  it("matches the seeded RV-9001 example from the original app's demo data", () => {
    // hours: 80, rate: 95, received: 7600, tax: 0, discount: 0 (from seed.ts)
    const result = computeRevenueTotals({ hoursWorked: 80, billingRate: 95, discount: 0, taxAmount: 0, amountReceived: 7600 });
    expect(result.revenueAmount).toBe(7600);
    expect(result.netRevenue).toBe(7600);
    expect(result.outstandingAmount).toBe(0); // fully paid
  });

  it("matches the seeded RV-9003 partially-paid example", () => {
    // hours: 100, rate: 120, received: 6000, tax: 300, discount: 0 (from seed.ts)
    const result = computeRevenueTotals({ hoursWorked: 100, billingRate: 120, discount: 0, taxAmount: 300, amountReceived: 6000 });
    expect(result.revenueAmount).toBe(12000);
    expect(result.netRevenue).toBe(11700);
    expect(result.outstandingAmount).toBe(6000); // 12000 - 6000 received
  });
});
