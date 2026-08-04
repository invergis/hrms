import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../audit/audit.service";
import { EncryptionService } from "../common/crypto/encryption.service";
import { UpsertConsultantDto } from "./dto/consultant.dto";
import { Prisma } from "@prisma/client";

export interface ListConsultantsQuery {
  search?: string;
  marketingStatus?: string;
  visaType?: string;
  primarySkill?: string;
  skill?: string;
  location?: string;
  recruiterId?: string;
  accountManagerId?: string;
  availableOnly?: boolean;
  visaExpiringDays?: number;
  benchAgingBucket?: "0-30" | "31-60" | "61-90" | "90+";
  minExperience?: number;
  includeArchived?: boolean;
  sortBy?: "name" | "benchSince" | "availableFrom" | "experience" | "updatedAt";
  sortDir?: "asc" | "desc";
  page?: number;
  pageSize?: number;
}

/** Bill rate minus pay rate — the margin the company keeps per hour. */
function computeMargin(billRate?: number | null, payRate?: number | null) {
  if (billRate == null || payRate == null) return null;
  return Number(billRate) - Number(payRate);
}

function daysBetween(from: Date, to: Date) {
  return Math.floor((to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24));
}

@Injectable()
export class ConsultantsService {
  constructor(
    private prisma: PrismaService,
    private auditService: AuditService,
    private encryption: EncryptionService,
  ) {}

  async list(companyId: string, q: ListConsultantsQuery) {
    const {
      search, marketingStatus, visaType, primarySkill, skill, location,
      recruiterId, accountManagerId, availableOnly, visaExpiringDays,
      benchAgingBucket, minExperience, includeArchived,
      sortBy = "updatedAt", sortDir = "desc", page = 1, pageSize = 20,
    } = q;

    const now = new Date();

    // Bench aging buckets translate to a benchSince date range.
    let benchSinceFilter: Prisma.DateTimeFilter | undefined;
    if (benchAgingBucket) {
      const daysAgo = (d: number) => new Date(now.getTime() - d * 24 * 60 * 60 * 1000);
      if (benchAgingBucket === "0-30") benchSinceFilter = { gte: daysAgo(30) };
      if (benchAgingBucket === "31-60") benchSinceFilter = { gte: daysAgo(60), lt: daysAgo(30) };
      if (benchAgingBucket === "61-90") benchSinceFilter = { gte: daysAgo(90), lt: daysAgo(60) };
      if (benchAgingBucket === "90+") benchSinceFilter = { lt: daysAgo(90) };
    }

    const where: Prisma.ConsultantWhereInput = {
      companyId,
      ...(includeArchived ? {} : { isArchived: false }),
      ...(marketingStatus ? { marketingStatus: marketingStatus as any } : {}),
      ...(visaType ? { visaType } : {}),
      ...(primarySkill ? { primarySkill } : {}),
      ...(skill ? { OR: [{ secondarySkills: { has: skill } }, { technologyStack: { has: skill } }, { primarySkill: skill }] } : {}),
      ...(location ? { OR: [{ city: { contains: location, mode: "insensitive" } }, { state: { contains: location, mode: "insensitive" } }] } : {}),
      ...(recruiterId ? { recruiterId } : {}),
      ...(accountManagerId ? { accountManagerId } : {}),
      ...(availableOnly ? { availableFrom: { lte: now } } : {}),
      ...(visaExpiringDays
        ? { visaExpiry: { gte: now, lte: new Date(now.getTime() + visaExpiringDays * 24 * 60 * 60 * 1000) } }
        : {}),
      ...(benchSinceFilter ? { benchSince: benchSinceFilter } : {}),
      ...(minExperience ? { totalExperience: { gte: minExperience } } : {}),
      ...(search
        ? { OR: [
            { firstName: { contains: search, mode: "insensitive" } },
            { lastName: { contains: search, mode: "insensitive" } },
            { consultantCode: { contains: search, mode: "insensitive" } },
            { email: { contains: search, mode: "insensitive" } },
            { primarySkill: { contains: search, mode: "insensitive" } },
            { currentEmployer: { contains: search, mode: "insensitive" } },
          ] }
        : {}),
    };

    const orderBy: Prisma.ConsultantOrderByWithRelationInput =
      sortBy === "name" ? { firstName: sortDir }
      : sortBy === "benchSince" ? { benchSince: sortDir }
      : sortBy === "availableFrom" ? { availableFrom: sortDir }
      : sortBy === "experience" ? { totalExperience: sortDir }
      : { updatedAt: sortDir };

    const [total, rows] = await Promise.all([
      this.prisma.client.consultant.count({ where }),
      this.prisma.client.consultant.findMany({
        where, orderBy,
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          recruiter: { select: { id: true, name: true } },
          accountManager: { select: { id: true, name: true } },
          currentClient: { select: { id: true, name: true } },
          currentVendor: { select: { id: true, name: true } },
          _count: { select: { submissions: true, interviews: true } },
        },
      }),
    ]);

