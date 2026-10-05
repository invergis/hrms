import { buildChecklist, monthBounds } from "./operations-checklist";

const NOW = new Date("2026-10-03T15:00:00.000Z");
const item = (c: ReturnType<typeof buildChecklist>, key: string) => c.items.find((i) => i.key === key)!;

describe("monthBounds", () => {
  it("spans the whole UTC calendar month", () => {
    const { start, end } = monthBounds(NOW);
    expect(start.toISOString()).toBe("2026-10-01T00:00:00.000Z");
    expect(end.toISOString()).toBe("2026-10-31T23:59:59.999Z");
  });
});

describe("buildChecklist", () => {
  it("marks an empty month outstanding, except expenses", () => {
    const c = buildChecklist(NOW, {
      timesheets: { periodLabel: "Oct 1–15, 2026", activePeople: 3, received: 0, drafts: 0 },
      payroll: [], invoices: { approvedTimesheets: 0, invoiced: 0, inDraft: 0, overdueCount: 0, overdueAmount: 0 }, expenses: [],
    });
    expect(c.label).toBe("October 2026");
    expect(c.total).toBe(6);
    // Expenses, and payments (nothing is overdue).
    expect(c.completed).toBe(2);
    expect(item(c, "invoicesSent")).toMatchObject({ done: false, detail: "No approved timesheets yet this month" });
    expect(item(c, "paymentsReceived")).toMatchObject({ done: true, detail: "No invoices overdue" });
    expect(item(c, "timesheets")).toMatchObject({ done: false, detail: "0 of 3 received · Oct 1–15, 2026" });
    expect(item(c, "payrollApproved")).toMatchObject({ done: false, detail: "No payroll yet this month" });
    expect(item(c, "expensesApproved")).toMatchObject({ done: true, detail: "No expenses this month" });
  });

  it("reports partial approval with counts", () => {
    const c = buildChecklist(NOW, {
      timesheets: { periodLabel: "Oct 1–15, 2026", activePeople: 4, received: 2, drafts: 1 },
      payroll: [
        { employeeId: "a", hours: 80, status: "PAID" },
        { employeeId: "b", hours: 80, status: "PENDING" },
        { employeeId: "c", hours: 0, status: "DRAFT" },
      ],
      invoices: { approvedTimesheets: 4, invoiced: 1, inDraft: 2, overdueCount: 2, overdueAmount: 12500.4 },
      expenses: [{ approvalStatus: "PENDING" }, { approvalStatus: "APPROVED" }],
    });
    expect(item(c, "timesheets")).toMatchObject({ done: false, detail: "2 of 4 received (1 in draft) · Oct 1–15, 2026" });
    expect(item(c, "payrollRun")).toMatchObject({ done: true, detail: "3 records" });
    expect(item(c, "payrollApproved")).toMatchObject({ done: false, detail: "2 of 3 still pending" });
    expect(item(c, "invoicesSent")).toMatchObject({ done: false, detail: "3 of 4 approved not invoiced (2 on draft invoices)" });
    expect(item(c, "paymentsReceived")).toMatchObject({ done: false, detail: "2 invoices overdue · $12,500" });
    expect(item(c, "expensesApproved")).toMatchObject({ done: false, detail: "1 of 2 still pending" });
    expect(c.completed).toBe(1);
  });

  it("is done when every active person's timesheet is in", () => {
    const c = buildChecklist(NOW, {
      timesheets: { periodLabel: "Oct 1–15, 2026", activePeople: 5, received: 5, drafts: 0 },
      payroll: [
        { employeeId: "a", hours: 40, status: "PAID" },
        { employeeId: "a", hours: 40, status: "PAID" },
      ],
      invoices: { approvedTimesheets: 6, invoiced: 6, inDraft: 0, overdueCount: 0, overdueAmount: 0 }, expenses: null,
    });
    expect(item(c, "timesheets")).toMatchObject({ done: true, detail: "All 5 received · Oct 1–15, 2026" });
    expect(item(c, "payrollApproved")).toMatchObject({ done: true, detail: "All 2 approved" });
    expect(item(c, "invoicesSent")).toMatchObject({ done: true, detail: "All 6 approved timesheets invoiced" });
  });

  it("omits sections the caller can't view", () => {
    const c = buildChecklist(NOW, { timesheets: null, payroll: null, invoices: { approvedTimesheets: 0, invoiced: 0, inDraft: 0, overdueCount: 0, overdueAmount: 0 }, expenses: null });
    expect(c.items.map((i) => i.key)).toEqual(["invoicesSent", "paymentsReceived"]);
    expect(c.total).toBe(2);
  });
});
