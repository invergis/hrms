import {
  addDays, allocate, invoiceStatus, invoiceTotals, lineAmount, nextInvoiceNumber, revenueShares, revenueStatusFor,
} from "./vendor-invoice.calc";

const D = (s: string) => new Date(`${s}T00:00:00.000Z`);

describe("invoiceTotals", () => {
  it("adds tax, takes off the discount, and nets off what's been received", () => {
    expect(invoiceTotals({ subtotal: 9600, taxAmount: 100, discount: 50, amountReceived: 4000 })).toEqual({
      totalAmount: 9650, amountReceived: 4000, outstandingAmount: 5650,
    });
  });

  it("never reports a negative outstanding balance on overpayment", () => {
    expect(invoiceTotals({ subtotal: 100, taxAmount: 0, discount: 0, amountReceived: 120 }).outstandingAmount).toBe(0);
  });

  it("rounds cents", () => {
    expect(lineAmount(80.25, 57.33)).toBe(4600.73);
  });
});

describe("invoiceStatus", () => {
  const base = { totalAmount: 1000, dueDate: D("2026-11-04"), today: D("2026-10-05") };

  it("is DRAFT until sent, whatever has been received", () => {
    expect(invoiceStatus({ ...base, sent: false, amountReceived: 1000 })).toBe("DRAFT");
  });

  it("moves SENT → PARTIALLY_PAID → PAID as payments come in", () => {
    expect(invoiceStatus({ ...base, sent: true, amountReceived: 0 })).toBe("SENT");
    expect(invoiceStatus({ ...base, sent: true, amountReceived: 400 })).toBe("PARTIALLY_PAID");
    expect(invoiceStatus({ ...base, sent: true, amountReceived: 1000 })).toBe("PAID");
  });

  it("is OVERDUE only after the due date, and PAID wins over overdue", () => {
    expect(invoiceStatus({ ...base, sent: true, amountReceived: 0, today: D("2026-11-04") })).toBe("SENT");
    expect(invoiceStatus({ ...base, sent: true, amountReceived: 400, today: D("2026-11-05") })).toBe("OVERDUE");
    expect(invoiceStatus({ ...base, sent: true, amountReceived: 1000, today: D("2026-12-01") })).toBe("PAID");
  });

  it("maps onto revenue statuses", () => {
    expect(revenueStatusFor("DRAFT")).toBe("PENDING");
    expect(revenueStatusFor("SENT")).toBe("PENDING");
    expect(revenueStatusFor("PARTIALLY_PAID")).toBe("PARTIALLY_PAID");
    expect(revenueStatusFor("OVERDUE")).toBe("OVERDUE");
    expect(revenueStatusFor("PAID")).toBe("PAID");
  });
});

describe("allocate", () => {
  it("splits in proportion and always sums back to the amount", () => {
    const parts = allocate(100, [1, 1, 1]);
    expect(parts).toEqual([33.33, 33.33, 33.34]);
    expect(parts.reduce((s, p) => s + p, 0)).toBeCloseTo(100, 10);
  });

  it("handles zero weights and empty input", () => {
    expect(allocate(50, [0, 0])).toEqual([0, 50]);
    expect(allocate(50, [])).toEqual([]);
  });
});

describe("revenueShares", () => {
  it("gives each line its share of a part-paid W2 + C2C invoice", () => {
    // 80 h × $75 (W2) and 160 h × $60 (C2C), half paid.
    const shares = revenueShares([6000, 9600], { taxAmount: 0, discount: 156, amountReceived: 7722, outstandingAmount: 7722 });
    expect(shares[0]).toEqual({ revenueAmount: 6000, taxAmount: 0, discount: 60, netRevenue: 5940, amountReceived: 2970, outstandingAmount: 2970 });
    expect(shares[1]).toEqual({ revenueAmount: 9600, taxAmount: 0, discount: 96, netRevenue: 9504, amountReceived: 4752, outstandingAmount: 4752 });
  });
});

describe("helpers", () => {
  it("numbers invoices sequentially from VI-1001, ignoring other formats", () => {
    expect(nextInvoiceNumber([])).toBe("VI-1001");
    expect(nextInvoiceNumber(["VI-1001", "VI-1009", "INV-5000"])).toBe("VI-1010");
  });

  it("adds days across a month end", () => {
    expect(addDays(D("2026-10-16"), 30).toISOString().slice(0, 10)).toBe("2026-11-15");
  });
});
