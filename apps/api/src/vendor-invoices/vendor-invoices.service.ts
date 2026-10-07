import { BadRequestException, ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma, VendorInvoiceStatus } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../audit/audit.service";
import { labelFor, monthOf, monthPeriods, parseMonth, periodFor } from "../timesheets/timesheet-period";
import { billableHours } from "../timesheets/timesheet.calc";
import {
  CreateVendorInvoicesDto, ListVendorInvoicesQuery, MarkPaidDto, RecordPaymentDto, UpdateVendorInvoiceDto,
} from "./dto/vendor-invoice.dto";
import { monthlyInvoiceReport } from "./vendor-invoice.monthly";
import { addDays, invoiceTotals, lineAmount, nextInvoiceNumber, round2 } from "./vendor-invoice.calc";
import { recomputeInvoice, refreshOverdue } from "./vendor-invoice.sync";

const DEFAULT_TERMS_DAYS = 30;

const iso = (d: Date | null | undefined) => (d ? d.toISOString().slice(0, 10) : null);
const dateOnly = (s: string) => new Date(`${s.slice(0, 10)}T00:00:00.000Z`);
const todayUtc = () => dateOnly(new Date().toISOString());
const vendorKey = (v: string) => v.trim().replace(/\s+/g, " ").toLowerCase();
const money = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const DETAIL_INCLUDE = {
  lines: {
    orderBy: { createdAt: "asc" },
    include: {
      timesheet: {
        select: {
          id: true, employeeId: true, consultantId: true, regularHours: true, overtimeHours: true,
          employee: { select: { employeeCode: true } },
          consultant: { select: { consultantCode: true } },
        },
      },
      revenueRecord: { select: { id: true, revenueCode: true } },
    },
  },
  payments: { orderBy: [{ paymentDate: "desc" }, { createdAt: "desc" }] },
} satisfies Prisma.VendorInvoiceInclude;

type InvoiceRow = Prisma.VendorInvoiceGetPayload<object>;
type Tx = Prisma.TransactionClient;

const BILLABLE_INCLUDE = {
  employee: { select: { name: true, department: true } },
  consultant: { select: { name: true } },
  invoiceLine: { select: { id: true } },
} satisfies Prisma.PeriodTimesheetInclude;
type BillableSheet = Prisma.PeriodTimesheetGetPayload<{ include: typeof BILLABLE_INCLUDE }>;

const hoursOf = (t: BillableSheet) =>
  billableHours({
    regularHours: Number(t.regularHours), overtimeHours: Number(t.overtimeHours),
    ptoHours: 0, holidayHours: 0, billRate: 0, payRate: 0,
  });
const nameOf = (t: BillableSheet) => t.employee?.name ?? t.consultant!.name;
/** Why a timesheet can't go on an invoice, or null when it can. */
const whySkipped = (t: BillableSheet) =>
  t.invoiceLine ? "already invoiced"
  : t.status !== "APPROVED" ? t.status.toLowerCase()
  : hoursOf(t) <= 0 ? "no billable hours"
  : null;

export interface DraftResult {
  id: string; invoiceNumber: string; vendorName: string;
  /** Invoice subtotal after the lines were added. */
  totalAmount: number;
  /** Lines added by this call. */
  added: number;
  /** True when a new draft was started rather than an existing one extended. */
  isNew: boolean;
}
type InvoiceDetail = Prisma.VendorInvoiceGetPayload<{ include: typeof DETAIL_INCLUDE }>;

@Injectable()
export class VendorInvoicesService {
  constructor(private prisma: PrismaService, private auditService: AuditService) {}

  // ---------------------------------------------------------------- reads

