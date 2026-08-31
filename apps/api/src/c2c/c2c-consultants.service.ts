import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../audit/audit.service";
import { UpsertC2CConsultantDto } from "./dto/consultant.dto";
import { Prisma } from "@prisma/client";

export interface ListC2CConsultantsQuery {
  search?: string;
  employerVendorId?: string;
  clientId?: string;
  project?: string;
  status?: string;
  sortBy?: "name" | "startDate" | "profit";
  sortDir?: "asc" | "desc";
  page?: number;
  pageSize?: number;
}

const CONSULTANT_INCLUDE = {
  employerVendor: { select: { id: true, name: true } },
  client: { select: { id: true, name: true } },
  timesheets: { select: { totalHours: true } },
  invoiceLineItems: { select: { subtotal: true } },
  paymentLineItems: { select: { subtotal: true } },
};

/** A consultant's revenue is what we've billed clients for their hours
 *  (C2CInvoiceLineItem), cost is what we've paid the employer/W2 vendor
 *  (C2CPaymentLineItem) — both derived from the same underlying timesheets,
 *  so profit can never drift from actual invoiced/paid hours. */
function withFinancials<T extends { timesheets: { totalHours: Prisma.Decimal }[]; invoiceLineItems: { subtotal: Prisma.Decimal }[]; paymentLineItems: { subtotal: Prisma.Decimal }[] }>(c: T) {
  const totalHours = c.timesheets.reduce((s, t) => s + Number(t.totalHours), 0);
  const revenue = c.invoiceLineItems.reduce((s, li) => s + Number(li.subtotal), 0);
  const cost = c.paymentLineItems.reduce((s, li) => s + Number(li.subtotal), 0);
  const profit = revenue - cost;
  const margin = revenue ? (profit / revenue) * 100 : 0;
  const { timesheets, invoiceLineItems, paymentLineItems, ...rest } = c;
  return { ...rest, totalHours, revenue, cost, profit, margin };
}

@Injectable()
export class C2CConsultantsService {
  constructor(private prisma: PrismaService, private auditService: AuditService) {}

