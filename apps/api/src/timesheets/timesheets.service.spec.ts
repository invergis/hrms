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
      "Timesheet entries cannot be created before the employee's joining date. Jordan Lee joined on Oct 15, 2026, so September 2026 isn't available.",
    );
    expect(prisma.client.periodTimesheet.create).not.toHaveBeenCalled();
  });

  it("allows the month of joining, even when they joined mid-month", async () => {
    await expect(service.create("company-1", "actor-1", { ...dto("2026-10-01"), regularHours: 96 })).rejects.toThrow("inserted");
  });

  it("applies the C2C consultant's start date the same way", async () => {
    await expect(service.create("company-1", "actor-1", dto("2026-08-20", "C2C"))).rejects.toThrow(/before the employee's joining date/);
    await expect(service.create("company-1", "actor-1", dto("2026-09-01", "C2C"))).rejects.toThrow("inserted");
  });

  it("caps hours in the joining month at the weekdays left, 12 from Oct 15", async () => {
    await expect(service.create("company-1", "actor-1", { ...dto("2026-10-01"), regularHours: 96 })).rejects.toThrow("inserted");
    await expect(service.create("company-1", "actor-1", { ...dto("2026-10-01"), regularHours: 96.25 })).rejects.toThrow(/up to 96 regular/);
  });

  it("counts PTO and holiday hours toward that cap, but not overtime", async () => {
    await expect(service.create("company-1", "actor-1", { ...dto("2026-10-01"), regularHours: 92, ptoHours: 8 })).rejects.toThrow(/up to 96 regular/);
    await expect(service.create("company-1", "actor-1", { ...dto("2026-10-01"), regularHours: 96, overtimeHours: 20 })).rejects.toThrow("inserted");
  });

  it("lets an Administrator override with a reason, and audits it", async () => {
    const override = { overrideJoiningDate: true, overrideReason: "Joining date on file is wrong" };
    await expect(service.create("company-1", "actor-1", { ...dto("2026-09-01"), ...override }, "Administrator")).rejects.toThrow("inserted");
    expect(prisma.client.periodTimesheet.create).toHaveBeenCalled();
  });

  it("refuses the override for anyone else, even if they send the flag", async () => {
    const override = { overrideJoiningDate: true, overrideReason: "Joining date on file is wrong" };
    await expect(service.create("company-1", "actor-1", { ...dto("2026-09-01"), ...override }, "HR Manager")).rejects.toThrow(/Only an Administrator/);
    expect(prisma.client.periodTimesheet.create).not.toHaveBeenCalled();
  });

  it("refuses an override without a real reason", async () => {
    const override = { overrideJoiningDate: true, overrideReason: "  ok  " };
    await expect(service.create("company-1", "actor-1", { ...dto("2026-09-01"), ...override }, "Administrator")).rejects.toThrow(/at least 10 characters/);
  });

  it("allows any month when no joining date is recorded", async () => {
    prisma.client.employee.findFirst.mockResolvedValue({ name: "Jordan Lee", startDate: null });
    await expect(service.create("company-1", "actor-1", dto("2020-01-01"))).rejects.toThrow("inserted");
  });
});