  async list(companyId: string, q: ListVendorInvoicesQuery) {
    await refreshOverdue(this.prisma.client, companyId);
    const where: Prisma.VendorInvoiceWhereInput = { companyId };
    if (q.status) where.status = q.status as VendorInvoiceStatus;
    if (q.vendor) where.vendorName = { equals: q.vendor.trim(), mode: "insensitive" };
    if (q.month) {
      if (!parseMonth(q.month)) throw new BadRequestException("Month must look like 2026-10.");
      const { start, end } = monthPeriods(q.month);
      where.issueDate = { gte: start, lte: end };
    }
    if (q.period) {
      if (!parseMonth(q.period)) throw new BadRequestException("Month must look like 2026-10.");
      const { start, end } = monthPeriods(q.period);
      // Legacy half-month invoices start inside the month too.
      where.periodStart = { gte: start, lte: end };
    }
    if (q.search?.trim()) {
      const s = q.search.trim();
      where.OR = [
        { invoiceNumber: { contains: s, mode: "insensitive" } },
        { vendorName: { contains: s, mode: "insensitive" } },
        { lines: { some: { personName: { contains: s, mode: "insensitive" } } } },
      ];
    }
    const rows = await this.prisma.client.vendorInvoice.findMany({
      where,
      include: { _count: { select: { lines: true } } },
      orderBy: [{ issueDate: "desc" }, { invoiceNumber: "desc" }],
      take: 1000,
    });
    return rows.map((r) => ({ ...this.presentRow(r), lineCount: r._count.lines }));
  }

  /**
   * All vendors, one row each — "who owes us money". Billed, received and
   * outstanding count sent invoices only; drafts are listed separately
   * because nothing is owed on an invoice that hasn't gone out.
   */
  /** Month-by-month figures for a year, company-wide and per person. Each
   *  invoice counts in the month its work was done. */
  async monthly(companyId: string, year?: string) {
    const y = year?.trim() || String(new Date().getUTCFullYear());
    if (!/^\d{4}$/.test(y)) throw new BadRequestException("Year must look like 2026.");
    await refreshOverdue(this.prisma.client, companyId);

    const invoices = await this.prisma.client.vendorInvoice.findMany({
      where: { companyId, periodStart: { gte: dateOnly(`${y}-01-01`), lte: dateOnly(`${y}-12-31`) } },
      include: {
        _count: { select: { payments: true } },
        lines: {
          orderBy: { createdAt: "asc" },
          include: {
            timesheet: {
              select: {
                employeeId: true, consultantId: true,
                employee: { select: { employeeCode: true } },
                consultant: { select: { consultantCode: true } },
              },
            },
          },
        },
      },
    });

    return monthlyInvoiceReport(y, invoices.map((inv) => ({
      id: inv.id,
      periodStart: inv.periodStart,
      status: inv.status,
      sentAt: inv.sentAt,
      taxAmount: Number(inv.taxAmount),
      discount: Number(inv.discount),
      totalAmount: Number(inv.totalAmount),
      amountReceived: Number(inv.amountReceived),
      outstandingAmount: Number(inv.outstandingAmount),
      paymentCount: inv._count.payments,
      lines: inv.lines.map((l) => ({
        lineAmount: Number(l.lineAmount),
        person: {
          type: l.timesheet.employeeId ? ("W2" as const) : ("C2C" as const),
          id: (l.timesheet.employeeId ?? l.timesheet.consultantId)!,
          // The name as billed; the code identifies the person.
          name: l.personName,
          code: l.timesheet.employee?.employeeCode ?? l.timesheet.consultant?.consultantCode ?? "",
        },
      })),
    })));
  }

