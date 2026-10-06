import { Test } from "@nestjs/testing";
import { TimesheetsService } from "./timesheets.service";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../audit/audit.service";

// people() pre-fills the rates on a new timesheet. W2 pay comes from the
// employee's hourly pay rate (annual salary ÷ 2080 only for older records
// without one); the bill rate from their vendor pay rate, else their most
// recent timesheet.

describe("TimesheetsService.people", () => {
  let service: TimesheetsService;
  let prisma: any;

  const employee = (overrides: object) => ({
    id: "emp-1", name: "Jordan Lee", initials: "JL", employeeCode: "E-1",
    hourlyRate: null, vendorRate: null, annualSalary: 0, ...overrides,
  });

  beforeEach(async () => {
    prisma = {
      client: {
        employee: { findMany: jest.fn().mockResolvedValue([]) },
        c2CConsultant: { findMany: jest.fn().mockResolvedValue([]) },
        periodTimesheet: { findMany: jest.fn().mockResolvedValue([]) },
      },
    };
    const module = await Test.createTestingModule({
      providers: [
        TimesheetsService,
        { provide: PrismaService, useValue: prisma },
        { provide: AuditService, useValue: { log: jest.fn() } },
      ],
    }).compile();
    service = module.get(TimesheetsService);
  });

  it("uses the hourly pay rate, and the last timesheet's bill rate when no vendor pay rate is set", async () => {
    prisma.client.employee.findMany.mockResolvedValue([employee({ hourlyRate: "45.50", annualSalary: 200000 })]);
    prisma.client.periodTimesheet.findMany.mockResolvedValue([
      { employeeId: "emp-1", consultantId: null, vendorName: "Acme", billRate: "70.00" },
    ]);

    const [w2] = await service.people("company-1");

    expect(w2).toMatchObject({ defaultPayRate: 45.5, defaultBillRate: 70, defaultVendor: "Acme" });
  });

  it("prefers the employee's vendor pay rate over the last timesheet's bill rate", async () => {
    prisma.client.employee.findMany.mockResolvedValue([employee({ hourlyRate: "45.50", vendorRate: "80.00" })]);
    prisma.client.periodTimesheet.findMany.mockResolvedValue([
      { employeeId: "emp-1", consultantId: null, vendorName: "Acme", billRate: "70.00" },
    ]);

    const [w2] = await service.people("company-1");

    expect(w2).toMatchObject({ defaultPayRate: 45.5, defaultBillRate: 80 });
  });

  it("falls back to annual salary ÷ 2080 when no hourly pay rate is set", async () => {
    prisma.client.employee.findMany.mockResolvedValue([employee({ annualSalary: 104000 })]);

    const [w2] = await service.people("company-1");

    expect(w2).toMatchObject({ defaultPayRate: 50, defaultBillRate: 0, defaultVendor: "" });
  });
});
