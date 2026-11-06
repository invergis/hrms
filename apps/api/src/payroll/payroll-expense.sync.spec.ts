import { PAYROLL_EXPENSE_CATEGORIES as SHARED_CATEGORIES } from "@invergis/shared";
import { groupPayrollReport, PAYROLL_EXPENSE_CATEGORIES, payrollFigures } from "./payroll.calc";
import { payrollExpenseLines } from "./payroll-expense.sync";
import { PayrollService } from "./payroll.service";

const dto = {
  employeeId: "emp-1", department: "Engineering", periodStart: "2026-10-01", periodEnd: "2026-10-31",
  payrollDate: "2026-10-31", hours: 160, overtimeHours: 0, rate: 25, bonus: 500, commission: 0, allowance: 0,
  tax: 900, insurance: 100, retirement: 0, otherDeductions: 0, employerLiability: 400, otherEmployerCosts: 0,
  method: "BANK_TRANSFER", status: "PENDING",
} as any;

/** Only what the sync and service touch, keeping the database's guarantee that
 *  (payrollRecordId, payrollComponent) is unique: a second create throws. */
function fakeDb() {
  const payroll = new Map<string, any>();
  const expenses: any[] = [];
  const rowFor = (id: string, component: string) =>
    expenses.find((e) => e.payrollRecordId === id && e.payrollComponent === component);
  const pick = (where: any) => expenses.filter((e) =>
    e.payrollRecordId === where.payrollRecordId
    && !where.payrollComponent.notIn.includes(e.payrollComponent)
    && e.approvalStatus !== where.approvalStatus.not);

  const client: any = {
    employee: { findFirst: async () => ({ id: "emp-1" }) },
    payrollRecord: {
      findMany: async ({ where }: any) => [...payroll.values()].filter((r) =>
        (!where.id?.in || where.id.in.includes(r.id)) && (!where.status || r.status === where.status)),
      findFirst: async ({ where }: any) => payroll.get(where.id) ?? null,
      findUniqueOrThrow: async ({ where }: any) => ({ ...payroll.get(where.id), employee: { companyId: "co-1" } }),
      create: async ({ data }: any) => {
        const row = { employerPaidAmount: 0, employerPaidAt: null, id: `pr-${payroll.size + 1}`, ...data };
        payroll.set(row.id, row);
        return row;
      },
      update: async ({ where, data }: any) => {
        const row = { ...payroll.get(where.id), ...data };
        payroll.set(where.id, row);
        return row;
      },
    },
    expenseRecord: {
      upsert: async ({ where, create, update }: any) => {
        const { payrollRecordId, payrollComponent } = where.payrollRecordId_payrollComponent;
        const existing = rowFor(payrollRecordId, payrollComponent);
        if (existing) return Object.assign(existing, update);
        expenses.push({ ...create });
      },
      updateMany: async ({ where, data }: any) => pick(where).forEach((row) => Object.assign(row, data)),
    },
    $transaction: async (fn: any) => fn(client),
  };

  const audit = { log: jest.fn() };
  return { service: new PayrollService({ client } as any, audit as any), payroll, expenses, rowFor };
}

const live = (rows: any[]) => rows.filter((r) => r.approvalStatus !== "VOIDED");
const sum = (rows: any[]) => rows.reduce((s, r) => s + r.amount, 0);