  async list(companyId: string, query: ListC2CConsultantsQuery) {
    const { search, employerVendorId, clientId, project, status, sortBy = "name", sortDir = "asc", page = 1, pageSize = 20 } = query;

    const where: Prisma.C2CConsultantWhereInput = {
      companyId,
      ...(employerVendorId ? { employerVendorId } : {}),
      ...(clientId ? { clientId } : {}),
      ...(project ? { project } : {}),
      ...(status ? { status: status as any } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" } },
              { consultantCode: { contains: search, mode: "insensitive" } },
              { email: { contains: search, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const orderBy: Prisma.C2CConsultantOrderByWithRelationInput =
      sortBy === "startDate" ? { startDate: sortDir } : { name: sortDir };
    // "profit" sort is computed in-memory below since it's derived from related records, not a column.

    const [total, consultants] = await Promise.all([
      this.prisma.client.c2CConsultant.count({ where }),
      this.prisma.client.c2CConsultant.findMany({
        where,
        orderBy,
        skip: sortBy === "profit" ? undefined : (page - 1) * pageSize,
        take: sortBy === "profit" ? undefined : pageSize,
        include: CONSULTANT_INCLUDE,
      }),
    ]);

    let items = consultants.map(withFinancials);
    if (sortBy === "profit") {
      items = items.sort((a, b) => (sortDir === "asc" ? a.profit - b.profit : b.profit - a.profit));
      items = items.slice((page - 1) * pageSize, page * pageSize);
    }

    return { items, total, page, pageSize };
  }

  async findOne(companyId: string, id: string) {
    const consultant = await this.prisma.client.c2CConsultant.findFirst({
      where: { id, companyId },
      include: CONSULTANT_INCLUDE,
    });
    if (!consultant) throw new NotFoundException("C2C consultant not found.");
    return withFinancials(consultant);
  }

  /** Distinct project names already in use, for the C2C directory's Project
   *  filter dropdown. */
  async facets(companyId: string) {
    const rows = await this.prisma.client.c2CConsultant.findMany({
      where: { companyId, project: { not: null } },
      select: { project: true },
      distinct: ["project"],
    });
    return { projects: rows.map((r) => r.project).filter((p): p is string => !!p).sort() };
  }

  async create(companyId: string, actorId: string, dto: UpsertC2CConsultantDto) {
    await this.assertVendor(companyId, dto.employerVendorId);
    await this.assertClient(companyId, dto.clientId);
    const consultant = await this.prisma.client.c2CConsultant.create({
      data: {
        companyId,
        consultantCode: dto.consultantCode,
        name: dto.name,
        initials: initialsOf(dto.name),
        email: dto.email,
        phone: dto.phone,
        employerVendorId: dto.employerVendorId,
        clientId: dto.clientId,
        project: dto.project,
        startDate: new Date(dto.startDate),
        endDate: dto.endDate ? new Date(dto.endDate) : null,
        billingRate: dto.billingRate,
        payRate: dto.payRate,
        paymentTerms: dto.paymentTerms,
        status: dto.status,
        notes: dto.notes,
      },
    });
    await this.log(companyId, actorId, "Created", `Created C2C consultant ${consultant.name} (${consultant.consultantCode})`);
    return consultant;
  }

  async update(companyId: string, actorId: string, id: string, dto: UpsertC2CConsultantDto) {
    await this.assertExists(companyId, id);
    await this.assertVendor(companyId, dto.employerVendorId);
    await this.assertClient(companyId, dto.clientId);
    const consultant = await this.prisma.client.c2CConsultant.update({
      where: { id },
      data: {
        consultantCode: dto.consultantCode,
        name: dto.name,
        initials: initialsOf(dto.name),
        email: dto.email,
        phone: dto.phone,
        employerVendorId: dto.employerVendorId,
        clientId: dto.clientId,
        project: dto.project,
        startDate: new Date(dto.startDate),
        endDate: dto.endDate ? new Date(dto.endDate) : null,
        billingRate: dto.billingRate,
        payRate: dto.payRate,
        paymentTerms: dto.paymentTerms,
        status: dto.status,
        notes: dto.notes,
      },
    });
    await this.log(companyId, actorId, "Updated", `Updated C2C consultant ${consultant.name} (${consultant.consultantCode})`);
    return consultant;
  }

  /** No soft/permanent-delete dance like Employee — a C2C consultant with
   *  billing history is simply not deletable; there's no payroll history
   *  tying it down, so once the pipeline has touched it, the record stays
   *  as history. */
  async delete(companyId: string, actorId: string, id: string) {
    const consultant = await this.assertExists(companyId, id);
    const [timesheets, invoiceLineItems, paymentLineItems] = await Promise.all([
      this.prisma.client.c2CTimesheet.count({ where: { consultantId: id } }),
      this.prisma.client.c2CInvoiceLineItem.count({ where: { consultantId: id } }),
      this.prisma.client.c2CPaymentLineItem.count({ where: { consultantId: id } }),
    ]);
    if (timesheets + invoiceLineItems + paymentLineItems > 0) {
      throw new BadRequestException("This consultant has timesheet, invoice, or payment history and can't be deleted.");
    }
    await this.prisma.client.c2CConsultant.delete({ where: { id } });
    await this.log(companyId, actorId, "Deleted", `Deleted C2C consultant ${consultant.name} (${consultant.consultantCode})`);
    return { deleted: true };
  }

  private async assertExists(companyId: string, id: string) {
    const consultant = await this.prisma.client.c2CConsultant.findFirst({ where: { id, companyId } });
    if (!consultant) throw new NotFoundException("C2C consultant not found.");
    return consultant;
  }

  private async assertVendor(companyId: string, vendorId: string) {
    const vendor = await this.prisma.client.vendor.findFirst({ where: { id: vendorId, companyId } });
    if (!vendor) throw new NotFoundException("Employer / W2 company (vendor) not found.");
    return vendor;
  }

  private async assertClient(companyId: string, clientId: string) {
    const client = await this.prisma.client.client.findFirst({ where: { id: clientId, companyId } });
    if (!client) throw new NotFoundException("Client not found.");
    return client;
  }

  private log(companyId: string, userId: string, action: string, details: string) {
    return this.auditService.log({ companyId, userId, action, module: "C2C Employees", details });
  }
}

function initialsOf(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}
