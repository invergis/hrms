import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../audit/audit.service";
import { UpsertRevenueDto } from "./dto/revenue.dto";
import { Prisma } from "@prisma/client";

export interface ListRevenueQuery {
  search?: string;
  department?: string;
  employeeId?: string;
  client?: string;
  paymentStatus?: string;
  sort?: "newest" | "oldest" | "amountHigh" | "outstandingHigh";
  page?: number;
  pageSize?: number;
}

// revenueAmount = hours*rate; netRevenue = revenueAmount - discount - tax;
// outstanding = max(0, revenueAmount - amountReceived). Same as
// computeRevenueTotals() in packages/shared, which the web form uses for its
// live preview.
function computeTotals(v: { hoursWorked: number; billingRate: number; discount: number; taxAmount: number; amountReceived: number }) {
  const revenueAmount = v.hoursWorked * v.billingRate;
  const netRevenue = revenueAmount - v.discount - v.taxAmount;
  const outstandingAmount = Math.max(0, revenueAmount - v.amountReceived);
  return { revenueAmount, netRevenue, outstandingAmount };
}

@Injectable()
export class RevenueService {
  constructor(private prisma: PrismaService, private auditService: AuditService) {}

  async list(companyId: string, query: ListRevenueQuery) {
    const { search, department, employeeId, client, paymentStatus, sort = "newest", page = 1, pageSize = 10 } = query;

    const where: Prisma.RevenueRecordWhereInput = {
      employee: { companyId },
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
        include: { employee: { select: { id: true, name: true, initials: true } } },
      }),
    ]);

    return { items, total, page, pageSize };
  }

  async summary(companyId: string) {
    const records = await this.prisma.client.revenueRecord.findMany({ where: { employee: { companyId } } });
    const totalRevenue = records.reduce((s, r) => s + Number(r.revenueAmount), 0);
    const netRevenue = records.reduce((s, r) => s + Number(r.netRevenue), 0);
    const received = records.reduce((s, r) => s + Number(r.amountReceived), 0);
    const outstanding = records.reduce((s, r) => s + Number(r.outstandingAmount), 0);
    const overdue = records.filter((r) => r.paymentStatus === "OVERDUE");
    return {
      totalRevenue,
      netRevenue,
      received,
      outstanding,
      invoiceCount: records.length,
      overdueCount: overdue.length,
      overdueAmount: overdue.reduce((s, r) => s + Number(r.outstandingAmount), 0),
    };
  }

  /** Distinct client list for the filter dropdown. */
  async clients(companyId: string) {
    const rows = await this.prisma.client.revenueRecord.findMany({
      where: { employee: { companyId } },
      select: { client: true },
      distinct: ["client"],
      orderBy: { client: "asc" },
    });
    return rows.map((r) => r.client);
  }

  async findOne(companyId: string, id: string) {
    const record = await this.prisma.client.revenueRecord.findFirst({
      where: { id, employee: { companyId } },
      include: { employee: { select: { id: true, name: true, initials: true } } },
    });
    if (!record) throw new NotFoundException("Revenue record not found.");
    return record;
  }

  async create(companyId: string, actorId: string, dto: UpsertRevenueDto) {
    await this.assertEmployeeInCompany(companyId, dto.employeeId);
    const totals = computeTotals(normalize(dto));
    const record = await this.prisma.client.revenueRecord.create({
      data: {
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
    await this.assertExists(companyId, id);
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
    const record = await this.assertExists(companyId, id);
    await this.prisma.client.revenueRecord.delete({ where: { id } });
    await this.auditService.log({ companyId, userId: actorId, action: "Deleted", module: "Revenue", details: `Deleted revenue ${record.revenueCode}` });
    return { deleted: true };
  }

  private async assertExists(companyId: string, id: string) {
    const record = await this.prisma.client.revenueRecord.findFirst({ where: { id, employee: { companyId } } });
    if (!record) throw new NotFoundException("Revenue record not found.");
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