describe("payroll expense sync", () => {
  async function finalized() {
    const db = fakeDb();
    const record = await db.service.create("co-1", "user-1", dto);
    await db.service.approve("co-1", "user-1", [record.id]);
    return { ...db, id: record.id };
  }

  it("creates nothing until payroll is finalized", async () => {
    const db = fakeDb();
    await db.service.create("co-1", "user-1", dto);
    expect(db.expenses).toHaveLength(0);
  });

  it("posts compensation and employer liability, linked, adding up to Total Expenses", async () => {
    const { expenses, payroll, id } = await finalized();
    expect(expenses.map((e) => [e.category, e.amount])).toEqual([
      [PAYROLL_EXPENSE_CATEGORIES.EMPLOYEE_COMPENSATION, 4500],
      [PAYROLL_EXPENSE_CATEGORIES.EMPLOYER_LIABILITY, 400],
    ]);
    expect(expenses.every((e) => e.payrollRecordId === id && e.employeeId === "emp-1")).toBe(true);
    expect(sum(expenses)).toBe(payroll.get(id).payrollExpense);
  });

  it("posts a third row for other employer costs", async () => {
    const db = fakeDb();
    await db.service.create("co-1", "user-1", { ...dto, status: "PAID", otherEmployerCosts: 75 });
    expect(db.expenses).toHaveLength(3);
    expect(sum(db.expenses)).toBe(4975);
  });

  it("handles a run entered directly as paid", async () => {
    const db = fakeDb();
    await db.service.create("co-1", "user-1", { ...dto, status: "PAID" });
    expect(db.expenses).toHaveLength(2);
  });

  it("does not post duplicates when the same record is saved again", async () => {
    const { service, expenses, id } = await finalized();
    await service.update("co-1", "user-1", id, { ...dto, status: "PAID" });
    await service.update("co-1", "user-1", id, { ...dto, status: "PAID" });
    expect(expenses).toHaveLength(2);
  });

  it("leaves compensation paid and employer liability unpaid when payroll is approved", async () => {
    const { rowFor, id, payroll } = await finalized();
    expect(rowFor(id, "EMPLOYEE_COMPENSATION").approvalStatus).toBe("PAID");
    expect(rowFor(id, "EMPLOYER_LIABILITY").approvalStatus).toBe("APPROVED");
    expect(payrollFigures(payroll.get(id)).employerPaymentStatus).toBe("UNPAID");
  });

  it("marks only the employer rows paid when the liability is remitted", async () => {
    const { service, rowFor, id, payroll } = await finalized();
    await service.payEmployerLiability("co-1", "user-1", { ids: [id] });
    expect(rowFor(id, "EMPLOYER_LIABILITY").approvalStatus).toBe("PAID");
    expect(payrollFigures(payroll.get(id))).toMatchObject({ employerBalance: 0, employerPaymentStatus: "PAID" });
  });

  it("refuses to remit when nothing is owed", async () => {
    const { service, id } = await finalized();
    await service.payEmployerLiability("co-1", "user-1", { ids: [id] });
    await expect(service.payEmployerLiability("co-1", "user-1", { ids: [id] })).rejects.toThrow(/No unpaid/);
  });

  it("updates amounts in place when a finalized run is corrected", async () => {
    const { service, expenses, payroll, id } = await finalized();
    await service.update("co-1", "user-1", id, { ...dto, status: "PAID", hours: 170, employerLiability: 450 });
    expect(expenses).toHaveLength(2);
    expect(sum(live(expenses))).toBe(payroll.get(id).payrollExpense);
    expect(payroll.get(id).payrollExpense).toBe(5200);
  });

  it("reopens only the difference when a correction raises a paid liability", async () => {
    const { service, rowFor, payroll, id } = await finalized();
    await service.payEmployerLiability("co-1", "user-1", { ids: [id] });
    await service.update("co-1", "user-1", id, { ...dto, status: "PAID", employerLiability: 450 });
    expect(payrollFigures(payroll.get(id))).toMatchObject({ employerBalance: 50, employerPaymentStatus: "PARTIAL" });
    expect(rowFor(id, "EMPLOYER_LIABILITY").approvalStatus).toBe("APPROVED");
  });

  it("voids a row whose amount is corrected to zero", async () => {
    const { service, rowFor, id } = await finalized();
    await service.update("co-1", "user-1", id, { ...dto, status: "PAID", employerLiability: 0 });
    expect(rowFor(id, "EMPLOYER_LIABILITY").approvalStatus).toBe("VOIDED");
  });

  it.each(["CANCELLED", "PENDING", "DRAFT"])("voids the rows, keeping them, when a run moves to %s", async (status) => {
    const { service, expenses, id } = await finalized();
    await service.update("co-1", "user-1", id, { ...dto, status });
    expect(expenses).toHaveLength(2);
    expect(live(expenses)).toHaveLength(0);
  });

  it("restores the same rows when a voided run is finalized again", async () => {
    const { service, expenses, id, payroll } = await finalized();
    await service.update("co-1", "user-1", id, { ...dto, status: "CANCELLED" });
    await service.update("co-1", "user-1", id, { ...dto, status: "PAID" });
    expect(live(expenses)).toHaveLength(2);
    expect(sum(live(expenses))).toBe(payroll.get(id).payrollExpense);
  });

  it("owes nothing on a run that isn't finalized", async () => {
    const { service, payroll, id } = await finalized();
    await service.update("co-1", "user-1", id, { ...dto, status: "CANCELLED" });
    expect(payrollFigures(payroll.get(id))).toMatchObject({ employerBalance: 0, employerPaymentStatus: "NOT_DUE" });
  });
});

