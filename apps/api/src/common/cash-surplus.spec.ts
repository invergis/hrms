import { employeeCashSurplus, inRange, lineReceipts, parseRange, receivedCents, toCents } from "./cash-surplus";

const day = (d: string) => new Date(`${d}T00:00:00.000Z`);
const created = day("2026-01-01");
const payment = (amount: number, date: string) => ({ amount, paymentDate: day(date), createdAt: created });

describe("employeeCashSurplus", () => {
  it("is positive when payments exceed payroll cost", () => {
    expect(employeeCashSurplus(1_500_000, 720_000).cashSurplus).toBe(7800);
  });

  it("is negative when payroll cost exceeds payments", () => {
    expect(employeeCashSurplus(500_000, 720_000).cashSurplus).toBe(-2200);
  });

  it("is exact where floats wouldn't be", () => {
    expect(0.3 - 0.1).not.toBe(0.2);
    expect(employeeCashSurplus(toCents("0.30"), toCents("0.10")).cashSurplus).toBe(0.2);
  });
});

describe("date ranges", () => {
  it("includes both end days", () => {
    const range = { from: "2026-10-01", to: "2026-10-31" };
    expect(inRange(day("2026-10-01"), range)).toBe(true);
    expect(inRange(day("2026-10-31"), range)).toBe(true);
    expect(inRange(day("2026-09-30"), range)).toBe(false);
    expect(inRange(day("2026-11-01"), range)).toBe(false);
  });

  it("includes the whole of the last day", () => {
    expect(inRange(new Date("2026-10-31T23:59:59.000Z"), { to: "2026-10-31" })).toBe(true);
  });

  it("treats an empty range as all time, even for undated records", () => {
    expect(inRange(null, {})).toBe(true);
  });

  it("leaves undated records out of a real range", () => {
    expect(inRange(null, { from: "2026-10-01" })).toBe(false);
  });

  it("rejects bad or reversed dates", () => {
    expect(() => parseRange("10/01/2026")).toThrow(/YYYY-MM-DD/);
    expect(() => parseRange("2026-10-31", "2026-10-01")).toThrow(/after the end date/);
  });
});

describe("lineReceipts", () => {
  it("splits partial payments by line amount", () => {
    const receipts = lineReceipts([1000, 3000], 1, [payment(400, "2026-10-01"), payment(400, "2026-10-15")]);
    expect(receipts.map((r) => r.cents)).toEqual([30000, 30000]);
  });

  it("adds back to the invoice total on every line, whatever the rounding", () => {
    const lines = [100, 100, 100];
    const payments = [payment(0.01, "2026-10-01"), payment(0.01, "2026-10-02"), payment(33.32, "2026-10-03"), payment(66.66, "2026-10-04")];
    const total = lines.map((_, i) => lineReceipts(lines, i, payments).reduce((s, r) => s + r.cents, 0));
    expect(total.reduce((a, b) => a + b, 0)).toBe(10000);
    expect(total).toEqual([3333, 3333, 3334]); // the stored split of $100.00
  });

  it("applies payments in date order, however they're listed", () => {
    const receipts = lineReceipts([1, 1], 0, [payment(100, "2026-11-01"), payment(100, "2026-10-01")]);
    expect(receipts[0].date).toEqual(day("2026-10-01"));
  });
});

describe("receivedCents", () => {
  const invoiceRow = {
    id: "r1", amountReceived: "600.00", receivedDate: day("2026-10-15"),
    vendorInvoiceLine: {
      id: "a",
      invoice: {
        lines: [
          { id: "b", lineAmount: "2000", createdAt: day("2026-01-02") },
          { id: "a", lineAmount: "1000", createdAt: day("2026-01-01") },
        ],
        payments: [payment(900, "2026-09-30"), payment(900, "2026-10-15")],
      },
    },
  };
  const manualRow = { id: "r2", amountReceived: "50.00", receivedDate: day("2026-10-01"), vendorInvoiceLine: null };

  it("uses the stored amount for all time, so it matches Payments Received", () => {
    expect(receivedCents([invoiceRow, manualRow], {})).toBe(65000);
  });

  it("dates each partial payment, not just the latest one", () => {
    expect(receivedCents([invoiceRow], { from: "2026-09-01", to: "2026-09-30" })).toBe(30000);
    expect(receivedCents([invoiceRow], { from: "2026-10-01", to: "2026-10-31" })).toBe(30000);
  });

  it("adds up across periods to the all-time figure", () => {
    const parts = receivedCents([invoiceRow], { to: "2026-09-30" }) + receivedCents([invoiceRow], { from: "2026-10-01" });
    expect(parts).toBe(receivedCents([invoiceRow], {}));
  });

  it("counts manual revenue on its received date", () => {
    expect(receivedCents([manualRow], { from: "2026-10-01", to: "2026-10-01" })).toBe(5000);
    expect(receivedCents([manualRow], { to: "2026-09-30" })).toBe(0);
  });
});