  async summary(companyId: string) {
    await refreshOverdue(this.prisma.client, companyId);
    const invoices = await this.prisma.client.vendorInvoice.findMany({
      where: { companyId },
      orderBy: { issueDate: "desc" },
    });

    // Every invoice counts toward a vendor; money billed, received and owed
    // only once an invoice is sent. Drafts show as their own amount.
    type VendorRow = {
      vendorName: string; invoices: number; invoicesSent: number; drafts: number; draftAmount: number;
      billed: number; received: number; outstanding: number;
      overdue: number; overdueAmount: number; lastIssued: string | null;
    };
    const vendors = new Map<string, VendorRow>();
    for (const inv of invoices) {
      const key = vendorKey(inv.vendorName);
      if (!vendors.has(key)) {
        // Newest invoice first, so the display name is the most recent spelling.
        vendors.set(key, {
          vendorName: inv.vendorName, invoices: 0, invoicesSent: 0, drafts: 0, draftAmount: 0, billed: 0, received: 0,
          outstanding: 0, overdue: 0, overdueAmount: 0, lastIssued: iso(inv.issueDate),
        });
      }
      const v = vendors.get(key)!;
      v.invoices++;
      if (inv.status === "DRAFT") { v.drafts++; v.draftAmount += Number(inv.totalAmount); continue; }
      v.invoicesSent++;
      v.billed += Number(inv.totalAmount);
      v.received += Number(inv.amountReceived);
      v.outstanding += Number(inv.outstandingAmount);
      if (inv.status === "OVERDUE") { v.overdue++; v.overdueAmount += Number(inv.outstandingAmount); }
    }

    const rows = [...vendors.values()]
      .map((v) => ({
        ...v, billed: round2(v.billed), received: round2(v.received), outstanding: round2(v.outstanding),
        overdueAmount: round2(v.overdueAmount), draftAmount: round2(v.draftAmount),
      }))
      .sort((a, b) => b.outstanding - a.outstanding || a.vendorName.localeCompare(b.vendorName));

    const sum = (k: "billed" | "received" | "outstanding" | "overdueAmount") => round2(rows.reduce((s, r) => s + r[k], 0));
    return {
      totals: {
        billed: sum("billed"), received: sum("received"), outstanding: sum("outstanding"),
        overdueAmount: sum("overdueAmount"),
        overdueCount: rows.reduce((s, r) => s + r.overdue, 0),
        invoices: invoices.length,
        invoicesSent: rows.reduce((s, r) => s + r.invoicesSent, 0),
        drafts: rows.reduce((s, r) => s + r.drafts, 0),
        draftAmount: round2(invoices.filter((i) => i.status === "DRAFT").reduce((s, i) => s + Number(i.totalAmount), 0)),
      },
      vendors: rows,
    };
  }

  /** One vendor: invoice history, plus a breakdown by the people billed to it. */
  async vendor(companyId: string, name: string) {
    await refreshOverdue(this.prisma.client, companyId);
    const invoices = await this.prisma.client.vendorInvoice.findMany({
      where: { companyId, vendorName: { equals: name.trim(), mode: "insensitive" } },
      include: {
        lines: {
          include: {
            timesheet: { select: { employeeId: true, consultantId: true } },
            revenueRecord: { select: { revenueAmount: true, taxAmount: true, discount: true, amountReceived: true } },
          },
        },
      },
      orderBy: [{ issueDate: "desc" }, { invoiceNumber: "desc" }],
    });
    if (invoices.length === 0) throw new NotFoundException("No invoices for this vendor.");

    type PersonRow = {
      type: "W2" | "C2C"; id: string; name: string;
      invoiceIds: Set<string>; hours: number; billed: number; received: number;
    };
    const people = new Map<string, PersonRow>();
    for (const inv of invoices) {
      if (inv.status === "DRAFT") continue;
      for (const line of inv.lines) {
        const type = line.timesheet.employeeId ? "W2" : "C2C";
        const id = (line.timesheet.employeeId ?? line.timesheet.consultantId)!;
        const key = `${type}:${id}`;
        if (!people.has(key)) people.set(key, { type, id, name: line.personName, invoiceIds: new Set(), hours: 0, billed: 0, received: 0 });
        const p = people.get(key)!;
        p.invoiceIds.add(inv.id);
        p.hours += Number(line.hours);
        // The line's share of the invoice total (tax added, discount taken
        // off), so a vendor's people add up to its invoices.
        const r = line.revenueRecord;
        p.billed += r ? Number(r.revenueAmount) + Number(r.taxAmount) - Number(r.discount) : Number(line.lineAmount);
        p.received += Number(line.revenueRecord?.amountReceived ?? 0);
      }
    }

    const sent = invoices.filter((i) => i.status !== "DRAFT");
    const total = (k: "totalAmount" | "amountReceived" | "outstandingAmount") => round2(sent.reduce((s, i) => s + Number(i[k]), 0));
    return {
      vendorName: invoices[0].vendorName,
      totals: {
        invoicesSent: sent.length,
        drafts: invoices.length - sent.length,
        billed: total("totalAmount"),
        received: total("amountReceived"),
        outstanding: total("outstandingAmount"),
        overdueAmount: round2(sent.filter((i) => i.status === "OVERDUE").reduce((s, i) => s + Number(i.outstandingAmount), 0)),
      },
      invoices: invoices.map((i) => ({ ...this.presentRow(i), lineCount: i.lines.length })),
      people: [...people.values()]
        .map(({ invoiceIds, ...p }) => ({
          ...p, invoices: invoiceIds.size, hours: round2(p.hours), billed: round2(p.billed), received: round2(p.received),
        }))
        .sort((a, b) => b.billed - a.billed),
    };
  }

