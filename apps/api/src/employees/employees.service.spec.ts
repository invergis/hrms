import { BadRequestException } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { EmployeesService } from "./employees.service";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../audit/audit.service";
import { EncryptionService } from "../common/crypto/encryption.service";

// The delete flow is the riskiest code in the Employees module: four
// different outcomes depending on delete type + whether related records
// exist + the user's cascade-vs-keep choice. Getting the wrong branch wrong
// either destroys data that should have been kept, or silently fails to
// remove data the user asked to delete. Each test isolates one branch.

describe("EmployeesService.delete", () => {
  let service: EmployeesService;
  let prisma: any;
  let audit: any;

  const employee = { id: "emp-1", name: "Jordan Lee", companyId: "company-1" };

  beforeEach(async () => {
    prisma = {
      client: {
        employee: { findFirst: jest.fn().mockResolvedValue(employee), update: jest.fn(), delete: jest.fn() },
        payrollRecord: { count: jest.fn().mockResolvedValue(0), deleteMany: jest.fn() },
        expenseRecord: { count: jest.fn().mockResolvedValue(0), deleteMany: jest.fn() },
        revenueRecord: { count: jest.fn().mockResolvedValue(0), deleteMany: jest.fn() },
        report: { count: jest.fn().mockResolvedValue(0), updateMany: jest.fn() },
        vendorInvoiceLine: { count: jest.fn().mockResolvedValue(0) },
        $transaction: jest.fn((ops) => Promise.all(ops)),
      },
    };
    audit = { log: jest.fn() };

    const module = await Test.createTestingModule({
      providers: [
        EmployeesService,
        { provide: PrismaService, useValue: prisma },
        { provide: AuditService, useValue: audit },
        // Pass-through stub: these tests are about delete branching, not crypto.
        { provide: EncryptionService, useValue: {
          encrypt: (v: string) => v,
          decrypt: (v: string) => v,
          mask: (v: string) => v,
        }},
      ],
    }).compile();

    service = module.get(EmployeesService);
  });

  it("soft delete marks the employee deleted without touching related records", async () => {
    const result = await service.delete("company-1", "actor-1", "emp-1", { type: "soft", reason: "Resigned" });

    expect(result.mode).toBe("soft");
    expect(prisma.client.employee.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ deleted: "SOFT" }) }),
    );
    expect(prisma.client.employee.delete).not.toHaveBeenCalled();
  });

  it("permanent delete with no related records hard-deletes the row", async () => {
    // all counts already mocked to 0 in beforeEach
    const result = await service.delete("company-1", "actor-1", "emp-1", { type: "permanent", reason: "Test Record" });

    expect(result.mode).toBe("permanent-removed");
    expect(prisma.client.employee.delete).toHaveBeenCalledWith({ where: { id: "emp-1" } });
  });

  it("permanent delete with related records and relatedMode=cascade removes related records then the employee", async () => {
    prisma.client.payrollRecord.count.mockResolvedValue(3);

    const result = await service.delete("company-1", "actor-1", "emp-1", {
      type: "permanent", reason: "Duplicate Employee", relatedMode: "cascade",
    });

    expect(result.mode).toBe("permanent-removed");
    expect(prisma.client.$transaction).toHaveBeenCalled();
    expect(prisma.client.payrollRecord.deleteMany).toHaveBeenCalledWith({ where: { employeeId: "emp-1" } });
    expect(prisma.client.expenseRecord.deleteMany).toHaveBeenCalledWith({ where: { employeeId: "emp-1" } });
    expect(prisma.client.revenueRecord.deleteMany).toHaveBeenCalledWith({ where: { employeeId: "emp-1" } });
  });

  it("refuses a cascade delete when the employee's hours are on vendor invoices", async () => {
    prisma.client.payrollRecord.count.mockResolvedValue(3);
    prisma.client.vendorInvoiceLine.count.mockResolvedValue(2);

    await expect(service.delete("company-1", "actor-1", "emp-1", {
      type: "permanent", reason: "Duplicate Employee", relatedMode: "cascade",
    })).rejects.toThrow(BadRequestException);
    expect(prisma.client.$transaction).not.toHaveBeenCalled();
    expect(prisma.client.employee.delete).not.toHaveBeenCalled();
  });

  it("permanent delete with related records and relatedMode=keep marks deleted=PERMANENT but keeps the row and data", async () => {
    prisma.client.expenseRecord.count.mockResolvedValue(2);

    const result = await service.delete("company-1", "actor-1", "emp-1", {
      type: "permanent", reason: "Incorrect Record", relatedMode: "keep",
    });

    expect(result.mode).toBe("permanent-kept");
    expect(prisma.client.employee.delete).not.toHaveBeenCalled();
    expect(prisma.client.employee.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ deleted: "PERMANENT" }) }),
    );
    // Critical: related records must survive when the user chose "keep".
    expect(prisma.client.payrollRecord.deleteMany).not.toHaveBeenCalled();
    expect(prisma.client.expenseRecord.deleteMany).not.toHaveBeenCalled();
  });

  it("stores 'Other' reason text verbatim from reasonOther, not the literal word 'Other'", async () => {
    await service.delete("company-1", "actor-1", "emp-1", {
      type: "soft", reason: "Other", reasonOther: "Company restructuring",
    });

    expect(prisma.client.employee.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ deletionReason: "Company restructuring" }) }),
    );
  });
});

describe("EmployeesService.cashSurplus payroll breakdown", () => {
  const payroll = (payrollDate: string, v: Record<string, string>) => ({
    payrollDate: new Date(payrollDate), tax: "0", insurance: "0", retirement: "0", otherDeductions: "0", netPay: "0",
    employerLiability: "0", payrollExpense: "0", ...v,
  });
  const make = (payrollRecords: unknown[]) => {
    const prisma: any = {
      client: { employee: { findFirst: jest.fn().mockResolvedValue({ payrollRecords, revenueRecords: [] }) } },
    };
    return { prisma, service: new EmployeesService(prisma, {} as any, {} as any) };
  };

  const records = [
    // Total pay = tax 150.10 + deductions (50.20 + 25 + 10) + net 850 = 1,085.30; liability 83.03.
    payroll("2026-10-15", { tax: "150.10", insurance: "50.20", retirement: "25", otherDeductions: "10", netPay: "850",
      employerLiability: "83.03", payrollExpense: "1208.33" }),
    payroll("2026-11-01", { tax: "300", netPay: "1700", employerLiability: "153", payrollExpense: "2153" }),
  ];

  it("totals tax withheld + employee deductions + net pay, and employer liability, on finalized payroll", async () => {
    const { service, prisma } = make(records);
    const result = await service.cashSurplus("c", "e", {});
    expect(result.totalPay).toBe(3085.3);
    expect(result.employerLiability).toBe(236.03);
    expect(result.payrollCost).toBe(3361.33);
    expect(prisma.client.employee.findFirst.mock.calls[0][0].select.payrollRecords.where).toEqual({ status: "PAID" });
  });

  it("applies the date range by pay date, inclusive", async () => {
    const { service } = make(records);
    const result = await service.cashSurplus("c", "e", { from: "2026-10-01", to: "2026-10-31" });
    expect(result.totalPay).toBe(1085.3);
    expect(result.employerLiability).toBe(83.03);
  });
});
