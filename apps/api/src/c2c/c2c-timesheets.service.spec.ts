import { C2CTimesheetsService } from "./c2c-timesheets.service";

const day = (d: string) => new Date(`${d}T00:00:00.000Z`);

describe("C2CTimesheetsService joining date", () => {
  const entry = { id: "e-1", timesheetId: "t-1", workDate: day("2026-08-10"), hours: 8 };
  const timesheet = {
    id: "t-1", status: "DRAFT", label: "August 2026", periodStart: day("2026-08-01"), periodEnd: day("2026-08-31"),
    totalHours: 8, entries: [entry], consultant: { name: "Ana", startDate: day("2026-08-15") },
  };
  const reason = { overrideJoiningDate: true, overrideReason: "Start date on file is wrong" };
  let client: any;
  let audit: any;
  let service: C2CTimesheetsService;

  beforeEach(() => {
    client = {
      c2CTimesheet: { findFirst: jest.fn(async () => timesheet), update: jest.fn(async () => timesheet) },
      c2CTimesheetEntry: {
        findFirst: jest.fn(async () => entry), create: jest.fn(), update: jest.fn(),
        aggregate: jest.fn(async () => ({ _sum: { hours: 8 } })), findMany: jest.fn(async () => [entry]),
      },
    };
    audit = { log: jest.fn() };
    service = new C2CTimesheetsService({ client } as any, audit);
  });

  const add = (date: string, extra = {}, role?: string) =>
    service.addEntry("co", "u", "t-1", { workDate: date, hours: 8, ...extra }, role);

  it("refuses a daily entry before the joining date", async () => {
    await expect(add("2026-08-14")).rejects.toThrow("before the employee's joining date");
    expect(client.c2CTimesheetEntry.create).not.toHaveBeenCalled();
  });

  it("accepts the joining date itself", async () => {
    await add("2026-08-15");
    expect(client.c2CTimesheetEntry.create).toHaveBeenCalled();
  });

  it("lets an Administrator add one with a reason, and audits it", async () => {
    await add("2026-08-14", reason, "Administrator");
    expect(client.c2CTimesheetEntry.create).toHaveBeenCalled();
    expect(audit.log).toHaveBeenCalledWith(expect.objectContaining({
      action: "Joining date override", details: expect.stringContaining("Start date on file is wrong"),
    }));
  });

  it("forbids anyone else, even with the flag", async () => {
    await expect(add("2026-08-14", reason, "HR Manager")).rejects.toThrow(/Only an Administrator/);
  });

  it("keeps an entry already on file editable", async () => {
    await service.updateEntry("co", "u", "t-1", "e-1", { notes: "tidied up" });
    await service.updateEntry("co", "u", "t-1", "e-1", { hours: 6 });
    expect(client.c2CTimesheetEntry.update).toHaveBeenCalledTimes(2);
  });

  it("won't add hours to an entry on a date before joining", async () => {
    await expect(service.updateEntry("co", "u", "t-1", "e-1", { hours: 10 })).rejects.toThrow("before the employee's joining date");
  });

  it("won't move an entry to a date before joining", async () => {
    await expect(service.updateEntry("co", "u", "t-1", "e-1", { workDate: "2026-08-11" })).rejects.toThrow("before the employee's joining date");
  });
});
