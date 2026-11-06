import { ExpensesService } from "./expenses.service";

describe("ExpensesService payroll rows", () => {
  const manual = { id: "x-1", expenseCode: "EX-1", payrollRecordId: null };
  const linked = { id: "x-2", expenseCode: "PR-1026-ER", payrollRecordId: "pr-1" };
  let client: any;
  let service: ExpensesService;

  beforeEach(() => {
    client = {
      expenseRecord: {
        findFirst: jest.fn(async ({ where }: any) => [manual, linked].find((r) => r.id === where.id)),
        findMany: jest.fn(async () => [
          { amount: "1000.00", approvalStatus: "PAID", payrollRecordId: "pr-1", payrollComponent: "EMPLOYEE_COMPENSATION" },
          { amount: "100.00", approvalStatus: "APPROVED", payrollRecordId: "pr-1", payrollComponent: "EMPLOYER_LIABILITY" },
          { amount: "999.00", approvalStatus: "VOIDED", payrollRecordId: "pr-2", payrollComponent: "EMPLOYEE_COMPENSATION" },
          { amount: "50.00", approvalStatus: "PENDING", payrollRecordId: null, payrollComponent: null },
        ]),
        update: jest.fn(async () => manual),
        delete: jest.fn(),
        create: jest.fn(),
      },
      payrollRecord: {
        findMany: jest.fn(async () => [{
          status: "PAID", grossPay: "1000", bonus: "0", commission: "0", allowance: "0", netPay: "900", tax: "100",
          insurance: "0", retirement: "0", otherDeductions: "0", employerLiability: "100", otherEmployerCosts: "0",
          payrollExpense: "1100", employerPaidAmount: "0",
        }]),
      },
    };
    service = new ExpensesService({ client } as any, { log: jest.fn() } as any);
  });

  it("separates payroll, employer liability and other expenses, leaving out voided rows", async () => {
    expect(await service.summary("co-1")).toMatchObject({
      totalAmount: 1150, payrollCompensation: 1000, employerLiability: 100,
      operatingExpenses: 50, employerLiabilityUnpaid: 100,
    });
  });

  it("won't let a payroll row be edited, approved or deleted here", async () => {
    const dto = { category: "Travel" } as any;
    await expect(service.update("co-1", "u", linked.id, dto)).rejects.toThrow(/comes from payroll/);
    await expect(service.setApproval("co-1", "u", linked.id, "PAID")).rejects.toThrow(/comes from payroll/);
    await expect(service.delete("co-1", "u", linked.id)).rejects.toThrow(/comes from payroll/);
    expect(client.expenseRecord.update).not.toHaveBeenCalled();
    expect(client.expenseRecord.delete).not.toHaveBeenCalled();
  });

  it("still allows those actions on manual expenses", async () => {
    await expect(service.delete("co-1", "u", manual.id)).resolves.toEqual({ deleted: true });
  });

  it("reserves the payroll categories", async () => {
    const dto = { category: "Employer Payroll Liability" } as any;
    await expect(service.create("co-1", "u", dto)).rejects.toThrow(/used for payroll/);
    await expect(service.update("co-1", "u", manual.id, dto)).rejects.toThrow(/used for payroll/);
  });
});
