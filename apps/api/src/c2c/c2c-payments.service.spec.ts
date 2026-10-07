import { Test } from "@nestjs/testing";
import { BadRequestException } from "@nestjs/common";
import { C2CPaymentsService } from "./c2c-payments.service";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../audit/audit.service";

// Payments must only ever be generated from approved timesheets (or ones
// billed under the old C2C invoices) that don't yet have a payment line
// item — paying for unapproved hours, or paying twice, would silently
// overpay the employer.
// The employer isn't a managed record, so payments group by matching its
// free-text name exactly.
describe("C2CPaymentsService.generate", () => {
  let service: C2CPaymentsService;
  let prisma: any;

  const dto = { employerName: "Nexus IT Partners", periodStart: "2026-07-01" };

  beforeEach(async () => {
    prisma = {
      client: {
        c2CTimesheet: { findMany: jest.fn() },
        c2CPayment: {
          findUnique: jest.fn().mockResolvedValue(null),
          update: jest.fn(),
          create: jest.fn().mockResolvedValue({ id: "pmt-1" }),
          findUniqueOrThrow: jest.fn().mockResolvedValue({ id: "pmt-1", paymentNumber: "PMT-1001" }),
          count: jest.fn().mockResolvedValue(0),
        },
        c2CPaymentLineItem: { createMany: jest.fn() },
        $transaction: jest.fn((fn) => fn(prisma.client)),
      },
    };

    const module = await Test.createTestingModule({
      providers: [
        C2CPaymentsService,
        { provide: PrismaService, useValue: prisma },
        { provide: AuditService, useValue: { log: jest.fn() } },
      ],
    }).compile();

    service = module.get(C2CPaymentsService);
  });

  it("rejects generating a payment when there are no approved, unpaid timesheets", async () => {
    prisma.client.c2CTimesheet.findMany.mockResolvedValue([]);
    await expect(service.generate("company-1", "actor-1", dto)).rejects.toThrow(BadRequestException);
  });

  it("only queries APPROVED/INVOICED timesheets without an existing payment line item, scoped to the employer's consultants", async () => {
    prisma.client.c2CTimesheet.findMany.mockResolvedValue([
      { id: "ts-1", consultantId: "con-1", totalHours: 80, consultant: { payRate: 95 } },
    ]);

    await service.generate("company-1", "actor-1", dto);

    expect(prisma.client.c2CTimesheet.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          status: { in: ["APPROVED", "INVOICED"] },
          consultant: { employerName: "Nexus IT Partners" },
          paymentLineItem: null,
        }),
      }),
    );
    expect(prisma.client.c2CPaymentLineItem.createMany).toHaveBeenCalledWith({
      data: [{ consultantId: "con-1", timesheetId: "ts-1", hoursWorked: 80, rate: 95, subtotal: 7600, paymentId: "pmt-1" }],
    });
  });
});