describe("PAYROLL_EXPENSE_CATEGORIES", () => {
  it("matches the copy the web app uses", () => {
    expect(PAYROLL_EXPENSE_CATEGORIES).toEqual(SHARED_CATEGORIES);
  });
});

describe("payrollExpenseLines", () => {
  const record = {
    status: "PAID", grossPay: "1000.00", bonus: "100.00", commission: "0", allowance: "0", netPay: "900.00",
    tax: "150.00", insurance: "50.00", retirement: "0", otherDeductions: "0", employerLiability: "80.00",
    otherEmployerCosts: "0", payrollExpense: "1180.00", employerPaidAmount: "0",
  };

  it("reads Decimal strings without concatenating them", () => {
    expect(payrollExpenseLines(record).map((l) => l.amount)).toEqual([1100, 80]);
  });

  it("leaves out zero lines", () => {
    const lines = payrollExpenseLines({ ...record, employerLiability: "0", payrollExpense: "1100.00" });
    expect(lines.map((l) => l.component)).toEqual(["EMPLOYEE_COMPENSATION"]);
  });
});

describe("groupPayrollReport", () => {
  const row = (employeeId: string, name: string, date: string, gross: number, liability: number, paid = 0) => ({
    status: "PAID", employeeId, employee: { name }, payrollDate: new Date(date),
    grossPay: gross, bonus: 0, commission: 0, allowance: 0, netPay: gross - 100, tax: 100, insurance: 0, retirement: 0,
    otherDeductions: 0, employerLiability: liability, otherEmployerCosts: 0, payrollExpense: gross + liability,
    employerPaidAmount: paid,
  });
  const records = [
    row("a", "Ana", "2026-09-30T00:00:00Z", 1000, 100, 100),
    row("a", "Ana", "2026-10-31T00:00:00Z", 1000, 100),
    row("b", "Ben", "2026-10-31T00:00:00Z", 2000, 200),
  ];

  it("totals by month, newest first", () => {
    const rows = groupPayrollReport(records, "month");
    expect(rows.map((r) => [r.key, r.records, r.totalExpenses, r.employerBalance])).toEqual([
      ["2026-10", 2, 3300, 300],
      ["2026-09", 1, 1100, 0],
    ]);
  });

  it("totals by employee", () => {
    const rows = groupPayrollReport(records, "employee");
    expect(rows.map((r) => [r.label, r.totalPay, r.employerLiability, r.employerBalance])).toEqual([
      ["Ana", 2000, 200, 100],
      ["Ben", 2000, 200, 200],
    ]);
  });

  it("agrees whichever way it is grouped", () => {
    const total = (groupBy: "month" | "employee") =>
      groupPayrollReport(records, groupBy).reduce((s, r) => s + r.totalExpenses, 0);
    expect(total("month")).toBe(total("employee"));
  });
});
