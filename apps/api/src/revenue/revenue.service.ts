import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../audit/audit.service";
import { UpsertRevenueDto } from "./dto/revenue.dto";
import { Prisma } from "@prisma/client";
import { computeRevenueTotals as computeTotals } from "./revenue.calc";
import { refreshOverdue } from "../vendor-invoices/vendor-invoice.sync";

// Records raised by a vendor invoice show the invoice they came from, and
// the consultant for C2C lines. Manual records are always W2.
const INCLUDE = {
  employee: { select: { id: true, name: true, initials: true } },
  consultant: { select: { id: true, name: true, initials: true } },
  vendorInvoiceLine: { select: { invoice: { select: { id: true, invoiceNumber: true } } } },
} satisfies Prisma.RevenueRecordInclude;

export interface ListRevenueQuery {
  search?: string;
  department?: string;
  employeeId?: string;
  client?: string;
  paymentStatus?: string;
  personType?: "W2" | "C2C";
  sort?: "newest" | "oldest" | "amountHigh" | "outstandingHigh";
  page?: number;
  pageSize?: number;
}


@Injectable()
export class RevenueService {
  constructor(private prisma: PrismaService, private auditService: AuditService) {}

  async list(companyId: string, query: ListRevenueQuery) {
    const { search, department, employeeId, client, paymentStatus, personType, sort = "newest", page = 1, pageSize = 10 } = query;
    await refreshOverdue(this.prisma.client, companyId);

    const where: Prisma.RevenueRecordWhereInput = {
      companyId,
      ...(personType === "W2" ? { employeeId: { not: null } } : {}),
      ...(personType === "C2C" ? { consultantId: { not: null } } : {}),
      ...(department ? { department } : {}),
      ...(employeeId ? { employeeId } : {}),
      ...(client ? { client } : {}),
      ...(paymentStatus ? { paymentStatus: paymentStatus as any } : {}),
      ...(search
        ? {
            OR: [
              { revenueCode: { contains: search, mode: "insensitive" } },
              { invoiceNumber: { contains: search, mode: "insensitive" } },
              { client: { contains: search, mode: "insensitive" } },
              { employee: { name: { contains: search, mode: "insensitive" } } },
              { consultant: { name: { contains: search, mode: "insensitive" } } },
            ],
          }
        : {}),
    };

    const orderBy: Prisma.RevenueRecordOrderByWithRelationInput =
      sort === "oldest" ? { invoiceDate: "asc" }
      : sort === "amountHigh" ? { revenueAmount: "desc" }
      : sort === "outstandingHigh" ? { outstandingAmount: "desc" }
      : { invoiceDate: "desc" };

    const [total, items] = await Promise.all([
      this.prisma.client.revenueRecord.count({ where }),
      this.prisma.client.revenueRecord.findMany({
        where,
        orderBy,
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: INCLUDE,
      }),
    ]);

    return { items, total, page, pageSize };
  }

  /** Totals across all revenue, with W2 and C2C shown separately. */
  async summary(companyId: string) {
    await refreshOverdue(this.prisma.client, companyId);
    const records = await this.prisma.client.revenueRecord.findMany({ where: { companyId } });
    const sum = (rows: typeof records, pick: (r: (typeof records)[number]) => unknown) =>
      rows.reduce((s, r) => s + Number(pick(r)), 0);
    const w2 = records.filter((r) => r.employeeId);
    const c2c = records.filter((r) => r.consultantId);
    const overdue = records.filter((r) => r.paymentStatus === "OVERDUE");
    return {
      totalRevenue: sum(records, (r) => r.revenueAmount),
      w2Revenue: sum(w2, (r) => r.revenueAmount),
      c2cRevenue: sum(c2c, (r) => r.revenueAmount),
      netRevenue: sum(records, (r) => r.netRevenue),
      received: sum(records, (r) => r.amountReceived),
      w2Received: sum(w2, (r) => r.amountReceived),
      c2cReceived: sum(c2c, (r) => r.amountReceived),
      outstanding: sum(records, (r) => r.outstandingAmount),
      invoiceCount: records.length,
      overdueCount: overdue.length,
      overdueAmount: sum(overdue, (r) => r.outstandingAmount),
    };
  }

  /** Distinct client list for the filter dropdown. */
  async clients(companyId: string) {
    const rows = await this.prisma.client.revenueRecord.findMany({
      where: { companyId },
      select: { client: true },
      distinct: ["client"],
      orderBy: { client: "asc" },
    });
    return rows.map((r) => r.client);
  }

  async findOne(companyId: string, id: string) {
    const record = await this.prisma.client.revenueRecord.findFirst({
      where: { id, companyId },
      include: INCLUDE,
    });
    if (!record) throw new NotFoundException("Revenue record not found.");
    return record;
  }

