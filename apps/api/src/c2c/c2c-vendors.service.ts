import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../audit/audit.service";
import { UpsertC2CVendorDto } from "./dto/vendor.dto";
import { Prisma } from "@prisma/client";

export interface ListC2CVendorsQuery {
  search?: string;
  status?: string;
  page?: number;
  pageSize?: number;
}

/** C2C's own Client directory. Kept entirely separate from Bench
 *  Sales/Recruitment's Vendor/Client tables — this list is only ever used
 *  to populate the "Client" field on C2C consultants/timesheets/invoices. */
@Injectable()
export class C2CVendorsService {
  constructor(private prisma: PrismaService, private auditService: AuditService) {}

  async list(companyId: string, query: ListC2CVendorsQuery) {
    const { search, status, page = 1, pageSize = 50 } = query;
    const where: Prisma.C2CVendorWhereInput = {
      companyId,
      ...(status ? { status: status as any } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" } },
              { vendorCode: { contains: search, mode: "insensitive" } },
              { contactName: { contains: search, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const [total, items] = await Promise.all([
      this.prisma.client.c2CVendor.count({ where }),
      this.prisma.client.c2CVendor.findMany({
        where, orderBy: { name: "asc" },
        skip: (page - 1) * pageSize, take: pageSize,
      }),
    ]);
    return { items, total, page, pageSize };
  }

  async findOne(companyId: string, id: string) {
    return this.assertExists(companyId, id);
  }

  async create(companyId: string, actorId: string, dto: UpsertC2CVendorDto) {
    const vendor = await this.prisma.client.c2CVendor.create({
      data: {
        companyId,
        vendorCode: dto.vendorCode,
        name: dto.name,
        contactName: dto.contactName,
        email: dto.email,
        phone: dto.phone,
        address: dto.address,
        city: dto.city,
        state: dto.state,
        country: dto.country,
        status: dto.status,
        notes: dto.notes,
      },
    });
    await this.log(companyId, actorId, "Created", `Created C2C client ${vendor.name} (${vendor.vendorCode})`);
    return vendor;
  }

  async update(companyId: string, actorId: string, id: string, dto: UpsertC2CVendorDto) {
    await this.assertExists(companyId, id);
    const vendor = await this.prisma.client.c2CVendor.update({
      where: { id },
      data: {
        vendorCode: dto.vendorCode,
        name: dto.name,
        contactName: dto.contactName,
        email: dto.email,
        phone: dto.phone,
        address: dto.address,
        city: dto.city,
        state: dto.state,
        country: dto.country,
        status: dto.status,
        notes: dto.notes,
      },
    });
    await this.log(companyId, actorId, "Updated", `Updated C2C client ${vendor.name} (${vendor.vendorCode})`);
    return vendor;
  }

  async delete(companyId: string, actorId: string, id: string) {
    const vendor = await this.assertExists(companyId, id);
    const [consultants, timesheets, invoices] = await Promise.all([
      this.prisma.client.c2CConsultant.count({ where: { clientId: id } }),
      this.prisma.client.c2CTimesheet.count({ where: { clientId: id } }),
      this.prisma.client.c2CInvoice.count({ where: { clientId: id } }),
    ]);
    if (consultants + timesheets + invoices > 0) {
      throw new BadRequestException("This client is referenced by C2C consultants, timesheets, or invoices and can't be deleted.");
    }
    await this.prisma.client.c2CVendor.delete({ where: { id } });
    await this.log(companyId, actorId, "Deleted", `Deleted C2C client ${vendor.name} (${vendor.vendorCode})`);
    return { deleted: true };
  }

  private async assertExists(companyId: string, id: string) {
    const vendor = await this.prisma.client.c2CVendor.findFirst({ where: { id, companyId } });
    if (!vendor) throw new NotFoundException("C2C client not found.");
    return vendor;
  }

  private log(companyId: string, userId: string, action: string, details: string) {
    return this.auditService.log({ companyId, userId, action, module: "C2C Employees", details });
  }
}