    // Derived fields the UI needs but that aren't worth storing.
    const items = rows.map(({ visaNumber, passportNumber, ...c }) => ({
      ...c,
      fullName: `${c.firstName} ${c.lastName}`,
      benchDays: c.benchSince ? daysBetween(c.benchSince, now) : null,
      visaDaysRemaining: c.visaExpiry ? daysBetween(now, c.visaExpiry) : null,
      isAvailable: c.availableFrom ? c.availableFrom <= now : false,
    }));

    return { items, total, page, pageSize };
  }

  async summary(companyId: string) {
    const now = new Date();
    const daysAgo = (d: number) => new Date(now.getTime() - d * 24 * 60 * 60 * 1000);
    const inDays = (d: number) => new Date(now.getTime() + d * 24 * 60 * 60 * 1000);

    const consultants = await this.prisma.client.consultant.findMany({
      where: { companyId, isArchived: false },
      select: { marketingStatus: true, availableFrom: true, benchSince: true, visaType: true, visaExpiry: true, primarySkill: true, city: true, state: true, totalExperience: true },
    });

    const bucket = (min: number, max?: number) =>
      consultants.filter((c) => {
        if (!c.benchSince) return false;
        const d = daysBetween(c.benchSince, now);
        return d >= min && (max === undefined || d <= max);
      }).length;

    const groupCount = (key: (c: (typeof consultants)[number]) => string | null | undefined) => {
      const m = new Map<string, number>();
      consultants.forEach((c) => {
        const k = key(c) || "Unspecified";
        m.set(k, (m.get(k) ?? 0) + 1);
      });
      return [...m.entries()].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count);
    };

    return {
      total: consultants.length,
      activeBench: consultants.filter((c) => ["ACTIVE", "MARKETING", "SUBMITTED", "INTERVIEW"].includes(c.marketingStatus)).length,
      marketing: consultants.filter((c) => c.marketingStatus === "MARKETING").length,
      availableToday: consultants.filter((c) => c.availableFrom && c.availableFrom <= now).length,
      placed: consultants.filter((c) => c.marketingStatus === "PLACED").length,
      benchAging: {
        "0-30": bucket(0, 30),
        "31-60": bucket(31, 60),
        "61-90": bucket(61, 90),
        "90+": bucket(91),
      },
      byVisa: groupCount((c) => c.visaType),
      byTechnology: groupCount((c) => c.primarySkill),
      byLocation: groupCount((c) => (c.city && c.state ? `${c.city}, ${c.state}` : c.state ?? null)),
      byExperience: [
        { label: "0-3 years", count: consultants.filter((c) => Number(c.totalExperience ?? 0) <= 3).length },
        { label: "4-7 years", count: consultants.filter((c) => Number(c.totalExperience ?? 0) > 3 && Number(c.totalExperience ?? 0) <= 7).length },
        { label: "8-12 years", count: consultants.filter((c) => Number(c.totalExperience ?? 0) > 7 && Number(c.totalExperience ?? 0) <= 12).length },
        { label: "12+ years", count: consultants.filter((c) => Number(c.totalExperience ?? 0) > 12).length },
      ],
      visaExpiring30: consultants.filter((c) => c.visaExpiry && c.visaExpiry >= now && c.visaExpiry <= inDays(30)).length,
      visaExpiring60: consultants.filter((c) => c.visaExpiry && c.visaExpiry >= now && c.visaExpiry <= inDays(60)).length,
    };
  }

  async findOne(companyId: string, id: string) {
    const c = await this.prisma.client.consultant.findFirst({
      where: { id, companyId },
      include: {
        recruiter: { select: { id: true, name: true } },
        accountManager: { select: { id: true, name: true } },
        currentClient: { select: { id: true, name: true } },
        currentVendor: { select: { id: true, name: true } },
        documents: { orderBy: { createdAt: "desc" } },
        activities: { orderBy: { createdAt: "desc" }, take: 50 },
        submissions: {
          orderBy: { submissionDate: "desc" },
          take: 20,
          include: { vendor: { select: { name: true } }, client: { select: { name: true } } },
        },
        interviews: { orderBy: { scheduledAt: "desc" }, take: 20 },
      },
    });
    if (!c) throw new NotFoundException("Consultant not found.");

    const now = new Date();
    // Identity documents are masked before leaving the API — the UI only
    // needs enough to confirm which document is on file.
    const { visaNumber, passportNumber, ...rest } = c;
    return {
      ...rest,
      visaNumberMasked: this.encryption.mask(visaNumber),
      passportNumberMasked: this.encryption.mask(passportNumber),
      fullName: `${c.firstName} ${c.lastName}`,
      benchDays: c.benchSince ? daysBetween(c.benchSince, now) : null,
      visaDaysRemaining: c.visaExpiry ? daysBetween(now, c.visaExpiry) : null,
    };
  }

  async create(companyId: string, actorId: string, dto: UpsertConsultantDto) {
    const data = await this.toRecord(companyId, dto, true);
    const consultant = await this.prisma.client.consultant.create({ data: { companyId, ...data } as any });
    await this.activity(consultant.id, actorId, "Created", `Consultant ${consultant.consultantCode} added`);
    await this.log(companyId, actorId, "Created", `consultant ${consultant.firstName} ${consultant.lastName}`);
    return consultant;
  }

  async update(companyId: string, actorId: string, id: string, dto: UpsertConsultantDto) {
    const existing = await this.assertExists(companyId, id);
    const data = await this.toRecord(companyId, dto, false);
    const consultant = await this.prisma.client.consultant.update({ where: { id }, data: data as any });

    if (existing.marketingStatus !== consultant.marketingStatus) {
      await this.activity(id, actorId, "Status changed", `${existing.marketingStatus} → ${consultant.marketingStatus}`);
    } else {
      await this.activity(id, actorId, "Updated", "Profile details updated");
    }
    await this.log(companyId, actorId, "Updated", `consultant ${consultant.consultantCode}`);
    return consultant;
  }

  async setStatus(companyId: string, actorId: string, id: string, marketingStatus: string, note?: string) {
    const existing = await this.assertExists(companyId, id);
    const consultant = await this.prisma.client.consultant.update({
      where: { id },
      data: { marketingStatus: marketingStatus as any },
    });
    await this.activity(id, actorId, "Status changed", `${existing.marketingStatus} → ${marketingStatus}${note ? ` — ${note}` : ""}`);
    await this.log(companyId, actorId, "Status changed", `${consultant.consultantCode}: ${marketingStatus}`);
    return consultant;
  }

  async archive(companyId: string, actorId: string, id: string, archived: boolean) {
    await this.assertExists(companyId, id);
    const consultant = await this.prisma.client.consultant.update({ where: { id }, data: { isArchived: archived } });
    await this.activity(id, actorId, archived ? "Archived" : "Restored", "");
    await this.log(companyId, actorId, archived ? "Archived" : "Restored", `consultant ${consultant.consultantCode}`);
    return consultant;
  }

  async remove(companyId: string, actorId: string, id: string) {
    const c = await this.assertExists(companyId, id);
    const submissions = await this.prisma.client.submission.count({ where: { consultantId: id } });
    if (submissions > 0) {
      throw new BadRequestException(
        `Cannot delete ${c.firstName} ${c.lastName} — ${submissions} submission(s) reference this consultant. Archive instead.`,
      );
    }
    await this.prisma.client.consultant.delete({ where: { id } });
    await this.log(companyId, actorId, "Deleted", `consultant ${c.consultantCode}`);
    return { deleted: true };
  }

  /** Bulk import from a parsed spreadsheet. Rows that fail validation are
   *  reported back rather than aborting the whole import. */
  async bulkImport(companyId: string, actorId: string, rows: UpsertConsultantDto[]) {
    const created: string[] = [];
    const failed: { row: number; reason: string }[] = [];

    for (let i = 0; i < rows.length; i++) {
      try {
        if (!rows[i].firstName || !rows[i].lastName) {
          failed.push({ row: i + 1, reason: "First name and last name are required" });
          continue;
        }
        const c = await this.create(companyId, actorId, rows[i]);
        created.push(c.consultantCode);
      } catch (e: any) {
        failed.push({ row: i + 1, reason: e?.message ?? "Unknown error" });
      }
    }

    await this.log(companyId, actorId, "Imported", `${created.length} consultant(s) imported, ${failed.length} failed`);
    return { importedCount: created.length, failedCount: failed.length, created, failed };
  }

  // ---- Documents ----

  async addDocument(companyId: string, actorId: string, id: string, doc: { docType: string; fileName: string; s3Key: string; sizeBytes?: number }) {
    await this.assertExists(companyId, id);
    const record = await this.prisma.client.consultantDocument.create({
      data: { consultantId: id, ...doc, uploadedById: actorId },
    });
    // Uploading a resume counts as a resume refresh for the stale-resume report.
    if (doc.docType.toLowerCase() === "resume") {
      await this.prisma.client.consultant.update({ where: { id }, data: { resumeUpdatedAt: new Date() } });
    }
    await this.activity(id, actorId, "Document uploaded", `${doc.docType}: ${doc.fileName}`);
    return record;
  }

  async findDocument(companyId: string, id: string, docId: string) {
    await this.assertExists(companyId, id);
    const doc = await this.prisma.client.consultantDocument.findUnique({ where: { id: docId } });
    if (!doc || doc.consultantId !== id) throw new NotFoundException("Document not found.");
    return doc;
  }

  async deleteDocument(companyId: string, actorId: string, id: string, docId: string) {
    await this.assertExists(companyId, id);
    const doc = await this.prisma.client.consultantDocument.findUnique({ where: { id: docId } });
    if (!doc || doc.consultantId !== id) throw new NotFoundException("Document not found.");
    await this.prisma.client.consultantDocument.delete({ where: { id: docId } });
    await this.activity(id, actorId, "Document removed", doc.fileName);
    return { deleted: true };
  }

  /** Distinct values powering the filter dropdowns. */
  async facets(companyId: string) {
    const rows = await this.prisma.client.consultant.findMany({
      where: { companyId, isArchived: false },
      select: { visaType: true, primarySkill: true, secondarySkills: true, technologyStack: true, city: true, state: true },
    });
    const visaTypes = new Set<string>();
    const skills = new Set<string>();
    const locations = new Set<string>();
    rows.forEach((r) => {
      if (r.visaType) visaTypes.add(r.visaType);
      if (r.primarySkill) skills.add(r.primarySkill);
      r.secondarySkills.forEach((s) => skills.add(s));
      r.technologyStack.forEach((s) => skills.add(s));
      if (r.city && r.state) locations.add(`${r.city}, ${r.state}`);
      else if (r.state) locations.add(r.state);
    });
    return {
      visaTypes: [...visaTypes].sort(),
      skills: [...skills].sort(),
      locations: [...locations].sort(),
    };
  }

  // ------------------------------ helpers ------------------------------

  private async toRecord(companyId: string, dto: UpsertConsultantDto, isCreate: boolean) {
    const d = (v?: string) => (v ? new Date(v) : null);
    const margin = computeMargin(dto.billRate, dto.payRate);

    const base: Record<string, unknown> = {
      firstName: dto.firstName,
      lastName: dto.lastName,
      initials: `${dto.firstName?.[0] ?? ""}${dto.lastName?.[0] ?? ""}`.toUpperCase(),
      dob: d(dto.dob), gender: dto.gender, email: dto.email, mobile: dto.mobile,
      alternatePhone: dto.alternatePhone, linkedinUrl: dto.linkedinUrl,
      address: dto.address, city: dto.city, state: dto.state, zipCode: dto.zipCode,
      preferredLocations: dto.preferredLocations ?? [],
      willingToRelocate: dto.willingToRelocate ?? false,
      workModePreference: dto.workModePreference ?? "ANY",

      employmentStatus: dto.employmentStatus,
      benchSince: d(dto.benchSince), availableFrom: d(dto.availableFrom),
      recruiterId: dto.recruiterId || null,
      accountManagerId: dto.accountManagerId || null,
      currentEmployer: dto.currentEmployer,
      currentClientId: dto.currentClientId || null,
      currentVendorId: dto.currentVendorId || null,
      currentProject: dto.currentProject,
      projectEndDate: d(dto.projectEndDate), lastWorkingDate: d(dto.lastWorkingDate),
      employmentNotes: dto.employmentNotes,

      visaType: dto.visaType,
      visaNumber: this.encryption.encrypt(dto.visaNumber),
      visaExpiry: d(dto.visaExpiry),
      passportNumber: this.encryption.encrypt(dto.passportNumber),
      passportExpiry: d(dto.passportExpiry),
      i94Expiry: d(dto.i94Expiry), eadExpiry: d(dto.eadExpiry), optExpiry: d(dto.optExpiry),
      stemOptExpiry: d(dto.stemOptExpiry), h1bValidity: d(dto.h1bValidity), priorityDate: d(dto.priorityDate),
      workAuthorization: dto.workAuthorization,
      sponsorshipRequired: dto.sponsorshipRequired ?? false,

      primarySkill: dto.primarySkill,
      secondarySkills: dto.secondarySkills ?? [],
      technologyStack: dto.technologyStack ?? [],
      skillMatrix: dto.skillMatrix ?? undefined,
      totalExperience: dto.totalExperience, usExperience: dto.usExperience,
      domainExperience: dto.domainExperience, education: dto.education,
      preferredRoles: dto.preferredRoles ?? [],

      currentRate: dto.currentRate, expectedRate: dto.expectedRate, minimumRate: dto.minimumRate,
      payType: dto.payType, currency: dto.currency ?? "USD",
      billRate: dto.billRate, payRate: dto.payRate, margin,

      marketingStatus: dto.marketingStatus ?? "ACTIVE",
      resumeUpdatedAt: d(dto.resumeUpdatedAt),
    };

    if (isCreate) {
      base.consultantCode = dto.consultantCode || (await this.nextCode(companyId));
    }
    return base;
  }

  private async nextCode(companyId: string) {
    const count = await this.prisma.client.consultant.count({ where: { companyId } });
    return `CON-${1001 + count}`;
  }

  private async assertExists(companyId: string, id: string) {
    const c = await this.prisma.client.consultant.findFirst({ where: { id, companyId } });
    if (!c) throw new NotFoundException("Consultant not found.");
    return c;
  }

  private activity(consultantId: string, actorId: string, action: string, details: string) {
    return this.prisma.client.consultantActivity.create({ data: { consultantId, actorId, action, details } });
  }

  private log(companyId: string, userId: string, action: string, details: string) {
    return this.auditService.log({ companyId, userId, action, module: "Bench Sales", details });
  }
}