  async get(companyId: string, id: string) {
    await refreshOverdue(this.prisma.client, companyId);
    const [invoice, company] = await Promise.all([
      this.prisma.client.vendorInvoice.findFirst({ where: { id, companyId }, include: DETAIL_INCLUDE }),
      this.prisma.client.company.findUnique({
        where: { id: companyId },
        select: { name: true, address: true, email: true, phone: true, website: true },
      }),
    ]);
    if (!invoice) throw new NotFoundException("Invoice not found.");
    return { ...this.presentDetail(invoice), company };
  }

  // ---------------------------------------------------------------- writes

  /**
   * Raises invoices from approved, unbilled timesheets. Each one goes on its
   * vendor's draft invoice for that month, or a new draft when there isn't
   * one, so there's still one invoice per vendor per month. Ineligible
   * timesheets in the selection are skipped and reported, like bulk approval.
   * It all happens in one transaction, so a failure leaves nothing half-made.
   */
  async create(companyId: string, actorId: string, dto: CreateVendorInvoicesDto) {
    const ids = [...new Set(dto.timesheetIds)];
    const timesheets = await this.prisma.client.periodTimesheet.findMany({
      where: { id: { in: ids }, companyId }, include: BILLABLE_INCLUDE, orderBy: { createdAt: "asc" },
    });
    if (timesheets.length !== ids.length) throw new NotFoundException("One or more timesheets could not be found.");

    const skippedNames = timesheets.filter((t) => whySkipped(t) !== null).map((t) => `${nameOf(t)} (${whySkipped(t)})`);
    if (skippedNames.length === timesheets.length) {
      throw new BadRequestException(`Nothing to invoice — only approved timesheets that haven't been invoiced can be. Skipped: ${skippedNames.join(", ")}.`);
    }

    const drafted = await this.withNumberingRetryMessage(() =>
      this.prisma.client.$transaction((tx) => this.draftInvoicesFor(tx, companyId, ids, { ...dto, createdById: actorId })),
    );
    await this.logDrafts(companyId, actorId, drafted, skippedNames.length ? ` (${skippedNames.length} timesheet(s) skipped)` : "");
    return {
      created: drafted.map((d) => ({ id: d.id, invoiceNumber: d.invoiceNumber, vendorName: d.vendorName, totalAmount: d.totalAmount, lines: d.added })),
      skipped: skippedNames.length,
      skippedNames,
    };
  }

