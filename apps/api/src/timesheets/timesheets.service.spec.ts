import { Test } from "@nestjs/testing";
import { TimesheetsService } from "./timesheets.service";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../audit/audit.service";
import { VendorInvoicesService } from "../vendor-invoices/vendor-invoices.service";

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
        { provide: VendorInvoicesService, useValue: {} },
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

// No timesheets before a person's date of joining. The joining month itself
// is allowed, since it holds their first days of work.
describe("TimesheetsService.create — date of joining", () => {
  let service: TimesheetsService;
  let prisma: any;

  const dto = (periodDate: string, personType: "W2" | "C2C" = "W2") => ({
    personType, personId: "p-1", periodDate, vendorName: "Acme", regularHours: 160, billRate: 80, payRate: 50,
  });

  beforeEach(async () => {
    prisma = {
      client: {
        employee: { findFirst: jest.fn().mockResolvedValue({ name: "Jordan Lee", startDate: new Date("2026-10-15T00:00:00Z") }) },
        c2CConsultant: { findFirst: jest.fn().mockResolvedValue({ name: "Rahul Mehta", startDate: new Date("2026-09-03T00:00:00Z") }) },
        periodTimesheet: {
          findFirst: jest.fn().mockResolvedValue(null),
          // Reaching the insert means the date checks passed; stop there.
          create: jest.fn().mockRejectedValue(new Error("inserted")),
        },
      },
    };
    const module = await Test.createTestingModule({
      providers: [
        TimesheetsService,
        { provide: PrismaService, useValue: prisma },
        { provide: AuditService, useValue: { log: jest.fn() } },
        { provide: VendorInvoicesService, useValue: {} },
      ],
    }).compile();
    service = module.get(TimesheetsService);
  });

  it("rejects a month before the employee's date of joining", async () => {
    await expect(service.create("company-1", "actor-1", dto("2026-09-01"))).rejects.toThrow(
      "Jordan Lee joined on Oct 15, 2026, so September 2026 is before their date of joining. Choose October 2026 or later.",
    );
    expect(prisma.client.periodTimesheet.create).not.toHaveBeenCalled();
  });

  it("allows the month of joining, even when they joined mid-month", async () => {
    await expect(service.create("company-1", "actor-1", dto("2026-10-01"))).rejects.toThrow("inserted");
  });

  it("applies the C2C consultant's start date the same way", async () => {
    await expect(service.create("company-1", "actor-1", dto("2026-08-20", "C2C"))).rejects.toThrow(/before their date of joining/);
    await expect(service.create("company-1", "actor-1", dto("2026-09-01", "C2C"))).rejects.toThrow("inserted");
  });

  it("allows any month when no joining date is recorded", async () => {
    prisma.client.employee.findFirst.mockResolvedValue({ name: "Jordan Lee", startDate: null });
    await expect(service.create("company-1", "actor-1", dto("2020-01-01"))).rejects.toThrow("inserted");
  });
});
