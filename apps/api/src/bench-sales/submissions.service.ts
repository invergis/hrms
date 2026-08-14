import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../audit/audit.service";
import { UpsertSubmissionDto, MoveSubmissionStatusDto } from "./dto/submission.dto";
import { Prisma, SubmissionStatus, MarketingStatus } from "@prisma/client";

/** Submission statuses in pipeline order — used for funnel/conversion math
 *  and to decide which consultant marketing status a transition implies. */
export const SUBMISSION_STATUSES: SubmissionStatus[] = [
  "DRAFT", "SUBMITTED", "VENDOR_REVIEW", "UNDER_REVIEW", "SHORTLISTED", "CLIENT_REVIEW",
  "INTERVIEW_SCHEDULED", "INTERVIEW_COMPLETED", "SELECTED", "OFFER_RECEIVED",
  "OFFER_ACCEPTED", "PLACED", "ON_HOLD", "REJECTED", "CLOSED",
];

/** Moving a submission forward should keep the consultant's marketing status
 *  honest — otherwise the bench dashboard drifts out of sync with reality. */
const CONSULTANT_STATUS_FOR: Partial<Record<SubmissionStatus, MarketingStatus>> = {
  SUBMITTED: "SUBMITTED",
  VENDOR_REVIEW: "SUBMITTED",
  UNDER_REVIEW: "SUBMITTED",
  SHORTLISTED: "SUBMITTED",
  CLIENT_REVIEW: "SUBMITTED",
  INTERVIEW_SCHEDULED: "INTERVIEW",
  INTERVIEW_COMPLETED: "INTERVIEW",
  SELECTED: "OFFERED",
  OFFER_RECEIVED: "OFFERED",
  OFFER_ACCEPTED: "OFFERED",
  PLACED: "PLACED",
};

@Injectable()
export class SubmissionsService {
  constructor(private prisma: PrismaService, private auditService: AuditService) {}

  async list(companyId: string, q: {
    search?: string; status?: string; consultantId?: string; vendorId?: string; clientId?: string;
    recruiterId?: string; requirementId?: string; dateFrom?: string; dateTo?: string;
    followUpDue?: boolean; sortBy?: "newest" | "oldest" | "followUp"; page?: number; pageSize?: number;
  }) {
    const {
      search, status, consultantId, vendorId, clientId, recruiterId, requirementId,
      dateFrom, dateTo, followUpDue, sortBy = "newest", page = 1, pageSize = 20,
    } = q;

    const where: Prisma.SubmissionWhereInput = {
      companyId,
      ...(status ? { status: status as any } : {}),
      ...(consultantId ? { consultantId } : {}),
      ...(vendorId ? { OR: [{ vendorId }, { primeVendorId: vendorId }] } : {}),
      ...(clientId ? { clientId } : {}),
      ...(recruiterId ? { recruiterId } : {}),
      ...(requirementId ? { requirementId } : {}),
      ...(dateFrom || dateTo
        ? { submissionDate: { ...(dateFrom ? { gte: new Date(dateFrom) } : {}), ...(dateTo ? { lte: new Date(dateTo) } : {}) } }
        : {}),
      ...(followUpDue ? { followUpDate: { lte: new Date() }, status: { notIn: ["PLACED", "REJECTED", "CLOSED"] } } : {}),
      ...(search
        ? { OR: [
            { submissionCode: { contains: search, mode: "insensitive" } },
            { consultant: { firstName: { contains: search, mode: "insensitive" } } },
            { consultant: { lastName: { contains: search, mode: "insensitive" } } },
            { client: { name: { contains: search, mode: "insensitive" } } },
            { vendor: { name: { contains: search, mode: "insensitive" } } },
          ] }
        : {}),
    };

    const orderBy: Prisma.SubmissionOrderByWithRelationInput =
      sortBy === "oldest" ? { submissionDate: "asc" }
      : sortBy === "followUp" ? { followUpDate: "asc" }
      : { submissionDate: "desc" };

    const [total, items] = await Promise.all([
      this.prisma.client.submission.count({ where }),
      this.prisma.client.submission.findMany({
        where, orderBy,
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          consultant: { select: { id: true, firstName: true, lastName: true, initials: true, primarySkill: true, visaType: true } },
          client: { select: { id: true, name: true } },
          vendor: { select: { id: true, name: true } },
          primeVendor: { select: { id: true, name: true } },
          requirement: { select: { id: true, requirementCode: true, title: true } },
          recruiter: { select: { id: true, name: true } },
          _count: { select: { interviews: true } },
        },
      }),
    ]);

