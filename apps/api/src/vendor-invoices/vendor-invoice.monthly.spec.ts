import { monthlyInvoiceReport, type MonthlyInvoiceInput } from "./vendor-invoice.monthly";

const jordan = { type: "W2" as const, id: "emp-1", name: "Jordan Lee", code: "E-1" };
const rahul = { type: "C2C" as const, id: "con-1", name: "Rahul Mehta", code: "C2C-1" };

const invoice = (o: Partial<MonthlyInvoiceInput>): MonthlyInvoiceInput => ({
  id: "inv", periodStart: new Date("2026-09-01T00:00:00Z"), status: "SENT", sentAt: new Date("2026-10-02T00:00:00Z"),
  taxAmount: 0, discount: 0, totalAmount: 0, amountReceived: 0, outstandingAmount: 0, paymentCount: 0, lines: [],
  ...o,
});

describe("monthlyInvoiceReport", () => {
  // Acme, September: Jordan $6,000 + Rahul $4,000, partly paid ($5,000).
  const acmeSept = invoice({
    id: "inv-1", status: "PARTIALLY_PAID", totalAmount: 10000, amountReceived: 5000, outstandingAmount: 5000, paymentCount: 2,
    lines: [{ lineAmount: 6000, person: jordan }, { lineAmount: 4000, person: rahul }],
  });
  // Globex, September: Jordan again, still a draft.
  const globexSeptDraft = invoice({
    id: "inv-2", status: "DRAFT", sentAt: null, totalAmount: 2000, outstandingAmount: 2000,
    lines: [{ lineAmount: 2000, person: jordan }],
  });
  // Acme, October: Jordan, fully paid.
  const acmeOct = invoice({
    id: "inv-3", periodStart: new Date("2026-10-01T00:00:00Z"), status: "PAID",
    totalAmount: 7000, amountReceived: 7000, outstandingAmount: 0, paymentCount: 1,
    lines: [{ lineAmount: 7000, person: jordan }],
  });

  const report = monthlyInvoiceReport("2026", [acmeSept, globexSeptDraft, acmeOct]);

  it("returns all twelve months, filling empty ones with zeros", () => {
    expect(report.months.map((m) => m.month)).toEqual([
      "2026-01", "2026-02", "2026-03", "2026-04", "2026-05", "2026-06",
      "2026-07", "2026-08", "2026-09", "2026-10", "2026-11", "2026-12",
    ]);
    expect(report.months[0]).toMatchObject({ raised: 0, invoiced: 0, received: 0 });
  });

  it("counts company invoices by the month worked; drafts are raised but not sent or owed", () => {
    expect(report.months[8]).toEqual({
      month: "2026-09", raised: 2, sent: 1, paid: 0, overdue: 0, paymentsRecorded: 2,
      invoiced: 12000, received: 5000, outstanding: 5000,
    });
    expect(report.months[9]).toMatchObject({ raised: 1, sent: 1, paid: 1, invoiced: 7000, received: 7000, outstanding: 0 });
    expect(report.totals).toMatchObject({ raised: 3, sent: 2, paid: 1, paymentsRecorded: 3, invoiced: 19000, received: 12000 });
  });

  it("splits a shared invoice's payments across people by line amount", () => {
    const j = report.people.find((p) => p.id === "emp-1")!;
    const r = report.people.find((p) => p.id === "con-1")!;
    // Jordan: 60% of the Acme invoice plus the Globex draft.
    expect(j.months[8]).toMatchObject({ raised: 2, sent: 1, invoiced: 8000, received: 3000, outstanding: 3000 });
    expect(r.months[8]).toMatchObject({ raised: 1, sent: 1, invoiced: 4000, received: 2000, outstanding: 2000 });
    expect(j.totals).toMatchObject({ raised: 3, invoiced: 15000, received: 10000 });
    // People's shares add back up to the company figures.
    expect(j.months[8].received + r.months[8].received).toBe(report.months[8].received);
  });

  it("counts an invoice once per person even with several lines for them", () => {
    const twoLines = invoice({
      totalAmount: 3000, outstandingAmount: 3000,
      lines: [{ lineAmount: 1000, person: jordan }, { lineAmount: 2000, person: jordan }],
    });
    const [p] = monthlyInvoiceReport("2026", [twoLines]).people;
    expect(p.months[8]).toMatchObject({ raised: 1, invoiced: 3000 });
  });

  it("includes tax and discount in each person's invoiced share", () => {
    const taxed = invoice({
      taxAmount: 100, discount: 50, totalAmount: 1050, outstandingAmount: 1050,
      lines: [{ lineAmount: 500, person: jordan }, { lineAmount: 500, person: rahul }],
    });
    const people = monthlyInvoiceReport("2026", [taxed]).people;
    expect(people.map((p) => p.months[8].invoiced)).toEqual([525, 525]);
  });

  it("lists people alphabetically", () => {
    expect(report.people.map((p) => p.name)).toEqual(["Jordan Lee", "Rahul Mehta"]);
  });
});