  /**
   * Puts approved, unbilled timesheets with billable hours on their vendor's
   * draft invoice for the month the work was done, starting a draft where
   * there isn't one. Anything else among `timesheetIds` is left alone. Runs
   * inside the caller's transaction — timesheet approval calls this so that
   * approving and drafting land together.
   */
  async draftInvoicesFor(
    tx: Tx, companyId: string, timesheetIds: string[],
    opts: { issueDate?: string; termsDays?: number; notes?: string; createdById?: string } = {},
  ): Promise<DraftResult[]> {
    const sheets = await tx.periodTimesheet.findMany({
      where: { id: { in: [...new Set(timesheetIds)] }, companyId }, include: BILLABLE_INCLUDE, orderBy: { createdAt: "asc" },
    });
    const eligible = sheets.filter((t) => whySkipped(t) === null);
    if (!eligible.length) return [];

    // One group per vendor per month (legacy half-month rows join their month).
    const groups = new Map<string, BillableSheet[]>();
    for (const t of eligible) {
      const key = `${vendorKey(t.vendorName)}|${monthOf(t.periodStart)}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(t);
    }

    const issueDate = opts.issueDate ? dateOnly(opts.issueDate) : todayUtc();
    const terms = await this.termsByVendor(tx, companyId);
    const numbers = (await tx.vendorInvoice.findMany({
      where: { companyId, invoiceNumber: { startsWith: "VI-" } }, select: { invoiceNumber: true },
    })).map((e) => e.invoiceNumber);
    const out: DraftResult[] = [];

    for (const group of groups.values()) {
      const first = group[0];
      const { start, end } = monthPeriods(monthOf(first.periodStart));
      const drafts = await tx.vendorInvoice.findMany({
        where: { companyId, status: "DRAFT", periodStart: { gte: start, lte: end } },
        orderBy: { createdAt: "asc" },
      });
      let invoice = drafts.find((d) => vendorKey(d.vendorName) === vendorKey(first.vendorName));
      const isNew = !invoice;

      if (!invoice) {
        const period = periodFor(first.periodStart);
        const invoiceNumber = nextInvoiceNumber(numbers);
        numbers.push(invoiceNumber);
        const termsDays = opts.termsDays ?? terms.get(vendorKey(first.vendorName)) ?? DEFAULT_TERMS_DAYS;
        invoice = await tx.vendorInvoice.create({
          data: {
            companyId, invoiceNumber, vendorName: first.vendorName,
            periodStart: period.periodStart, periodEnd: period.periodEnd,
            issueDate, dueDate: addDays(issueDate, termsDays),
            subtotal: 0, taxAmount: 0, discount: 0,
            ...invoiceTotals({ subtotal: 0, taxAmount: 0, discount: 0, amountReceived: 0 }),
            status: "DRAFT",
            notes: opts.notes?.trim() || null,
            createdById: opts.createdById ?? null,
          },
        });
      }

      // Revenue codes run RV-<invoice>-1, -2, … ; continue after the last one.
      const usedCodes = new Set((await tx.revenueRecord.findMany({
        where: { vendorInvoiceLine: { invoiceId: invoice.id } }, select: { revenueCode: true },
      })).map((r) => r.revenueCode));
      let n = usedCodes.size;
      const nextCode = () => { let code; do { code = `RV-${invoice!.invoiceNumber}-${++n}`; } while (usedCodes.has(code)); return code; };

      const lines = group
        .map((t) => { const hours = hoursOf(t); const rate = Number(t.billRate); return { t, hours, rate, amount: lineAmount(hours, rate) }; })
        .sort((a, b) => nameOf(a.t).localeCompare(nameOf(b.t)));
      for (const l of lines) {
        const line = await tx.vendorInvoiceLine.create({
          data: {
            invoiceId: invoice.id, timesheetId: l.t.id,
            personName: nameOf(l.t), periodWorked: labelFor(l.t.periodStart, l.t.periodEnd),
            hours: l.hours, rate: l.rate, lineAmount: l.amount,
          },
        });
        await tx.revenueRecord.create({
          data: {
            companyId,
            revenueCode: nextCode(),
            employeeId: l.t.employeeId,
            consultantId: l.t.consultantId,
            vendorInvoiceLineId: line.id,
            department: l.t.employee?.department ?? "C2C",
            client: invoice.vendorName,
            invoiceNumber: invoice.invoiceNumber,
            invoiceDate: invoice.issueDate,
            dueDate: invoice.dueDate,
            hoursWorked: l.hours,
            billingRate: l.rate,
            paymentStatus: "PENDING",
            paymentMethod: "BANK_TRANSFER",
            revenueAmount: l.amount,
            netRevenue: l.amount,
            outstandingAmount: l.amount,
            description: `${nameOf(l.t)} · ${labelFor(l.t.periodStart, l.t.periodEnd)}`,
          },
        });
      }

      const subtotal = await this.resetSubtotal(tx, invoice.id);
      out.push({ id: invoice.id, invoiceNumber: invoice.invoiceNumber, vendorName: invoice.vendorName, totalAmount: subtotal, added: lines.length, isNew });
    }
    return out;
  }

  /** Takes a timesheet off the draft invoice it's on (its revenue record goes
   *  with the line), deleting the draft if that was its last line. Runs inside
   *  the caller's transaction. Sent invoices can't be changed this way. */
  async removeFromDraft(tx: Tx, timesheetId: string) {
    const line = await tx.vendorInvoiceLine.findUnique({ where: { timesheetId }, include: { invoice: true } });
    if (!line) return null;
    if (line.invoice.status !== "DRAFT") {
      throw new BadRequestException(`This timesheet is billed on invoice ${line.invoice.invoiceNumber}, which has been sent, so it can't be changed.`);
    }
    await tx.vendorInvoiceLine.delete({ where: { id: line.id } });
    const remaining = await tx.vendorInvoiceLine.count({ where: { invoiceId: line.invoiceId } });
    if (remaining === 0) {
      await tx.vendorInvoice.delete({ where: { id: line.invoiceId } });
    } else {
      await this.resetSubtotal(tx, line.invoiceId);
    }
    return { invoiceNumber: line.invoice.invoiceNumber, deleted: remaining === 0 };
  }

