import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../audit/audit.service";
import { UpsertVendorDto, UpsertClientDto, UpsertRequirementDto } from "./dto/partners.dto";
import { Prisma } from "@prisma/client";

/** Vendors, clients, and requirements — the reference data that submissions
 *  and interviews hang off. Kept in one service since they share the same
 *  shape of CRUD and are always managed together. */
@Injectable()
export class PartnersService {
  constructor(private prisma: PrismaService, private auditService: AuditService) {}

  // ------------------------------ Vendors ------------------------------

  async listVendors(companyId: string, q: { search?: string; status?: string; isPrimeVendor?: boolean; page?: number; pageSize?: number }) {
    const { search, status, isPrimeVendor, page = 1, pageSize = 20 } = q;
    const where: Prisma.VendorWhereInput = {
      companyId,
      ...(status ? { status: status as any } : {}),
      ...(isPrimeVendor !== undefined ? { isPrimeVendor } : {}),
      ...(search
        ? { OR: [
            { name: { contains: search, mode: "insensitive" } },
            { vendorCode: { contains: search, mode: "insensitive" } },
            { contactName: { contains: search, mode: "insensitive" } },
            { email: { contains: search, mode: "insensitive" } },
          ] }
        : {}),
    };

    const [total, items] = await Promise.all([
      this.prisma.client.vendor.count({ where }),
      this.prisma.client.vendor.findMany({
        where,
        orderBy: { name: "asc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: { _count: { select: { submissions: true, requirements: true } } },
      }),
    ]);
    return { items, total, page, pageSize };
  }

  async createVendor(companyId: string, actorId: string, dto: UpsertVendorDto) {
    const vendor = await this.prisma.client.vendor.create({
      data: {
        companyId, ...dto, ...vendorDates(dto),
        vendorCode: dto.vendorCode || (await this.nextCode(companyId, "vendor", "VEN")),
      },
    });
    await this.log(companyId, actorId, "Created", `vendor ${vendor.name}`);
    return vendor;
  }

  async updateVendor(companyId: string, actorId: string, id: string, dto: UpsertVendorDto) {
    await this.assertVendor(companyId, id);
    const { vendorCode, ...rest } = dto;
    const vendor = await this.prisma.client.vendor.update({ where: { id }, data: { ...rest, ...vendorDates(dto) } });
    await this.log(companyId, actorId, "Updated", `vendor ${vendor.name}`);
    return vendor;
  }

  async deleteVendor(companyId: string, actorId: string, id: string) {
    const vendor = await this.assertVendor(companyId, id);
    const inUse = await this.prisma.client.submission.count({ where: { OR: [{ vendorId: id }, { primeVendorId: id }] } });
    if (inUse > 0) {
      throw new BadRequestException(`Cannot delete "${vendor.name}" — it is referenced by ${inUse} submission(s). Mark it Inactive instead.`);
    }
    await this.prisma.client.vendor.delete({ where: { id } });
    await this.log(companyId, actorId, "Deleted", `vendor ${vendor.name}`);
    return { deleted: true };
  }

  // ------------------------------ Clients ------------------------------

  async listClients(companyId: string, q: { search?: string; status?: string; page?: number; pageSize?: number }) {
    const { search, status, page = 1, pageSize = 20 } = q;
    const where: Prisma.ClientWhereInput = {
      companyId,
      ...(status ? { status: status as any } : {}),
      ...(search
        ? { OR: [
            { name: { contains: search, mode: "insensitive" } },
            { clientCode: { contains: search, mode: "insensitive" } },
            { industry: { contains: search, mode: "insensitive" } },
          ] }
        : {}),
    };

    const [total, items] = await Promise.all([
      this.prisma.client.client.count({ where }),
      this.prisma.client.client.findMany({
        where,
        orderBy: { name: "asc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: { _count: { select: { submissions: true, requirements: true } } },
      }),
    ]);
    return { items, total, page, pageSize };
  }

  async createClient(companyId: string, actorId: string, dto: UpsertClientDto) {
    const client = await this.prisma.client.client.create({
      data: { companyId, ...dto, clientCode: dto.clientCode || (await this.nextCode(companyId, "client", "CLI")) },
    });
    await this.log(companyId, actorId, "Created", `client ${client.name}`);
    return client;
  }

  async updateClient(companyId: string, actorId: string, id: string, dto: UpsertClientDto) {
    await this.assertClient(companyId, id);
    const { clientCode, ...rest } = dto;
    const client = await this.prisma.client.client.update({ where: { id }, data: rest });
    await this.log(companyId, actorId, "Updated", `client ${client.name}`);
    return client;
  }

  async deleteClient(companyId: string, actorId: string, id: string) {
    const client = await this.assertClient(companyId, id);
    const inUse = await this.prisma.client.submission.count({ where: { clientId: id } });
    if (inUse > 0) {
      throw new BadRequestException(`Cannot delete "${client.name}" — it is referenced by ${inUse} submission(s). Mark it Inactive instead.`);
    }
    await this.prisma.client.client.delete({ where: { id } });
    await this.log(companyId, actorId, "Deleted", `client ${client.name}`);
    return { deleted: true };
  }

  // ---------------------------- Requirements ----------------------------

  async listRequirements(companyId: string, q: {
    search?: string; status?: string; clientId?: string; vendorId?: string;
    technology?: string; recruiterId?: string; priority?: string; page?: number; pageSize?: number;
  }) {
    const { search, status, clientId, vendorId, technology, recruiterId, priority, page = 1, pageSize = 20 } = q;
    const where: Prisma.RequirementWhereInput = {
      companyId,
      ...(status ? { status: status as any } : {}),
      ...(clientId ? { clientId } : {}),
      ...(vendorId ? { vendorId } : {}),
      ...(recruiterId ? { recruiterId } : {}),
      ...(priority ? { priority: priority as any } : {}),
      ...(technology ? { OR: [{ primarySkill: technology }, { skills: { has: technology } }] } : {}),
      ...(search
        ? { OR: [
            { title: { contains: search, mode: "insensitive" } },
            { requirementCode: { contains: search, mode: "insensitive" } },
            { primarySkill: { contains: search, mode: "insensitive" } },
            { endClient: { contains: search, mode: "insensitive" } },
            { client: { name: { contains: search, mode: "insensitive" } } },
          ] }
        : {}),
    };

    const [total, items] = await Promise.all([
      this.prisma.client.requirement.count({ where }),
      this.prisma.client.requirement.findMany({
        where,
        orderBy: { receivedDate: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          client: { select: { id: true, name: true } },
          vendor: { select: { id: true, name: true } },
          recruiter: { select: { id: true, name: true } },
          _count: { select: { submissions: true, candidates: true } },
        },
      }),
    ]);
    return { items, total, page, pageSize };
  }

  async createRequirement(companyId: string, actorId: string, dto: UpsertRequirementDto) {
    const req = await this.prisma.client.requirement.create({
      data: {
        companyId,
        requirementCode: dto.requirementCode || (await this.nextCode(companyId, "requirement", "REQ")),
        title: dto.title,
        clientId: dto.clientId || null,
        vendorId: dto.vendorId || null,
        location: dto.location,
        workMode: dto.workMode,
        duration: dto.duration,
        positions: dto.positions ?? 1,
        primarySkill: dto.primarySkill,
        skills: dto.skills ?? [],
        experienceYears: dto.experienceYears,
        maxBillRate: dto.maxBillRate,
        visaRestrictions: dto.visaRestrictions ?? [],
        description: dto.description,
        endClient: dto.endClient,
        employmentType: dto.employmentType ?? "FULL_TIME",
        priority: dto.priority ?? "MEDIUM",
        recruiterId: dto.recruiterId || null,
        receivedDate: dto.receivedDate ? new Date(dto.receivedDate) : new Date(),
        closingDate: dto.closingDate ? new Date(dto.closingDate) : null,
        status: dto.status,
      },
    });
    await this.log(companyId, actorId, "Created", `requirement ${req.title}`);
    return req;
  }

  async updateRequirement(companyId: string, actorId: string, id: string, dto: UpsertRequirementDto) {
    await this.assertRequirement(companyId, id);
    const req = await this.prisma.client.requirement.update({
      where: { id },
      data: {
        title: dto.title,
        clientId: dto.clientId || null,
        vendorId: dto.vendorId || null,
        location: dto.location,
        workMode: dto.workMode,
        duration: dto.duration,
        positions: dto.positions ?? 1,
        primarySkill: dto.primarySkill,
        skills: dto.skills ?? [],
        experienceYears: dto.experienceYears,
        maxBillRate: dto.maxBillRate,
        visaRestrictions: dto.visaRestrictions ?? [],
        description: dto.description,
        endClient: dto.endClient,
        employmentType: dto.employmentType ?? "FULL_TIME",
        priority: dto.priority ?? "MEDIUM",
        recruiterId: dto.recruiterId || null,
        receivedDate: dto.receivedDate ? new Date(dto.receivedDate) : undefined,
        closingDate: dto.closingDate ? new Date(dto.closingDate) : null,
        status: dto.status,
      },
    });
    await this.log(companyId, actorId, "Updated", `requirement ${req.title}`);
    return req;
  }

  async deleteRequirement(companyId: string, actorId: string, id: string) {
    const req = await this.assertRequirement(companyId, id);
    const inUse = await this.prisma.client.submission.count({ where: { requirementId: id } });
    if (inUse > 0) {
      throw new BadRequestException(`Cannot delete "${req.title}" — it is referenced by ${inUse} submission(s). Close it instead.`);
    }
    await this.prisma.client.requirement.delete({ where: { id } });
    await this.log(companyId, actorId, "Deleted", `requirement ${req.title}`);
    return { deleted: true };
  }

  /** Distinct technologies across requirements, for the filter dropdown. */
  async requirementFacets(companyId: string) {
    const rows = await this.prisma.client.requirement.findMany({
      where: { companyId },
      select: { primarySkill: true, skills: true },
    });
    const tech = new Set<string>();
    rows.forEach((r) => {
      if (r.primarySkill) tech.add(r.primarySkill);
      r.skills.forEach((s) => tech.add(s));
    });
    return { technologies: [...tech].sort() };
  }

  // ------------------------------ helpers ------------------------------

  /** Sequential per-company codes (VEN-1001, CLI-1001, REQ-1001). Counting is
   *  fine at this scale and produces far more readable IDs than a timestamp. */
  private async nextCode(companyId: string, model: "vendor" | "client" | "requirement", prefix: string) {
    const count = await (this.prisma.client[model] as any).count({ where: { companyId } });
    return `${prefix}-${1001 + count}`;
  }

  private async assertVendor(companyId: string, id: string) {
    const v = await this.prisma.client.vendor.findFirst({ where: { id, companyId } });
    if (!v) throw new NotFoundException("Vendor not found.");
    return v;
  }

  private async assertClient(companyId: string, id: string) {
    const c = await this.prisma.client.client.findFirst({ where: { id, companyId } });
    if (!c) throw new NotFoundException("Client not found.");
    return c;
  }

  private async assertRequirement(companyId: string, id: string) {
    const r = await this.prisma.client.requirement.findFirst({ where: { id, companyId } });
    if (!r) throw new NotFoundException("Requirement not found.");
    return r;
  }

  private log(companyId: string, userId: string, action: string, details: string) {
    return this.auditService.log({ companyId, userId, action, module: "Bench Sales", details });
  }
}

/**
 * The form posts agreement dates as "YYYY-MM-DD", or "" when left blank.
 * Prisma accepts neither for a DateTime column, so both used to surface as a
 * 500. Blank clears the date; anything unparseable is a 400.
 */
function vendorDates(dto: UpsertVendorDto) {
  const toDate = (field: string, v?: string) => {
    if (v === undefined) return undefined; // not sent: leave unchanged
    if (!v.trim()) return null;
    const d = new Date(v);
    if (Number.isNaN(d.getTime())) throw new BadRequestException(`${field} is not a valid date.`);
    return d;
  };
  return {
    agreementStart: toDate("Agreement start", dto.agreementStart),
    agreementEnd: toDate("Agreement end", dto.agreementEnd),
  };
}
