import { Test } from "@nestjs/testing";
import { BadRequestException } from "@nestjs/common";
import { C2CConsultantsService } from "./c2c-consultants.service";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../audit/audit.service";

// Revenue/cost/profit for a C2C consultant are derived from their invoice
// and payment line items (not a stored ledger), so the arithmetic here is
// the load-bearing logic — getting it wrong silently misreports
// profitability without any error being thrown.
describe("C2CConsultantsService", () => {
  let service: C2CConsultantsService;
  let prisma: any;

  const consultant = (overrides: Partial<any> = {}) => ({
    id: "con-1", name: "Rahul Mehta", status: "ACTIVE",
    timesheets: [{ totalHours: 80 }, { totalHours: 40 }],
    invoiceLineItems: [{ subtotal: 9600 }],
    paymentLineItems: [{ subtotal: 7600 }],
    ...overrides,
  });

  beforeEach(async () => {
    prisma = {
      client: {
        c2CConsultant: {
          count: jest.fn().mockResolvedValue(1),
          findMany: jest.fn().mockResolvedValue([consultant()]),
          findFirst: jest.fn().mockResolvedValue(consultant()),
          create: jest.fn(),
          update: jest.fn(),
          delete: jest.fn(),
        },
        c2CTimesheet: { count: jest.fn().mockResolvedValue(0) },
        c2CInvoiceLineItem: { count: jest.fn().mockResolvedValue(0) },
        c2CPaymentLineItem: { count: jest.fn().mockResolvedValue(0) },
        periodTimesheet: { count: jest.fn().mockResolvedValue(0) },
        c2CVendor: { findFirst: jest.fn().mockResolvedValue({ id: "cli-1" }) },
      },
    };

    const module = await Test.createTestingModule({
      providers: [
        C2CConsultantsService,
        { provide: PrismaService, useValue: prisma },
        { provide: AuditService, useValue: { log: jest.fn() } },
      ],
    }).compile();

    service = module.get(C2CConsultantsService);
  });

  it("computes totalHours/revenue/cost/profit from timesheets and line items", async () => {
    const result = await service.list("company-1", {});
    expect(result.items[0]).toMatchObject({ totalHours: 120, revenue: 9600, cost: 7600, profit: 2000 });
  });

  it("returns 0 margin when there is no revenue yet, instead of NaN/Infinity", async () => {
    prisma.client.c2CConsultant.findMany.mockResolvedValue([
      consultant({ invoiceLineItems: [], paymentLineItems: [] }),
    ]);
    const result = await service.list("company-1", {});
    expect(result.items[0].margin).toBe(0);
  });

  it("refuses to delete a consultant with existing timesheet/invoice/payment history", async () => {
    prisma.client.c2CTimesheet.count.mockResolvedValue(2);
    await expect(service.delete("company-1", "actor-1", "con-1")).rejects.toThrow(BadRequestException);
    expect(prisma.client.c2CConsultant.delete).not.toHaveBeenCalled();
  });

  it("refuses to delete a consultant with semi-monthly timesheets", async () => {
    prisma.client.periodTimesheet.count.mockResolvedValue(1);
    await expect(service.delete("company-1", "actor-1", "con-1")).rejects.toThrow(BadRequestException);
    expect(prisma.client.c2CConsultant.delete).not.toHaveBeenCalled();
  });

  it("deletes a consultant with no history", async () => {
    const result = await service.delete("company-1", "actor-1", "con-1");
    expect(result.deleted).toBe(true);
    expect(prisma.client.c2CConsultant.delete).toHaveBeenCalledWith({ where: { id: "con-1" } });
  });
});
