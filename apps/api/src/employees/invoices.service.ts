import { BadRequestException, ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../audit/audit.service";
import { GenerateInvoiceDto, UpdateInvoiceDto } from "./dto/timesheet.dto";
import { resolveMonthPeriod } from "./timesheet-period.util";
import { Prisma } from "@prisma/client";

const EMPLOYEE_SELECT = { id: true, name: true, initials: true, employeeCode: true, hourlyRate: true, vendorRate: true };
const VENDOR_SELECT = { id: true, name: true, vendorCode: true, contactName: true, email: true };
const LINE_ITEM_INCLUDE = { employee: { select: EMPLOYEE_SELECT } };
const INVOICE_INCLUDE = { vendor: { select: VENDOR_SELECT }, lineItems: { include: LINE_ITEM_INCLUDE } };

@Injectable()
export class InvoicesService {
  constructor(private prisma: PrismaService, private auditService: AuditService) {}

  async list(companyId: string, q: { vendorId?: string; status?: string; periodStart?: string; page?: number; pageSize?: number }) {
    const { page = 1, pageSize = 20 } = q;
    const where: Prisma.InvoiceWhereInput = {
      companyId,
      ...(q.vendorId ? { vendorId: q.vendorId } : {}),
      ...(q.status ? { status: q.status as any } : {}),
      ...(q.periodStart ? { periodStart: resolveMonthPeriod(q.periodStart).periodStart } : {}),
    };
    const [total, items] = await Promise.all([
      this.prisma.client.invoice.count({ where }),
      this.prisma.client.invoice.findMany({
        where, orderBy: { invoiceDate: "desc" },
        skip: (page - 1) * pageSize, take: pageSize,
        include: INVOICE_INCLUDE,
      }),
    ]);
    return { items, total, page, pageSize };
  }

  async findOne(companyId: string, id: string) {
    const invoice = await this.prisma.client.invoice.findFirst({ where: { id, companyId }, include: INVOICE_INCLUDE });
    if (!invoice) throw new NotFoundException("Invoice not found.");
    return invoice;
  }

  /** Pulls every APPROVED Timesheet for this vendor+month, and either creates
   *  a new draft invoice or — if one already exists in DRAFT for the same
   *  vendor+month — folds in any timesheets not yet linked to it (later-
   *  approved stragglers). The invoice's period is always copied from the
   *  timesheets themselves, which is what keeps invoice and timesheet
   *  periods from ever diverging. */
  async generate(companyId: string, actorId: string, dto: GenerateInvoiceDto) {
    const vendor = await this.assertVendor(companyId, dto.vendorId);
    const { periodStart, periodEnd, label } = resolveMonthPeriod(dto.periodStart);

    const approved = await this.prisma.client.timesheet.findMany({
      where: { companyId, vendorId: dto.vendorId, periodStart, periodEnd, status: "APPROVED" },
      include: { employee: { select: EMPLOYEE_SELECT } },
    });
    if (approved.length === 0) {
      throw new BadRequestException(`No approved timesheets found for ${vendor.name} in ${label}.`);
    }

    const existing = await this.prisma.client.invoice.findUnique({
      where: { vendorId_periodStart_periodEnd: { vendorId: dto.vendorId, periodStart, periodEnd } },
    });
    if (existing && existing.status !== "DRAFT") {
      throw new ConflictException(`The ${label} invoice for ${vendor.name} has already been ${existing.status.toLowerCase()} — it can't be extended.`);
    }

    const lineItemsData = approved.map((ts) => {
      const rate = Number(ts.employee.vendorRate ?? 0);
      const hoursWorked = Number(ts.totalHours);
      return { employeeId: ts.employeeId, timesheetId: ts.id, hoursWorked, rate, subtotal: hoursWorked * rate };
    });
    const addedAmount = lineItemsData.reduce((s, li) => s + li.subtotal, 0);

    const invoice = await this.prisma.client.$transaction(async (tx) => {
      const inv = existing
        ? await tx.invoice.update({ where: { id: existing.id }, data: { totalAmount: { increment: addedAmount } } })
        : await tx.invoice.create({
            data: {
              companyId, vendorId: dto.vendorId, periodStart, periodEnd,
              invoiceNumber: await this.nextInvoiceNumber(companyId),
              invoiceDate: new Date(), totalAmount: addedAmount, status: "DRAFT",
            },
          });

      await tx.invoiceLineItem.createMany({ data: lineItemsData.map((li) => ({ ...li, invoiceId: inv.id })) });
      await tx.timesheet.updateMany({ where: { id: { in: approved.map((ts) => ts.id) } }, data: { status: "INVOICED" } });

      return tx.invoice.findUniqueOrThrow({ where: { id: inv.id }, include: INVOICE_INCLUDE });
    });

    await this.log(companyId, actorId, existing ? "Extended" : "Generated",
      `${existing ? "extended" : "generated"} ${existing ? "" : "draft "}invoice ${invoice.invoiceNumber} for ${vendor.name} (${label}, ${approved.length} timesheet(s))`);
    return invoice;
  }

  async update(companyId: string, actorId: string, id: string, dto: UpdateInvoiceDto) {
    const existing = await this.assertExists(companyId, id);

    if (dto.lineItems?.length) {
      await this.prisma.client.$transaction(
        dto.lineItems.map((li) =>
          this.prisma.client.invoiceLineItem.update({
            where: { id: li.id },
            data: { hoursWorked: li.hoursWorked, rate: li.rate, subtotal: li.hoursWorked * li.rate },
          }),
        ),
      );
    }

    const lineItems = await this.prisma.client.invoiceLineItem.findMany({ where: { invoiceId: id } });
    const totalAmount = lineItems.reduce((s, li) => s + Number(li.subtotal), 0);

    const statusDates: Prisma.InvoiceUpdateInput = {};
    if (dto.status === "SENT" && existing.status !== "SENT") statusDates.sentDate = new Date();
    if (dto.status === "PAID" && existing.status !== "PAID") statusDates.paidDate = new Date();

    const invoice = await this.prisma.client.invoice.update({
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

  /** Only draft invoices can be deleted — sent/paid ones are financial
   *  history. Deleting reverts its timesheets back to Approved so the hours
   *  become billable again. */
  async delete(companyId: string, actorId: string, id: string) {
    const existing = await this.assertExists(companyId, id);
    if (existing.status !== "DRAFT") {
      throw new BadRequestException("Only draft invoices can be deleted. Sent or paid invoices are kept as history.");
    }
    await this.prisma.client.$transaction([
      this.prisma.client.timesheet.updateMany({
        where: { invoiceLineItem: { is: { invoiceId: id } } },
        data: { status: "APPROVED" },
      }),
      this.prisma.client.invoice.delete({ where: { id } }),
    ]);
    await this.log(companyId, actorId, "Deleted", `draft invoice ${existing.invoiceNumber}`);
    return { deleted: true };
  }

  async historyByEmployee(companyId: string, employeeId: string) {
    const lineItems = await this.prisma.client.invoiceLineItem.findMany({
      where: { employeeId, invoice: { companyId } },
      include: { invoice: { include: { vendor: { select: VENDOR_SELECT } } } },
      orderBy: { invoice: { invoiceDate: "desc" } },
    });
    return lineItems.map((li) => ({
      invoiceId: li.invoice.id, invoiceNumber: li.invoice.invoiceNumber, invoiceDate: li.invoice.invoiceDate,
      periodStart: li.invoice.periodStart, periodEnd: li.invoice.periodEnd,
      status: li.invoice.status, vendor: li.invoice.vendor,
      hoursWorked: li.hoursWorked, rate: li.rate, subtotal: li.subtotal,
    }));
  }

  async historyByVendor(companyId: string, vendorId: string) {
    return this.prisma.client.invoice.findMany({
      where: { companyId, vendorId },
      orderBy: { invoiceDate: "desc" },
      include: INVOICE_INCLUDE,
    });
  }

  private async nextInvoiceNumber(companyId: string) {
    const count = await this.prisma.client.invoice.count({ where: { companyId } });
    return `INV-${1001 + count}`;
  }

  private async assertExists(companyId: string, id: string) {
    const record = await this.prisma.client.invoice.findFirst({ where: { id, companyId } });
    if (!record) throw new NotFoundException("Invoice not found.");
    return record;
  }

  private async assertVendor(companyId: string, vendorId: string) {
    const vendor = await this.prisma.client.vendor.findFirst({ where: { id: vendorId, companyId } });
    if (!vendor) throw new NotFoundException("Vendor not found.");
    return vendor;
  }

  private log(companyId: string, userId: string, action: string, details: string) {
    return this.auditService.log({ companyId, userId, action, module: "Employees", details });
  }
}