  logDrafts(companyId: string, actorId: string, drafts: DraftResult[], suffix = "") {
    if (!drafts.length) return;
    return this.log(
      companyId, actorId, "Created",
      drafts.map((d) => `${d.invoiceNumber} · ${d.vendorName} · ${d.isNew ? "new draft" : "added to draft"} · ${d.added} line(s) · ${money(d.totalAmount)}`).join("; ") + suffix,
    );
  }

  /** Turns a unique-constraint clash (two people invoicing at once) into a
   *  message the user can act on. */
  async withNumberingRetryMessage<T>(write: () => Promise<T>): Promise<T> {
    try {
      return await write();
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
        throw new ConflictException("Some of these timesheets were invoiced, or another invoice was numbered, at the same moment. Refresh and try again.");
      }
      throw e;
    }
  }

  async update(companyId: string, actorId: string, id: string, dto: UpdateVendorInvoiceDto) {
    const existing = await this.assertExists(companyId, id);
    const draft = existing.status === "DRAFT";
    const draftOnly = (["issueDate", "taxAmount", "discount"] as const).filter((k) => dto[k] !== undefined);
    if (!draft && draftOnly.length) {
      throw new BadRequestException("Issue date, tax and discount can only be changed while the invoice is a draft.");
    }

    const issueDate = dto.issueDate ? dateOnly(dto.issueDate) : existing.issueDate;
    const dueDate = dto.dueDate ? dateOnly(dto.dueDate) : existing.dueDate;
    if (dueDate < issueDate) throw new BadRequestException("The due date can't be before the issue date.");
    const taxAmount = dto.taxAmount ?? Number(existing.taxAmount);
    const discount = dto.discount ?? Number(existing.discount);
    if (discount > Number(existing.subtotal) + taxAmount) {
      throw new BadRequestException("The discount can't be more than the invoice total.");
    }

    await this.prisma.client.$transaction(async (tx) => {
      await tx.vendorInvoice.update({
        where: { id },
        data: {
          issueDate, dueDate, taxAmount, discount,
          ...(dto.notes !== undefined ? { notes: dto.notes?.trim() || null } : {}),
          ...(dto.promiseDate !== undefined ? { promiseDate: dto.promiseDate ? dateOnly(dto.promiseDate) : null } : {}),
        },
      });
      await recomputeInvoice(tx, id);
    });
    await this.log(companyId, actorId, "Updated", existing.invoiceNumber);
    return this.get(companyId, id);
  }

  async send(companyId: string, actorId: string, id: string) {
    const existing = await this.assertExists(companyId, id);
    if (existing.status !== "DRAFT") throw new BadRequestException("This invoice has already been sent.");
    await this.prisma.client.$transaction(async (tx) => {
      await tx.vendorInvoice.update({ where: { id }, data: { sentAt: new Date() } });
      await recomputeInvoice(tx, id);
    });
    await this.log(companyId, actorId, "Sent", `${existing.invoiceNumber} · ${existing.vendorName} · ${money(Number(existing.totalAmount))}`);
    return this.get(companyId, id);
  }

  /** Partial payments are allowed; paying more than is outstanding isn't. */
  async recordPayment(companyId: string, actorId: string, id: string, dto: RecordPaymentDto) {
    const existing = await this.assertExists(companyId, id);
    if (existing.status === "DRAFT") throw new BadRequestException("Mark the invoice as sent before recording a payment.");
    const outstanding = Number(existing.outstandingAmount);
    const amount = round2(dto.amount);
    if (amount > outstanding) {
      throw new BadRequestException(outstanding <= 0
        ? "This invoice is already paid in full."
        : `That's more than the ${money(outstanding)} outstanding.`);
    }

    await this.prisma.client.$transaction(async (tx) => {
      await tx.vendorInvoicePayment.create({
        data: {
          invoiceId: id, amount, paymentDate: dateOnly(dto.paymentDate),
          reference: dto.reference?.trim() || null, method: dto.method ?? "BANK_TRANSFER",
          notes: dto.notes?.trim() || null, createdById: actorId,
        },
      });
      await recomputeInvoice(tx, id);
    });
    await this.log(
      companyId, actorId, "Payment recorded",
      `${existing.invoiceNumber} · ${money(amount)}${dto.reference?.trim() ? ` · ref ${dto.reference.trim()}` : ""}`,
    );
    return this.get(companyId, id);
  }

  async removePayment(companyId: string, actorId: string, id: string, paymentId: string) {
    const existing = await this.assertExists(companyId, id);
    const payment = await this.prisma.client.vendorInvoicePayment.findFirst({ where: { id: paymentId, invoiceId: id } });
    if (!payment) throw new NotFoundException("Payment not found.");
    await this.prisma.client.$transaction(async (tx) => {
      await tx.vendorInvoicePayment.delete({ where: { id: paymentId } });
      await recomputeInvoice(tx, id);
    });
    await this.log(companyId, actorId, "Payment deleted", `${existing.invoiceNumber} · ${money(Number(payment.amount))}`);
    return this.get(companyId, id);
  }

  /** Logs a reminder on each sent invoice that still has money owing and
   *  returns what the reminder email needs, with the vendor's email where the
   *  Bench Sales or C2C vendor directory has one. Others are skipped. */
  async remind(companyId: string, actorId: string, ids: string[]) {
    const invoices = await this.prisma.client.vendorInvoice.findMany({ where: { companyId, id: { in: [...new Set(ids)] } } });
    const due = invoices.filter((i) => i.status !== "DRAFT" && Number(i.outstandingAmount) > 0);
    if (!due.length) throw new BadRequestException("Nothing to remind — only sent invoices with a balance due can be.");

    const now = new Date();
    await this.prisma.client.$transaction(due.map((i) => this.prisma.client.vendorInvoice.update({
      where: { id: i.id }, data: { reminderCount: { increment: 1 }, lastReminderAt: now },
    })));

    const [vendors, c2cVendors] = await Promise.all([
      this.prisma.client.vendor.findMany({ where: { companyId, email: { not: null } }, select: { name: true, email: true } }),
      this.prisma.client.c2CVendor.findMany({ where: { companyId, email: { not: null } }, select: { name: true, email: true } }),
    ]);
    const emails = new Map([...c2cVendors, ...vendors].map((v) => [vendorKey(v.name), v.email!]));

    await this.log(companyId, actorId, "Reminder sent", due.map((i) => `${i.invoiceNumber} · ${i.vendorName}`).join("; "));
    return {
      reminded: due.map((i) => ({
        id: i.id, invoiceNumber: i.invoiceNumber, vendorName: i.vendorName,
        outstandingAmount: Number(i.outstandingAmount), dueDate: iso(i.dueDate),
        email: emails.get(vendorKey(i.vendorName)) ?? null,
      })),
      skipped: invoices.length - due.length,
    };
  }

  /** Records a payment for the whole balance of each sent invoice that still
   *  has money owing; drafts and paid invoices are skipped. One transaction. */
  async markPaid(companyId: string, actorId: string, dto: MarkPaidDto) {
    const invoices = await this.prisma.client.vendorInvoice.findMany({ where: { companyId, id: { in: [...new Set(dto.ids)] } } });
    const owing = invoices.filter((i) => i.status !== "DRAFT" && Number(i.outstandingAmount) > 0);
    if (!owing.length) throw new BadRequestException("Nothing to mark as paid — only sent invoices with a balance due can be.");

    await this.prisma.client.$transaction(async (tx) => {
      for (const i of owing) {
        await tx.vendorInvoicePayment.create({
          data: {
            invoiceId: i.id, amount: Number(i.outstandingAmount), paymentDate: dateOnly(dto.paymentDate),
            reference: dto.reference?.trim() || null, method: dto.method ?? "BANK_TRANSFER", createdById: actorId,
          },
        });
        await recomputeInvoice(tx, i.id);
      }
    });
    await this.log(
      companyId, actorId, "Payment recorded",
      owing.map((i) => `${i.invoiceNumber} · ${money(Number(i.outstandingAmount))} (paid in full)`).join("; "),
    );
    return { paid: owing.length, skipped: invoices.length - owing.length };
  }

  /** Drafts only. Its lines and revenue records go with it (cascade), and
   *  its timesheets become billable again. */
  async remove(companyId: string, actorId: string, id: string) {
    const existing = await this.assertExists(companyId, id);
    if (existing.status !== "DRAFT") {
      throw new BadRequestException("Only draft invoices can be deleted — this one has been sent.");
    }
    await this.prisma.client.vendorInvoice.delete({ where: { id } });
    await this.log(companyId, actorId, "Deleted", `${existing.invoiceNumber} · ${existing.vendorName}`);
    return { deleted: true };
  }

  // ---------------------------------------------------------------- helpers

  /** Payment terms in days, by vendor name, from the Bench Sales vendor
   *  directory ("Net 45" → 45), where a vendor of the same name exists. */
  private async termsByVendor(tx: Tx, companyId: string) {
    const vendors = await tx.vendor.findMany({
      where: { companyId, paymentTerms: { not: null } }, select: { name: true, paymentTerms: true },
    });
    const out = new Map<string, number>();
    for (const v of vendors) {
      const days = /(\d{1,3})/.exec(v.paymentTerms ?? "");
      if (days) out.set(vendorKey(v.name), Number(days[1]));
    }
    return out;
  }

  /** Sets the subtotal to the sum of the lines, then refreshes the totals
   *  and revenue records. Returns the new subtotal. */
  private async resetSubtotal(tx: Tx, invoiceId: string) {
    const lines = await tx.vendorInvoiceLine.findMany({ where: { invoiceId }, select: { lineAmount: true } });
    const subtotal = round2(lines.reduce((s, l) => s + Number(l.lineAmount), 0));
    await tx.vendorInvoice.update({ where: { id: invoiceId }, data: { subtotal } });
    await recomputeInvoice(tx, invoiceId);
    return subtotal;
  }

  private presentRow(i: InvoiceRow) {
    return {
      id: i.id,
      invoiceNumber: i.invoiceNumber,
      vendorName: i.vendorName,
      periodStart: iso(i.periodStart),
      periodEnd: iso(i.periodEnd),
      periodLabel: labelFor(i.periodStart, i.periodEnd),
      issueDate: iso(i.issueDate),
      dueDate: iso(i.dueDate),
      subtotal: Number(i.subtotal),
      taxAmount: Number(i.taxAmount),
      discount: Number(i.discount),
      totalAmount: Number(i.totalAmount),
      amountReceived: Number(i.amountReceived),
      outstandingAmount: Number(i.outstandingAmount),
      status: i.status,
      sentAt: i.sentAt,
      paidAt: iso(i.paidAt),
      notes: i.notes,
      reminderCount: i.reminderCount,
      lastReminderAt: i.lastReminderAt,
      promiseDate: iso(i.promiseDate),
      createdAt: i.createdAt,
    };
  }

  private presentDetail(i: InvoiceDetail) {
    return {
      ...this.presentRow(i),
      lines: i.lines.map((l) => ({
        id: l.id,
        timesheetId: l.timesheetId,
        person: {
          type: l.timesheet.employeeId ? ("W2" as const) : ("C2C" as const),
          id: (l.timesheet.employeeId ?? l.timesheet.consultantId)!,
          code: l.timesheet.employee?.employeeCode ?? l.timesheet.consultant?.consultantCode ?? "",
          name: l.personName,
        },
        periodWorked: l.periodWorked,
        regularHours: Number(l.timesheet.regularHours),
        overtimeHours: Number(l.timesheet.overtimeHours),
        hours: Number(l.hours),
        rate: Number(l.rate),
        lineAmount: Number(l.lineAmount),
        revenueCode: l.revenueRecord?.revenueCode ?? null,
      })),
      payments: i.payments.map((p) => ({
        id: p.id, amount: Number(p.amount), paymentDate: iso(p.paymentDate),
        reference: p.reference, method: p.method, notes: p.notes, createdAt: p.createdAt,
      })),
    };
  }

  private async assertExists(companyId: string, id: string) {
    const invoice = await this.prisma.client.vendorInvoice.findFirst({ where: { id, companyId } });
    if (!invoice) throw new NotFoundException("Invoice not found.");
    return invoice;
  }

  private log(companyId: string, userId: string, action: string, details: string) {
    return this.auditService.log({ companyId, userId, action, module: "Invoices", details });
  }
}