    return { items, total, page, pageSize };
  }

  async summary(companyId: string) {
    const now = new Date();
    const startOfDay = new Date(now.toDateString());
    const weekAgo = new Date(now.getTime() - 7 * 86400000);
    const monthAgo = new Date(now.getTime() - 30 * 86400000);

    const rows = await this.prisma.client.submission.findMany({
      where: { companyId },
      select: { status: true, submissionDate: true, followUpDate: true, billRate: true, payRate: true },
    });

    const active = rows.filter((r) => !["PLACED", "REJECTED", "CLOSED"].includes(r.status));
    const placed = rows.filter((r) => r.status === "PLACED");

    return {
      total: rows.length,
      today: rows.filter((r) => r.submissionDate >= startOfDay).length,
      thisWeek: rows.filter((r) => r.submissionDate >= weekAgo).length,
      thisMonth: rows.filter((r) => r.submissionDate >= monthAgo).length,
      active: active.length,
      placed: placed.length,
      rejected: rows.filter((r) => r.status === "REJECTED").length,
      followUpsDue: rows.filter((r) => r.followUpDate && r.followUpDate <= now && !["PLACED", "REJECTED", "CLOSED"].includes(r.status)).length,
      placementRate: rows.length ? (placed.length / rows.length) * 100 : 0,
      byStatus: SUBMISSION_STATUSES.map((s) => ({ status: s, count: rows.filter((r) => r.status === s).length })),
    };
  }

  async findOne(companyId: string, id: string) {
    const s = await this.prisma.client.submission.findFirst({
      where: { id, companyId },
      include: {
        consultant: { select: { id: true, firstName: true, lastName: true, initials: true, primarySkill: true, visaType: true, email: true, mobile: true } },
        client: { select: { id: true, name: true } },
        vendor: { select: { id: true, name: true } },
        primeVendor: { select: { id: true, name: true } },
        requirement: { select: { id: true, requirementCode: true, title: true, location: true } },
        recruiter: { select: { id: true, name: true } },
        statusHistory: { orderBy: { createdAt: "desc" } },
        attachments: { orderBy: { createdAt: "desc" } },
        interviews: { orderBy: { scheduledAt: "desc" } },
      },
    });
    if (!s) throw new NotFoundException("Submission not found.");
    return s;
  }

  async create(companyId: string, actorId: string, dto: UpsertSubmissionDto) {
    const margin = dto.billRate != null && dto.payRate != null ? dto.billRate - dto.payRate : null;
    const submission = await this.prisma.client.submission.create({
      data: {
        companyId,
        submissionCode: dto.submissionCode || (await this.nextCode(companyId)),
        submissionDate: dto.submissionDate ? new Date(dto.submissionDate) : new Date(),
        consultantId: dto.consultantId,
        requirementId: dto.requirementId || null,
        clientId: dto.clientId || null,
      clientName: dto.clientName || null,
        clientName: dto.clientName || null,
        vendorId: dto.vendorId || null,
      vendorName: dto.vendorName || null,
        vendorName: dto.vendorName || null,
        primeVendorId: dto.primeVendorId || null,
        recruiterId: dto.recruiterId || null,
        submittedRate: dto.submittedRate,
        billRate: dto.billRate,
        payRate: dto.payRate,
        margin,
        submissionEmail: dto.submissionEmail,
        notes: dto.notes,
        followUpDate: dto.followUpDate ? new Date(dto.followUpDate) : null,
        status: dto.status,
      },
    });

    await this.prisma.client.submissionStatusEvent.create({
      data: { submissionId: submission.id, fromStatus: null, toStatus: submission.status, actorId, note: "Submission created" },
    });
    await this.syncConsultantStatus(submission.consultantId, submission.status, actorId);
    await this.log(companyId, actorId, "Created", `submission ${submission.submissionCode}`);
    return submission;
  }

  async update(companyId: string, actorId: string, id: string, dto: UpsertSubmissionDto) {
    const existing = await this.assertExists(companyId, id);
    const margin = dto.billRate != null && dto.payRate != null ? dto.billRate - dto.payRate : null;

    const submission = await this.prisma.client.submission.update({
      where: { id },
      data: {
        submissionDate: dto.submissionDate ? new Date(dto.submissionDate) : undefined,
        consultantId: dto.consultantId,
        requirementId: dto.requirementId || null,
        clientId: dto.clientId || null,
      clientName: dto.clientName || null,
        clientName: dto.clientName || null,
        vendorId: dto.vendorId || null,
      vendorName: dto.vendorName || null,
        vendorName: dto.vendorName || null,
        primeVendorId: dto.primeVendorId || null,
        recruiterId: dto.recruiterId || null,
        submittedRate: dto.submittedRate,
        billRate: dto.billRate,
        payRate: dto.payRate,
        margin,
        submissionEmail: dto.submissionEmail,
        notes: dto.notes,
        followUpDate: dto.followUpDate ? new Date(dto.followUpDate) : null,
        status: dto.status,
      },
    });

    if (existing.status !== submission.status) {
      await this.prisma.client.submissionStatusEvent.create({
        data: { submissionId: id, fromStatus: existing.status, toStatus: submission.status, actorId },
      });
      await this.syncConsultantStatus(submission.consultantId, submission.status, actorId);
    }
    await this.log(companyId, actorId, "Updated", `submission ${submission.submissionCode}`);
    return submission;
  }

  async moveStatus(companyId: string, actorId: string, id: string, dto: MoveSubmissionStatusDto) {
    const existing = await this.assertExists(companyId, id);
    if (existing.status === dto.toStatus) return existing;

    const submission = await this.prisma.client.submission.update({
      where: { id },
      data: { status: dto.toStatus },
    });
    await this.prisma.client.submissionStatusEvent.create({
      data: { submissionId: id, fromStatus: existing.status, toStatus: dto.toStatus, note: dto.note, actorId },
    });
    await this.syncConsultantStatus(submission.consultantId, dto.toStatus, actorId);
    await this.log(companyId, actorId, "Status changed", `${submission.submissionCode}: ${existing.status} → ${dto.toStatus}`);
    return submission;
  }

  async remove(companyId: string, actorId: string, id: string) {
    const s = await this.assertExists(companyId, id);
    await this.prisma.client.submission.delete({ where: { id } });
    await this.log(companyId, actorId, "Deleted", `submission ${s.submissionCode}`);
    return { deleted: true };
  }

  async addAttachment(companyId: string, actorId: string, id: string, att: { fileName: string; s3Key: string; sizeBytes?: number }) {
    await this.assertExists(companyId, id);
    return this.prisma.client.submissionAttachment.create({ data: { submissionId: id, ...att } });
  }

  async deleteAttachment(companyId: string, id: string, attachmentId: string) {
    await this.assertExists(companyId, id);
    await this.prisma.client.submissionAttachment.delete({ where: { id: attachmentId } });
    return { deleted: true };
  }

  // ------------------------------ helpers ------------------------------

  /** Keeps the consultant's marketing status aligned with their furthest-along
   *  submission, and records it in their activity trail. */
  private async syncConsultantStatus(consultantId: string, submissionStatus: SubmissionStatus, actorId: string) {
    const target = CONSULTANT_STATUS_FOR[submissionStatus];
    if (!target) return;

    const consultant = await this.prisma.client.consultant.findUnique({ where: { id: consultantId } });
    if (!consultant || consultant.marketingStatus === target) return;

    // Never walk a placed consultant backwards on account of another submission.
    if (consultant.marketingStatus === "PLACED" && target !== "PLACED") return;

    await this.prisma.client.consultant.update({ where: { id: consultantId }, data: { marketingStatus: target } });
    await this.prisma.client.consultantActivity.create({
      data: {
        consultantId, actorId,
        action: "Status changed",
        details: `${consultant.marketingStatus} → ${target} (submission ${submissionStatus.replace(/_/g, " ").toLowerCase()})`,
      },
    });
  }

  private async nextCode(companyId: string) {
    const count = await this.prisma.client.submission.count({ where: { companyId } });
    return `SUB-${1001 + count}`;
  }

  private async assertExists(companyId: string, id: string) {
    const s = await this.prisma.client.submission.findFirst({ where: { id, companyId } });
    if (!s) throw new NotFoundException("Submission not found.");
    return s;
  }

  private log(companyId: string, userId: string, action: string, details: string) {
    return this.auditService.log({ companyId, userId, action, module: "Bench Sales", details });
  }
}
