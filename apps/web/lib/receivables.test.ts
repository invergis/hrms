import { describe, expect, it } from "vitest";
import {
  EMPTY_FILTERS, applyFilters, followUp, needsAttention, reminderMailto, sortInvoices, summarize, type ReceivableInvoice,
} from "./receivables";

const TODAY = "2026-10-07";

const inv = (overrides: Partial<ReceivableInvoice> = {}): ReceivableInvoice => ({
  id: "i1", invoiceNumber: "VI-1001", vendorName: "Acme", issueDate: "2026-09-01", dueDate: "2026-10-01",
  totalAmount: 1000, amountReceived: 0, outstandingAmount: 1000, status: "SENT", sentAt: "2026-09-01T10:00:00Z",
  paidAt: null, reminderCount: 0, lastReminderAt: null, promiseDate: null, ...overrides,
});

describe("followUp", () => {
  it("labels overdue invoices with the days past due, even when partly paid", () => {
    expect(followUp(inv({ dueDate: "2026-08-23" }), TODAY)).toMatchObject({ kind: "overdue", label: "Overdue · 45 days", daysOverdue: 45 });
    expect(followUp(inv({ dueDate: "2026-10-06", amountReceived: 200, outstandingAmount: 800, status: "PARTIALLY_PAID" }), TODAY))
      .toMatchObject({ kind: "overdue", label: "Overdue · 1 day" });
  });

  it("separates due today, due soon and simply sent", () => {
    expect(followUp(inv({ dueDate: TODAY }), TODAY).kind).toBe("due-today");
    expect(followUp(inv({ dueDate: "2026-10-12" }), TODAY)).toMatchObject({ kind: "due-soon", label: "Due in 5 days" });
    expect(followUp(inv({ dueDate: "2026-11-30" }), TODAY).kind).toBe("sent");
    expect(followUp(inv({ dueDate: "2026-11-30", amountReceived: 1, outstandingAmount: 999 }), TODAY).kind).toBe("partial");
  });

  it("never chases drafts or paid invoices", () => {
    expect(followUp(inv({ status: "DRAFT", dueDate: "2026-01-01" }), TODAY).kind).toBe("draft");
    expect(followUp(inv({ status: "PAID", outstandingAmount: 0, dueDate: "2026-01-01" }), TODAY).kind).toBe("paid");
  });
});

describe("summarize", () => {
  const list = [
    inv({ id: "a", dueDate: "2026-08-01", outstandingAmount: 500 }), // 67 days overdue
    inv({ id: "b", dueDate: "2026-10-01", outstandingAmount: 300 }), // 6 days overdue
    inv({ id: "c", dueDate: "2026-10-10", outstandingAmount: 200, vendorName: "Beta" }), // due this week
    inv({ id: "d", dueDate: "2026-11-01", outstandingAmount: 100, vendorName: "beta " }), // due in 25 days
    inv({ id: "e", status: "DRAFT", totalAmount: 900 }),
    inv({ id: "f", status: "PAID", outstandingAmount: 0, issueDate: "2026-09-01", paidAt: "2026-09-21" }), // 20 days to pay
    inv({ id: "g", status: "PAID", outstandingAmount: 0, issueDate: "2026-05-01", paidAt: "2026-06-10" }), // previous window
  ];

  it("adds up what's owed, overdue and coming due", () => {
    const s = summarize(list, TODAY);
    expect(s.outstanding).toEqual({ amount: 1100, count: 4, vendors: 2 });
    expect(s.overdue).toMatchObject({ amount: 800, count: 2, attentionCount: 1 });
    expect(s.dueThisWeek).toEqual({ amount: 200, count: 1 });
    expect(s.due30).toEqual({ amount: 300, count: 2 });
    expect(s.drafts).toEqual({ amount: 900, count: 1 });
  });

  it("averages days to payment over the last 90 days, with the 90 before for comparison", () => {
    expect(summarize(list, TODAY).daysToPay).toEqual({ average: 20, previous: 40, count: 1 });
  });

  it("lists invoices more than 30 days overdue, oldest first", () => {
    expect(needsAttention(list, TODAY).map((i) => i.id)).toEqual(["a"]);
  });
});

describe("applyFilters and sortInvoices", () => {
  const list = [
    inv({ id: "a", dueDate: "2026-08-01", outstandingAmount: 500, issueDate: "2026-07-01" }),
    inv({ id: "b", dueDate: "2026-12-01", outstandingAmount: 50, issueDate: "2026-10-01", vendorName: "Beta" }),
    inv({ id: "c", status: "PAID", outstandingAmount: 0, dueDate: "2026-07-01" }),
  ];

  it("filters by overdue only, vendor, issue date and balance", () => {
    expect(applyFilters(list, { ...EMPTY_FILTERS, quick: "overdue" }, TODAY).map((i) => i.id)).toEqual(["a"]);
    expect(applyFilters(list, { ...EMPTY_FILTERS, vendor: " beta" }, TODAY).map((i) => i.id)).toEqual(["b"]);
    expect(applyFilters(list, { ...EMPTY_FILTERS, from: "2026-09-15" }, TODAY).map((i) => i.id)).toEqual(["b"]);
    expect(applyFilters(list, { ...EMPTY_FILTERS, minAmount: "100" }, TODAY).map((i) => i.id)).toEqual(["a"]);
  });

  it("keeps money still owed at the top when sorting by due date", () => {
    expect(sortInvoices(list, "due-asc").map((i) => i.id)).toEqual(["a", "b", "c"]);
  });
});

describe("reminderMailto", () => {
  it("addresses the vendor and lists each unpaid invoice", () => {
    const url = reminderMailto("Acme", "ap@acme.com", [{ invoiceNumber: "VI-1001", outstandingAmount: 1250.5, dueDate: "2026-09-30" }]);
    expect(url.startsWith("mailto:ap%40acme.com?subject=Payment%20reminder%3A%20invoice%20VI-1001")).toBe(true);
    expect(decodeURIComponent(url)).toContain("• VI-1001 — $1,250.50 due Sep 30, 2026");
  });
});
