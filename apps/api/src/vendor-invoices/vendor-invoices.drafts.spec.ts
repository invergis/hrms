import { VendorInvoicesService } from "./vendor-invoices.service";

// Approving a timesheet puts it on its vendor's draft invoice for the month
// the work was done — an existing draft when there is one, a new draft
// otherwise — and rejecting it takes it back off.

const sheet = (overrides: object = {}) => ({
  id: "ts-1", status: "APPROVED", vendorName: "Acme Corp",
  periodStart: new Date("2026-08-01T00:00:00Z"), periodEnd: new Date("2026-08-31T00:00:00Z"),
  regularHours: "160", overtimeHours: "0", billRate: "60.00",
  employeeId: "emp-1", consultantId: null,
  employee: { name: "Jordan Lee", department: "Engineering" }, consultant: null,
  invoiceLine: null,
  ...overrides,
});

function fakeTx({ sheets = [sheet()], drafts = [] as any[], numbers = ["VI-1001"], codes = [] as string[] } = {}) {
  const lines: { lineAmount: number }[] = [];
  return {
    periodTimesheet: { findMany: jest.fn().mockResolvedValue(sheets) },
    vendor: { findMany: jest.fn().mockResolvedValue([]) },
    vendorInvoice: {
      findMany: jest.fn((args: any) => Promise.resolve(
        args.where.status === "DRAFT" ? drafts : numbers.map((invoiceNumber) => ({ invoiceNumber })),
      )),
      create: jest.fn((args: any) => Promise.resolve({ id: "inv-new", ...args.data })),
      update: jest.fn().mockResolvedValue({}),
      delete: jest.fn().mockResolvedValue({}),
      findUniqueOrThrow: jest.fn().mockResolvedValue({
        id: "inv", invoiceNumber: "VI-X", subtotal: 0, taxAmount: 0, discount: 0,
        sentAt: null, dueDate: new Date("2026-11-06T00:00:00Z"), issueDate: new Date(), lines: [], payments: [],
      }),
    },
    vendorInvoiceLine: {
      create: jest.fn((args: any) => { lines.push(args.data); return Promise.resolve({ id: `line-${lines.length}` }); }),
      findMany: jest.fn(() => Promise.resolve(lines)),
      findUnique: jest.fn(),
      delete: jest.fn().mockResolvedValue({}),
      count: jest.fn(),
    },
    revenueRecord: {
      findMany: jest.fn().mockResolvedValue(codes.map((revenueCode) => ({ revenueCode }))),
      create: jest.fn().mockResolvedValue({}),
      update: jest.fn().mockResolvedValue({}),
    },
  };
}

describe("VendorInvoicesService.draftInvoicesFor", () => {
  const service = new VendorInvoicesService({} as any, { log: jest.fn() } as any);

  it("adds to the vendor's existing draft for that month, matching the vendor name loosely", async () => {
    const draft = {
      id: "inv-7", invoiceNumber: "VI-1007", vendorName: "acme  corp", status: "DRAFT",
      issueDate: new Date("2026-09-02T00:00:00Z"), dueDate: new Date("2026-10-02T00:00:00Z"),
    };
    const tx = fakeTx({ drafts: [draft], codes: ["RV-VI-1007-1", "RV-VI-1007-2"] });

    const [result] = await service.draftInvoicesFor(tx as any, "co-1", ["ts-1"]);

    expect(tx.vendorInvoice.create).not.toHaveBeenCalled();
    expect(result).toMatchObject({ id: "inv-7", invoiceNumber: "VI-1007", isNew: false, added: 1, totalAmount: 9600 });
    expect(tx.vendorInvoiceLine.create.mock.calls[0][0].data).toMatchObject({ invoiceId: "inv-7", timesheetId: "ts-1", hours: 160, rate: 60 });
    expect(tx.revenueRecord.create.mock.calls[0][0].data).toMatchObject({
      revenueCode: "RV-VI-1007-3", invoiceNumber: "VI-1007", invoiceDate: draft.issueDate, dueDate: draft.dueDate,
    });
    expect(tx.vendorInvoice.update).toHaveBeenCalledWith({ where: { id: "inv-7" }, data: { subtotal: 9600 } });
  });

  it("starts a new draft, numbered after the last invoice, when the vendor has none that month", async () => {
    const tx = fakeTx();

    const [result] = await service.draftInvoicesFor(tx as any, "co-1", ["ts-1"], { createdById: "u-1" });

    expect(result).toMatchObject({ invoiceNumber: "VI-1002", isNew: true, added: 1 });
    expect(tx.vendorInvoice.create.mock.calls[0][0].data).toMatchObject({
      invoiceNumber: "VI-1002", vendorName: "Acme Corp", status: "DRAFT", createdById: "u-1",
      periodStart: new Date("2026-08-01T00:00:00Z"),
    });
    expect(tx.revenueRecord.create.mock.calls[0][0].data.revenueCode).toBe("RV-VI-1002-1");
  });

  it("leaves alone timesheets that aren't approved, are already invoiced, or have no billable hours", async () => {
    const tx = fakeTx({
      sheets: [
        sheet({ id: "a", status: "SUBMITTED" }),
        sheet({ id: "b", invoiceLine: { id: "line-x" } }),
        sheet({ id: "c", regularHours: "0" }),
      ],
    });

    await expect(service.draftInvoicesFor(tx as any, "co-1", ["a", "b", "c"])).resolves.toEqual([]);
    expect(tx.vendorInvoiceLine.create).not.toHaveBeenCalled();
  });
});

describe("VendorInvoicesService.removeFromDraft", () => {
  const service = new VendorInvoicesService({} as any, { log: jest.fn() } as any);

  it("deletes the draft when its last line is removed", async () => {
    const tx = fakeTx();
    tx.vendorInvoiceLine.findUnique.mockResolvedValue({ id: "line-1", invoiceId: "inv-7", invoice: { status: "DRAFT", invoiceNumber: "VI-1007" } });
    tx.vendorInvoiceLine.count.mockResolvedValue(0);

    await expect(service.removeFromDraft(tx as any, "ts-1")).resolves.toEqual({ invoiceNumber: "VI-1007", deleted: true });
    expect(tx.vendorInvoiceLine.delete).toHaveBeenCalledWith({ where: { id: "line-1" } });
    expect(tx.vendorInvoice.delete).toHaveBeenCalledWith({ where: { id: "inv-7" } });
  });

  it("keeps a draft that still has other lines, and resets its subtotal", async () => {
    const tx = fakeTx();
    tx.vendorInvoiceLine.findUnique.mockResolvedValue({ id: "line-1", invoiceId: "inv-7", invoice: { status: "DRAFT", invoiceNumber: "VI-1007" } });
    tx.vendorInvoiceLine.count.mockResolvedValue(2);

    await expect(service.removeFromDraft(tx as any, "ts-1")).resolves.toEqual({ invoiceNumber: "VI-1007", deleted: false });
    expect(tx.vendorInvoice.delete).not.toHaveBeenCalled();
    expect(tx.vendorInvoice.update).toHaveBeenCalledWith({ where: { id: "inv-7" }, data: { subtotal: 0 } });
  });

  it("refuses once the invoice has been sent", async () => {
    const tx = fakeTx();
    tx.vendorInvoiceLine.findUnique.mockResolvedValue({ id: "line-1", invoiceId: "inv-7", invoice: { status: "SENT", invoiceNumber: "VI-1007" } });

    await expect(service.removeFromDraft(tx as any, "ts-1")).rejects.toThrow(/has been sent/);
    expect(tx.vendorInvoiceLine.delete).not.toHaveBeenCalled();
  });
});
