import { BadRequestException, ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../audit/audit.service";
import { C2CPaymentsService } from "./c2c-payments.service";
import { GenerateC2CInvoiceDto, UpdateC2CInvoiceDto } from "./dto/invoice.dto";
import { resolveMonthPeriod } from "../employees/timesheet-period.util";
import { Prisma } from "@prisma/client";

const CONSULTANT_SELECT = { id: true, name: true, initials: true, consultantCode: true, billingRate: true, employerName: true };
const CLIENT_SELECT = { id: true, name: true, vendorCode: true, contactName: true, email: true };
const LINE_ITEM_INCLUDE = { consultant: { select: CONSULTANT_SELECT } };
const INVOICE_INCLUDE = { client: { select: CLIENT_SELECT }, lineItems: { include: LINE_ITEM_INCLUDE } };

/** Mirrors apps/api/src/employees/invoices.service.ts, billing a Client for
 *  a C2C consultant's approved hours instead of billing a Vendor for an
 *  Employee's. */
@Injectable()
export class C2CInvoicesService {
  constructor(private prisma: PrismaService, private auditService: AuditService, private paymentsService: C2CPaymentsService) {}

  async list(companyId: string, q: { clientId?: string; status?: string; periodStart?: string; page?: number; pageSize?: number }) {
    const { page = 1, pageSize = 20 } = q;
    const where: Prisma.C2CInvoiceWhereInput = {
      companyId,
      ...(q.clientId ? { clientId: q.clientId } : {}),
      ...(q.status ? { status: q.status as any } : {}),
      ...(q.periodStart ? { periodStart: resolveMonthPeriod(q.periodStart).periodStart } : {}),
    };
    const [total, items] = await Promise.all([
      this.prisma.client.c2CInvoice.count({ where }),
      this.prisma.client.c2CInvoice.findMany({
        where, orderBy: { invoiceDate: "desc" },
        skip: (page - 1) * pageSize, take: pageSize,
        include: INVOICE_INCLUDE,
      }),
    ]);
    return { items, total, page, pageSize };
  }

  async findOne(companyId: string, id: string) {
    const invoice = await this.prisma.client.c2CInvoice.findFirst({ where: { id, companyId }, include: INVOICE_INCLUDE });
    if (!invoice) throw new NotFoundException("Invoice not found.");
    return invoice;
  }

  /** Pulls every APPROVED C2CTimesheet for this client+month, bills at each
   *  consultant's billingRate, and flips them to INVOICED — identical shape
   *  to InvoicesService.generate, just against C2C's own tables. */
  async generate(companyId: string, actorId: string, dto: GenerateC2CInvoiceDto) {
    const client = await this.assertClient(companyId, dto.clientId);
    const { periodStart, periodEnd, label } = resolveMonthPeriod(dto.periodStart);

    const approved = await this.prisma.client.c2CTimesheet.findMany({
      where: { companyId, clientId: dto.clientId, periodStart, periodEnd, status: "APPROVED" },
      include: { consultant: { select: CONSULTANT_SELECT } },
    });
    if (approved.length === 0) {
      throw new BadRequestException(`No approved timesheets found for ${client.name} in ${label}.`);
    }

    const existing = await this.prisma.client.c2CInvoice.findUnique({
      where: { clientId_periodStart_periodEnd: { clientId: dto.clientId, periodStart, periodEnd } },
    });
    if (existing && existing.status !== "DRAFT") {
      throw new ConflictException(`The ${label} invoice for ${client.name} has already been ${existing.status.toLowerCase()} — it can't be extended.`);
    }

    const lineItemsData = approved.map((ts) => {
      const rate = Number(ts.consultant.billingRate ?? 0);
      const hoursWorked = Number(ts.totalHours);
      return { consultantId: ts.consultantId, timesheetId: ts.id, hoursWorked, rate, subtotal: hoursWorked * rate };
    });
    const addedAmount = lineItemsData.reduce((s, li) => s + li.subtotal, 0);

    const invoice = await this.prisma.client.$transaction(async (tx) => {
      const inv = existing
        ? await tx.c2CInvoice.update({ where: { id: existing.id }, data: { totalAmount: { increment: addedAmount } } })
        : await tx.c2CInvoice.create({
            data: {
              companyId, clientId: dto.clientId, periodStart, periodEnd,
              invoiceNumber: await this.nextInvoiceNumber(companyId),
              invoiceDate: new Date(), totalAmount: addedAmount, status: "DRAFT",
            },
          });

      await tx.c2CInvoiceLineItem.createMany({ data: lineItemsData.map((li) => ({ ...li, invoiceId: inv.id })) });
      await tx.c2CTimesheet.updateMany({ where: { id: { in: approved.map((ts) => ts.id) } }, data: { status: "INVOICED" } });

      return tx.c2CInvoice.findUniqueOrThrow({ where: { id: inv.id }, include: INVOICE_INCLUDE });
    });

    await this.log(companyId, actorId, existing ? "Extended" : "Generated",
      `${existing ? "extended" : "generated"} ${existing ? "" : "draft "}invoice ${invoice.invoiceNumber} for ${client.name} (${label}, ${approved.length} timesheet(s))`);

    // Auto-generate the matching vendor payment(s) now that these timesheets
    // are INVOICED — a client invoice can cover consultants employed by
    // several different employers, so this fans out to one payment per
    // distinct employer name. An employer whose payment for this month was
    // already sent/paid can't be extended (same rule as the manual flow);
    // that surfaces as a warning rather than failing the invoice, which has
    // already been committed.
    const employerNames = [...new Set(approved.map((ts) => ts.consultant.employerName))];
    const autoGeneratedPayments = [];
    const paymentWarnings: string[] = [];
    for (const employerName of employerNames) {
      try {
        autoGeneratedPayments.push(await this.paymentsService.generate(companyId, actorId, { employerName, periodStart: dto.periodStart }));
      } catch (e) {
        paymentWarnings.push(e instanceof Error ? e.message : `Could not auto-generate a payment for ${employerName}.`);
      }
    }

    return { ...invoice, autoGeneratedPayments, paymentWarnings };
  }

  async update(companyId: string, actorId: string, id: string, dto: UpdateC2CInvoiceDto) {
    const existing = await this.assertExists(companyId, id);

    if (dto.lineItems?.length) {
      await this.prisma.client.$transaction(
        dto.lineItems.map((li) =>
          this.prisma.client.c2CInvoiceLineItem.update({
            where: { id: li.id },
            data: { hoursWorked: li.hoursWorked, rate: li.rate, subtotal: li.hoursWorked * li.rate },
          }),
        ),
      );
    }

    const lineItems = await this.prisma.client.c2CInvoiceLineItem.findMany({ where: { invoiceId: id } });
    const totalAmount = lineItems.reduce((s, li) => s + Number(li.subtotal), 0);

    const statusDates: Prisma.C2CInvoiceUpdateInput = {};
    if (dto.status === "SENT" && existing.status !== "SENT") statusDates.sentDate = new Date();
    if (dto.status === "PAID" && existing.status !== "PAID") statusDates.paidDate = new Date();

    const invoice = await this.prisma.client.c2CInvoice.update({
      where: { id },
      data: {
        totalAmount,
        ...(dto.invoiceNumber ? { invoiceNumber: dto.invoiceNumber } : {}),
        ...(dto.invoiceDate ? { invoiceDate: new Date(dto.invoiceDate) } : {}),
        ...(dto.status ? { status: dto.status } : {}),
        ...(dto.notes !== undefined ? { notes: dto.notes } : {}),
        ...statusDates,
      },
      include: INVOICE_INCLUDE,
    });
    await this.log(companyId, actorId, "Updated", `invoice ${invoice.invoiceNumber}`);
    return invoice;
  }

  /** Only draft invoices can be deleted; reverts their timesheets back to
   *  APPROVED so the hours become billable again. */
  async delete(companyId: string, actorId: string, id: string) {
    const existing = await this.assertExists(companyId, id);
    if (existing.status !== "DRAFT") {
      throw new BadRequestException("Only draft invoices can be deleted. Sent or paid invoices are kept as history.");
    }
    await this.prisma.client.$transaction([
      this.prisma.client.c2CTimesheet.updateMany({
        where: { invoiceLineItem: { is: { invoiceId: id } } },
        data: { status: "APPROVED" },
      }),
      this.prisma.client.c2CInvoice.delete({ where: { id } }),
    ]);
    await this.log(companyId, actorId, "Deleted", `draft invoice ${existing.invoiceNumber}`);
    return { deleted: true };
  }

  async historyByConsultant(companyId: string, consultantId: string) {
    const lineItems = await this.prisma.client.c2CInvoiceLineItem.findMany({
      where: { consultantId, invoice: { companyId } },
      include: { invoice: { include: { client: { select: CLIENT_SELECT } } } },
      orderBy: { invoice: { invoiceDate: "desc" } },
    });
    return lineItems.map((li) => ({
      invoiceId: li.invoice.id, invoiceNumber: li.invoice.invoiceNumber, invoiceDate: li.invoice.invoiceDate,
      periodStart: li.invoice.periodStart, periodEnd: li.invoice.periodEnd,
      status: li.invoice.status, client: li.invoice.client,
      hoursWorked: li.hoursWorked, rate: li.rate, subtotal: li.subtotal,
    }));
  }

  async historyByClient(companyId: string, clientId: string) {
    return this.prisma.client.c2CInvoice.findMany({
      where: { companyId, clientId },
      orderBy: { invoiceDate: "desc" },
      include: INVOICE_INCLUDE,
    });
  }

  private async nextInvoiceNumber(companyId: string) {
    const count = await this.prisma.client.c2CInvoice.count({ where: { companyId } });
    return `C2C-INV-${1001 + count}`;
  }

  private async assertExists(companyId: string, id: string) {
    const record = await this.prisma.client.c2CInvoice.findFirst({ where: { id, companyId } });
    if (!record) throw new NotFoundException("Invoice not found.");
    return record;
  }

  private async assertClient(companyId: string, clientId: string) {
    const client = await this.prisma.client.c2CVendor.findFirst({ where: { id: clientId, companyId } });
    if (!client) throw new NotFoundException("Client not found.");
    return client;
  }

  private log(companyId: string, userId: string, action: string, details: string) {
    return this.auditService.log({ companyId, userId, action, module: "C2C Employees", details });
  }
}
