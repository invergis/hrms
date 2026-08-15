import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../audit/audit.service";
import { GenerateInvoiceDto, UpdateInvoiceDto } from "./dto/invoicing.dto";
import { Prisma, InvoiceStatus } from "@prisma/client";

const EMPLOYEE_SELECT = { id: true, name: true, initials: true, employeeCode: true, hourlyRate: true };
const VENDOR_SELECT = { id: true, name: true, vendorCode: true, contactName: true, email: true };
const LINE_ITEM_INCLUDE = { employee: { select: EMPLOYEE_SELECT } };
const INVOICE_INCLUDE = { vendor: { select: VENDOR_SELECT }, lineItems: { include: LINE_ITEM_INCLUDE } };

@Injectable()
export class InvoicesService {
  constructor(private prisma: PrismaService, private auditService: AuditService) {}

  async list(companyId: string, q: { vendorId?: string; status?: string; page?: number; pageSize?: number }) {
    const { page = 1, pageSize = 20 } = q;
    const where: Prisma.InvoiceWhereInput = {
      companyId,
      ...(q.vendorId ? { vendorId: q.vendorId } : {}),
      ...(q.status ? { status: q.status as InvoiceStatus } : {}),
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

  /** Pulls every not-yet-billed WorkHourEntry for this vendor and period,
   *  groups by employee, and creates a draft invoice with one line item per
   *  employee — the "minimize manual re-entry" generator from the spec. */
  async generate(companyId: string, actorId: string, dto: GenerateInvoiceDto) {
    const vendor = await this.assertVendor(companyId, dto.vendorId);
    const start = new Date(dto.billingPeriodStart);
    const end = new Date(dto.billingPeriodEnd);

    const existing = await this.prisma.client.invoice.findFirst({
      where: { companyId, vendorId: dto.vendorId, billingPeriodStart: start, billingPeriodEnd: end },
    });
    if (existing) throw new BadRequestException(`An invoice already exists for ${vendor.name} covering this period.`);

    const entries = await this.prisma.client.workHourEntry.findMany({
      where: { companyId, vendorId: dto.vendorId, invoiceLineItemId: null, workDate: { gte: start, lte: end } },
      include: { employee: { select: EMPLOYEE_SELECT } },
    });
    if (entries.length === 0) {
      throw new BadRequestException("No unbilled work hours found for this vendor and period.");
    }

    const byEmployee = new Map<string, { employee: (typeof entries)[number]["employee"]; hours: number; entryIds: string[] }>();
    for (const e of entries) {
      const bucket = byEmployee.get(e.employeeId) ?? { employee: e.employee, hours: 0, entryIds: [] };
      bucket.hours += Number(e.hours);
      bucket.entryIds.push(e.id);
      byEmployee.set(e.employeeId, bucket);
    }

    const invoiceNumber = await this.nextInvoiceNumber(companyId);
    const lineItemsData = [...byEmployee.values()].map((b) => {
      const rate = Number(b.employee.hourlyRate ?? 0);
      return { employeeId: b.employee.id, hoursWorked: b.hours, rate, subtotal: b.hours * rate };
    });
    const totalAmount = lineItemsData.reduce((s, li) => s + li.subtotal, 0);

    const invoice = await this.prisma.client.$transaction(async (tx) => {
      const created = await tx.invoice.create({
        data: {
          companyId, vendorId: dto.vendorId, invoiceNumber,
          invoiceDate: dto.invoiceDate ? new Date(dto.invoiceDate) : new Date(),
          billingPeriodStart: start, billingPeriodEnd: end, billingPeriodLabel: dto.billingPeriodLabel,
          totalAmount, status: "DRAFT",
          lineItems: { create: lineItemsData },
        },
        include: INVOICE_INCLUDE,
      });

      // Link each source entry to its line item so it can't be double-billed.
      for (const created_li of created.lineItems) {
        const bucket = byEmployee.get(created_li.employeeId)!;
        await tx.workHourEntry.updateMany({
          where: { id: { in: bucket.entryIds } },
          data: { invoiceLineItemId: created_li.id },
        });
      }
      return created;
    });

    await this.log(companyId, actorId, "Generated", `draft invoice ${invoice.invoiceNumber} for ${vendor.name} (${dto.billingPeriodLabel})`);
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
   *  history. Deleting frees up the underlying hours to be re-billed. */
  async delete(companyId: string, actorId: string, id: string) {
    const existing = await this.assertExists(companyId, id);
    if (existing.status !== "DRAFT") {
      throw new BadRequestException("Only draft invoices can be deleted. Sent or paid invoices are kept as history.");
    }
    await this.prisma.client.$transaction([
      this.prisma.client.workHourEntry.updateMany({
        where: { invoiceLineItem: { invoiceId: id } },
        data: { invoiceLineItemId: null },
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
      billingPeriodLabel: li.invoice.billingPeriodLabel, status: li.invoice.status, vendor: li.invoice.vendor,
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
    return this.auditService.log({ companyId, userId, action, module: "Invoicing", details });
  }
}
