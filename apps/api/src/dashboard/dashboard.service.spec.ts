import { DashboardService } from "./dashboard.service";

const payroll = (status: string, payrollExpense: string, employerLiability: string, employerPaidAmount = "0") => ({
  status, payrollDate: new Date("2026-10-31T00:00:00Z"), payrollExpense, employerLiability, employerPaidAmount,
  grossPay: "1000", bonus: "0", commission: "0", allowance: "0", netPay: "850", tax: "150",
  insurance: "0", retirement: "0", otherDeductions: "0", otherEmployerCosts: "0",
});

describe("DashboardService profit", () => {
  // Answers queries the way the database would, so a missing filter shows up
  // as a wrong total rather than passing unnoticed.
  const payrollRows = [payroll("PAID", "1100", "100"), payroll("PENDING", "5000", "100"), payroll("CANCELLED", "7000", "100")];
  const expenseRows = [
    { expenseDate: new Date("2026-10-31T00:00:00Z"), amount: "1000", payrollRecordId: "pr-1" },
    { expenseDate: new Date("2026-10-31T00:00:00Z"), amount: "100", payrollRecordId: "pr-1" },
    { expenseDate: new Date("2026-10-31T00:00:00Z"), amount: "200", payrollRecordId: null },
  ];
  const finalized = (status?: string) => payrollRows.filter((p) => !status || p.status === status);

  const client = {
    employee: {
      findMany: async ({ include }: any) => [{
        id: "e", name: "Ana", initials: "A", department: "Eng", status: "ACTIVE",
        payrollRecords: finalized(include.payrollRecords.where?.status),
        revenueRecords: [{ revenueAmount: "3000", amountReceived: "0", invoiceNumber: "I-1" }],
        expenseRecords: expenseRows.filter((x) => include.expenseRecords?.where?.payrollRecordId !== null || !x.payrollRecordId),
      }],
    },
    expenseRecord: {
      findMany: async ({ where }: any) =>
        expenseRows.filter((x) => where.payrollRecordId !== null || !x.payrollRecordId),
    },
    payrollRecord: { findMany: async ({ where }: any) => finalized(where.status) },
    revenueRecord: {
      findMany: async ({ where }: any) =>
        where.consultantId ? []
        : where.vendorInvoiceLineId === null ? [{ amountReceived: "250.50" }]
        : [{ invoiceDate: new Date("2026-10-31T00:00:00Z"), revenueAmount: "3000" }],
    },
    vendorInvoicePayment: { findMany: async () => [{ amount: "2000.10" }, { amount: "500.20" }] },
  };
  const service = new DashboardService({ client } as any);

  it("counts finalized payroll once, leaving out its mirrored expense rows", async () => {
    const summary = await service.summary("co-1");
    expect(summary.payrollCost).toBe(1100);
    expect(summary.expenseCost).toBe(200);
    expect(summary.profitTotal).toBe(1700); // 3000 - 1100 - 200
  });

  it("reports unpaid liability without deducting it from profit a second time", async () => {
    const summary = await service.summary("co-1");
    expect(summary.employerLiabilityOwed).toBe(100);
    expect(summary.profitTotal).toBe(1700);
  });

  it("works out company cash surplus from company-wide receipts, counting payroll once", async () => {
    const summary = await service.summary("co-1");
    expect(summary.companyPaymentsReceived).toBe(2750.8); // 2000.10 + 500.20 + 250.50
    expect(summary.companyExpenses).toBe(1300); // 1100 payroll + 200 other
    expect(summary.companyCashSurplus).toBe(1450.8);
  });

  it("leaves rejected expenses out of company cash surplus", async () => {
    expenseRows.push({ expenseDate: new Date("2026-10-31T00:00:00Z"), amount: "5000", payrollRecordId: null, approvalStatus: "REJECTED" } as any);
    const summary = await service.summary("co-1");
    expenseRows.pop();
    expect(summary.companyExpenses).toBe(1300);
  });

  it("hides company cash surplus from roles that can't see all of it", async () => {
    const summary = await service.summary("co-1", [
      { module: "PAYROLL", canView: true, canEdit: false, canDelete: false },
      { module: "REVENUE", canView: true, canEdit: false, canDelete: false },
    ]);
    expect(summary.companyCashSurplus).toBeNull();
  });

  it("keeps the monthly chart on the same basis", async () => {
    const [month] = await service.monthlyPerformance("co-1");
    expect(month).toMatchObject({ payroll: 1100, revenue: 3000, profit: 1700 });
  });

  it("ranks employees on the same basis", async () => {
    const [top] = await service.topPerformers("co-1");
    expect(top.profit).toBe(1700);
  });
});