// Submitted and approved timesheets can be edited until they're billed on a
// sent invoice. Approved ones stay approved and their draft invoice line is
// rebuilt in the same transaction.
describe("TimesheetsService.update — after submission or approval", () => {
  let service: TimesheetsService;
  let prisma: any;
  let vendorInvoices: any;
  const tx = { periodTimesheet: { update: jest.fn() } };

  const dto = { personType: "W2" as const, personId: "p-1", periodDate: "2026-10-01", vendorName: "Acme", regularHours: 150, billRate: 80, payRate: 50 };
  const existing = (status: string, invoiceStatus?: string) => ({
    id: "ts-1", status,
    invoiceLine: invoiceStatus ? { invoice: { id: "inv-1", invoiceNumber: "VI-1007", status: invoiceStatus } } : null,
  });

  beforeEach(async () => {
    tx.periodTimesheet.update.mockReset().mockResolvedValue({ id: "ts-1" });
    prisma = {
      client: {
        employee: { findFirst: jest.fn().mockResolvedValue({ name: "Jordan Lee", startDate: null }) },
        periodTimesheet: { findFirst: jest.fn().mockResolvedValue(null), update: jest.fn().mockResolvedValue({ id: "ts-1" }) },
        $transaction: jest.fn((fn: any) => fn(tx)),
      },
    };
    vendorInvoices = {
      removeFromDraft: jest.fn().mockResolvedValue({ invoiceNumber: "VI-1007", deleted: false }),
      draftInvoicesFor: jest.fn().mockResolvedValue([]),
      logDrafts: jest.fn(),
      withNumberingRetryMessage: jest.fn((write: any) => write()),
    };
    const module = await Test.createTestingModule({
      providers: [
        TimesheetsService,
        { provide: PrismaService, useValue: prisma },
        { provide: AuditService, useValue: { log: jest.fn() } },
        { provide: VendorInvoicesService, useValue: vendorInvoices },
      ],
    }).compile();
    service = module.get(TimesheetsService);
    jest.spyOn(service as any, "describe").mockReturnValue("Jordan Lee");
    jest.spyOn(service, "get").mockResolvedValue({ id: "ts-1" } as any);
  });

  it("lets a submitted timesheet be edited and resubmitted", async () => {
    jest.spyOn(service as any, "assertExists").mockResolvedValue(existing("SUBMITTED"));
    await service.update("co-1", "u-1", "ts-1", { ...dto, submit: true });
    expect(prisma.client.periodTimesheet.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ status: "SUBMITTED", regularHours: 150 }) }),
    );
    expect(vendorInvoices.removeFromDraft).not.toHaveBeenCalled();
  });

  it("keeps an approved timesheet approved and rebuilds its draft invoice line", async () => {
    jest.spyOn(service as any, "assertExists").mockResolvedValue(existing("APPROVED", "DRAFT"));
    await service.update("co-1", "u-1", "ts-1", dto);
    expect(vendorInvoices.removeFromDraft).toHaveBeenCalledWith(tx, "ts-1");
    const { data } = tx.periodTimesheet.update.mock.calls[0][0];
    expect(data).toMatchObject({ regularHours: 150 });
    expect(data).not.toHaveProperty("status");
    expect(vendorInvoices.draftInvoicesFor).toHaveBeenCalledWith(tx, "co-1", ["ts-1"], { createdById: "u-1" });
  });

  it("requires hours on an approved timesheet", async () => {
    jest.spyOn(service as any, "assertExists").mockResolvedValue(existing("APPROVED"));
    await expect(service.update("co-1", "u-1", "ts-1", { ...dto, regularHours: 0 })).rejects.toThrow("Enter hours before submitting.");
  });

  it("keeps history editable: same person and month, no more hours, no override needed", async () => {
    prisma.client.employee.findFirst.mockResolvedValue({ name: "Jordan Lee", startDate: new Date("2026-10-15T00:00:00Z") });
    const onFile = { ...existing("DRAFT"), employeeId: "p-1", periodStart: new Date("2026-10-01T00:00:00Z"), regularHours: 150, ptoHours: 0, holidayHours: 0 };
    prisma.client.periodTimesheet.findFirst.mockResolvedValueOnce(onFile);
    await service.update("co-1", "u-1", "ts-1", dto);
    expect(prisma.client.periodTimesheet.update).toHaveBeenCalled();
  });

  it("locks a period before joining, even with nothing changed", async () => {
    prisma.client.employee.findFirst.mockResolvedValue({ name: "Jordan Lee", startDate: new Date("2026-12-01T00:00:00Z") });
    const onFile = { ...existing("DRAFT"), employeeId: "p-1", periodStart: new Date("2026-10-01T00:00:00Z"), regularHours: 150, ptoHours: 0, holidayHours: 0 };
    prisma.client.periodTimesheet.findFirst.mockResolvedValueOnce(onFile);
    await expect(service.update("co-1", "u-1", "ts-1", dto)).rejects.toThrow(/joining date/);
    expect(prisma.client.periodTimesheet.update).not.toHaveBeenCalled();
  });

  it("still applies the rule when an edit adds hours to history", async () => {
    prisma.client.employee.findFirst.mockResolvedValue({ name: "Jordan Lee", startDate: new Date("2026-12-01T00:00:00Z") });
    const onFile = { ...existing("DRAFT"), employeeId: "p-1", periodStart: new Date("2026-10-01T00:00:00Z"), regularHours: 100, ptoHours: 0, holidayHours: 0 };
    prisma.client.periodTimesheet.findFirst.mockResolvedValueOnce(onFile);
    await expect(service.update("co-1", "u-1", "ts-1", dto)).rejects.toThrow(/joining date/);
  });

  it("refuses once the timesheet is on a sent invoice", async () => {
    jest.spyOn(service as any, "assertExists").mockResolvedValue(existing("APPROVED", "SENT"));
    await expect(service.update("co-1", "u-1", "ts-1", dto)).rejects.toThrow(/VI-1007, which has been sent/);
    expect(prisma.client.$transaction).not.toHaveBeenCalled();
  });
});