  async create(companyId: string, actorId: string, dto: UpsertRevenueDto) {
    await this.assertEmployeeInCompany(companyId, dto.employeeId);
    const totals = computeTotals(normalize(dto));
    const record = await this.prisma.client.revenueRecord.create({
      data: {
        companyId,
        revenueCode: dto.revenueCode || `RV-${Date.now().toString().slice(-6)}`,
        employeeId: dto.employeeId,
        department: dto.department,
        client: dto.client,
        project: dto.project,
        invoiceNumber: dto.invoiceNumber,
        invoiceDate: new Date(dto.invoiceDate),
        dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
        hoursWorked: dto.hoursWorked,
        billingRate: dto.billingRate,
        currency: dto.currency ?? "USD",
        paymentStatus: dto.paymentStatus,
        receivedDate: dto.receivedDate ? new Date(dto.receivedDate) : null,
        amountReceived: dto.amountReceived ?? 0,
        paymentMethod: dto.paymentMethod ?? "BANK_TRANSFER",
        taxAmount: dto.taxAmount ?? 0,
        discount: dto.discount ?? 0,
        revenueAmount: totals.revenueAmount,
        netRevenue: totals.netRevenue,
        outstandingAmount: totals.outstandingAmount,
        description: dto.description,
        notes: dto.notes,
      },
    });
    await this.auditService.log({ companyId, userId: actorId, action: "Created", module: "Revenue", details: `Created revenue ${record.revenueCode}` });
    return record;
  }

  async update(companyId: string, actorId: string, id: string, dto: UpsertRevenueDto) {
    await this.assertManual(await this.assertExists(companyId, id));
    await this.assertEmployeeInCompany(companyId, dto.employeeId);
    const totals = computeTotals(normalize(dto));
    const record = await this.prisma.client.revenueRecord.update({
      where: { id },
      data: {
        employeeId: dto.employeeId,
        department: dto.department,
        client: dto.client,
        project: dto.project,
        invoiceNumber: dto.invoiceNumber,
        invoiceDate: new Date(dto.invoiceDate),
        dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
        hoursWorked: dto.hoursWorked,
        billingRate: dto.billingRate,
        currency: dto.currency ?? "USD",
        paymentStatus: dto.paymentStatus,
        receivedDate: dto.receivedDate ? new Date(dto.receivedDate) : null,
        amountReceived: dto.amountReceived ?? 0,
        paymentMethod: dto.paymentMethod ?? "BANK_TRANSFER",
        taxAmount: dto.taxAmount ?? 0,
        discount: dto.discount ?? 0,
        revenueAmount: totals.revenueAmount,
        netRevenue: totals.netRevenue,
        outstandingAmount: totals.outstandingAmount,
        description: dto.description,
        notes: dto.notes,
      },
    });
    await this.auditService.log({ companyId, userId: actorId, action: "Updated", module: "Revenue", details: `Updated revenue ${record.revenueCode}` });
    return record;
  }

  async delete(companyId: string, actorId: string, id: string) {
    const record = await this.assertManual(await this.assertExists(companyId, id));
    await this.prisma.client.revenueRecord.delete({ where: { id } });
    await this.auditService.log({ companyId, userId: actorId, action: "Deleted", module: "Revenue", details: `Deleted revenue ${record.revenueCode}` });
    return { deleted: true };
  }

  private async assertExists(companyId: string, id: string) {
    const record = await this.prisma.client.revenueRecord.findFirst({
      where: { id, companyId },
      include: { vendorInvoiceLine: { select: { invoice: { select: { invoiceNumber: true } } } } },
    });
    if (!record) throw new NotFoundException("Revenue record not found.");
    return record;
  }

  /** Records raised by a vendor invoice mirror it, so they change only
   *  through the invoice — otherwise the two would disagree. */
  private async assertManual<T extends { vendorInvoiceLine: { invoice: { invoiceNumber: string } } | null }>(record: T) {
    if (record.vendorInvoiceLine) {
      throw new BadRequestException(
        `This record comes from vendor invoice ${record.vendorInvoiceLine.invoice.invoiceNumber}. Change it from the invoice instead.`,
      );
    }
    return record;
  }

  private async assertEmployeeInCompany(companyId: string, employeeId: string) {
    const employee = await this.prisma.client.employee.findFirst({ where: { id: employeeId, companyId } });
    if (!employee) throw new NotFoundException("Employee not found.");
    return employee;
  }
}

function normalize(dto: UpsertRevenueDto) {
  return {
    hoursWorked: dto.hoursWorked,
    billingRate: dto.billingRate,
    discount: dto.discount ?? 0,
    taxAmount: dto.taxAmount ?? 0,
    amountReceived: dto.amountReceived ?? 0,
  };
}