// A period ending before joining is locked for everyone but an Administrator,
// however the request arrives.
describe("TimesheetsService locked periods", () => {
  const joinedLater = {
    id: "ts-1", status: "DRAFT", companyId: "co-1", regularHours: 80, overtimeHours: 0, ptoHours: 0, holidayHours: 0, billRate: 80, payRate: 50,
    periodStart: new Date("2026-07-01T00:00:00Z"), periodEnd: new Date("2026-07-31T00:00:00Z"), vendorName: "Acme", invoiceLine: null,
    employee: { id: "e-1", name: "Ana", initials: "A", employeeCode: "E1", startDate: new Date("2026-08-15T00:00:00Z") }, consultant: null,
  };
  const valid = { ...joinedLater, id: "ts-2", periodStart: new Date("2026-08-01T00:00:00Z"), periodEnd: new Date("2026-08-31T00:00:00Z") };
  let client: any;
  let audit: any;
  let service: TimesheetsService;

  beforeEach(() => {
    client = {
      periodTimesheet: {
        findMany: jest.fn(async ({ where }: any) => [joinedLater, valid].filter((t) => where.id.in.includes(t.id))),
        findFirst: jest.fn(async ({ where }: any) => [joinedLater, valid].find((t) => t.id === where.id)),
        update: jest.fn(), delete: jest.fn(),
      },
      $transaction: jest.fn((fn: any) => fn(client)),
    };
    audit = { log: jest.fn() };
    const invoices = { withNumberingRetryMessage: (w: any) => w(), draftInvoicesFor: async () => [], logDrafts: jest.fn() };
    service = new TimesheetsService({ client } as any, audit, invoices as any);
  });

  it("refuses submit and approve from a direct request", async () => {
    await expect(service.submit("co-1", "u-1", ["ts-1"], "HR Manager")).rejects.toThrow("Unavailable – Before Joining Date");
    await expect(service.approve("co-1", "u-1", ["ts-1"], "HR Manager")).rejects.toThrow("Unavailable – Before Joining Date");
    expect(client.periodTimesheet.update).not.toHaveBeenCalled();
  });

  it("skips locked rows in a bulk action and still does the valid ones", async () => {
    const result = await service.submit("co-1", "u-1", ["ts-1", "ts-2"], "HR Manager");
    expect(result).toMatchObject({ submitted: 1, skipped: 1, skippedNames: ["Ana (before joining date)"] });
    expect(client.periodTimesheet.update).toHaveBeenCalledTimes(1);
  });

  it("refuses delete and reject", async () => {
    await expect(service.remove("co-1", "u-1", "ts-1", "HR Manager")).rejects.toThrow("Unavailable");
    await expect(service.reject("co-1", "u-1", "ts-1", "no", "HR Manager")).rejects.toThrow("Unavailable");
  });

  it("lets an Administrator act, and audits it", async () => {
    await service.submit("co-1", "u-1", ["ts-1"], "Administrator");
    expect(client.periodTimesheet.update).toHaveBeenCalledTimes(1);
    expect(audit.log).toHaveBeenCalledWith(expect.objectContaining({ action: "Joining date override" }));
  });

  it("unlocks by itself when the joining date moves earlier", async () => {
    joinedLater.employee.startDate = new Date("2026-07-20T00:00:00Z");
    const result = await service.submit("co-1", "u-1", ["ts-1"], "HR Manager");
    joinedLater.employee.startDate = new Date("2026-08-15T00:00:00Z");
    expect(result).toMatchObject({ submitted: 1 });
  });
});
