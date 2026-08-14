import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../audit/audit.service";
import { UpsertInterviewDto } from "./dto/submission.dto";
import { Prisma } from "@prisma/client";

@Injectable()
export class InterviewsService {
  constructor(private prisma: PrismaService, private auditService: AuditService) {}

  async list(companyId: string, q: {
    search?: string; consultantId?: string; clientId?: string; vendorId?: string;
    result?: string; interviewType?: string; dateFrom?: string; dateTo?: string;
    upcoming?: boolean; page?: number; pageSize?: number;
  }) {
    const {
      search, consultantId, clientId, vendorId, result, interviewType,
      dateFrom, dateTo, upcoming, page = 1, pageSize = 20,
    } = q;

    const where: Prisma.InterviewWhereInput = {
      companyId,
      ...(consultantId ? { consultantId } : {}),
      ...(clientId ? { clientId } : {}),
      ...(vendorId ? { vendorId } : {}),
      ...(result ? { result: result as any } : {}),
      ...(interviewType ? { interviewType: interviewType as any } : {}),
      ...(upcoming ? { scheduledAt: { gte: new Date() } } : {}),
      ...(dateFrom || dateTo
        ? { scheduledAt: { ...(dateFrom ? { gte: new Date(dateFrom) } : {}), ...(dateTo ? { lte: new Date(dateTo) } : {}) } }
        : {}),
      ...(search
        ? { OR: [
            { interviewCode: { contains: search, mode: "insensitive" } },
            { consultant: { firstName: { contains: search, mode: "insensitive" } } },
            { consultant: { lastName: { contains: search, mode: "insensitive" } } },
            { interviewerName: { contains: search, mode: "insensitive" } },
          ] }
        : {}),
    };

    const [total, items] = await Promise.all([
      this.prisma.client.interview.count({ where }),
      this.prisma.client.interview.findMany({
        where,
        orderBy: { scheduledAt: upcoming ? "asc" : "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          consultant: { select: { id: true, firstName: true, lastName: true, initials: true, primarySkill: true } },
          client: { select: { id: true, name: true } },
          vendor: { select: { id: true, name: true } },
          requirement: { select: { id: true, title: true } },
          submission: { select: { id: true, submissionCode: true } },
        },
      }),
    ]);

    return { items, total, page, pageSize };
  }

  /** Interviews grouped by calendar day for the month view. */
  async calendar(companyId: string, year: number, month: number) {
    const start = new Date(year, month - 1, 1);
    const end = new Date(year, month, 0, 23, 59, 59);

    const interviews = await this.prisma.client.interview.findMany({
      where: { companyId, scheduledAt: { gte: start, lte: end } },
      orderBy: { scheduledAt: "asc" },
      include: {
        consultant: { select: { id: true, firstName: true, lastName: true, initials: true } },
        client: { select: { name: true } },
        vendor: { select: { name: true } },
      },
    });

    const byDay: Record<string, typeof interviews> = {};
    interviews.forEach((i) => {
      const key = i.scheduledAt.toISOString().slice(0, 10);
      (byDay[key] ??= []).push(i);
    });

    return { year, month, byDay, total: interviews.length };
  }

  async summary(companyId: string) {
    const now = new Date();
    const startOfDay = new Date(now.toDateString());
    const endOfDay = new Date(startOfDay.getTime() + 86400000);
    const weekAhead = new Date(now.getTime() + 7 * 86400000);

    const rows = await this.prisma.client.interview.findMany({
      where: { companyId },
      select: { scheduledAt: true, result: true },
    });

    const completed = rows.filter((r) => r.result !== "PENDING");
    const selected = rows.filter((r) => r.result === "SELECTED");

    return {
      total: rows.length,
      today: rows.filter((r) => r.scheduledAt >= startOfDay && r.scheduledAt < endOfDay).length,
      thisWeek: rows.filter((r) => r.scheduledAt >= now && r.scheduledAt <= weekAhead).length,
      upcoming: rows.filter((r) => r.scheduledAt >= now).length,
      completed: completed.length,
      selected: selected.length,
      rejected: rows.filter((r) => r.result === "REJECTED").length,
      nextRound: rows.filter((r) => r.result === "NEXT_ROUND").length,
      pending: rows.filter((r) => r.result === "PENDING").length,
      conversionRate: completed.length ? (selected.length / completed.length) * 100 : 0,
    };
  }

  async findOne(companyId: string, id: string) {
    const i = await this.prisma.client.interview.findFirst({
      where: { id, companyId },
      include: {
        consultant: { select: { id: true, firstName: true, lastName: true, initials: true, email: true, mobile: true, primarySkill: true } },
        client: { select: { id: true, name: true } },
        vendor: { select: { id: true, name: true } },
        requirement: { select: { id: true, title: true } },
        submission: { select: { id: true, submissionCode: true, status: true } },
      },
    });
    if (!i) throw new NotFoundException("Interview not found.");
    return i;
  }

  /** All rounds for a consultant, so the profile can show interview history. */
  async historyFor(companyId: string, consultantId: string) {
    return this.prisma.client.interview.findMany({
      where: { companyId, consultantId },
      orderBy: { scheduledAt: "desc" },
      include: { client: { select: { name: true } }, vendor: { select: { name: true } } },
    });
  }

  async create(companyId: string, actorId: string, dto: UpsertInterviewDto) {
    const interview = await this.prisma.client.interview.create({
      data: {
        companyId,
        interviewCode: dto.interviewCode || (await this.nextCode(companyId)),
        consultantId: dto.consultantId,
        submissionId: dto.submissionId || null,
        requirementId: dto.requirementId || null,
        vendorId: dto.vendorId || null,
      vendorName: dto.vendorName || null,
        vendorName: dto.vendorName || null,
        clientId: dto.clientId || null,
      clientName: dto.clientName || null,
        clientName: dto.clientName || null,
        round: dto.round ?? 1,
        interviewType: dto.interviewType,
        timeZone: dto.timeZone ?? "America/Los_Angeles",
        scheduledAt: new Date(dto.scheduledAt),
        durationMins: dto.durationMins ?? 60,
        interviewerName: dto.interviewerName,
        meetingLink: dto.meetingLink,
        feedback: dto.feedback,
        result: dto.result ?? "PENDING",
        recruiterNotes: dto.recruiterNotes,
        nextRoundDate: dto.nextRoundDate ? new Date(dto.nextRoundDate) : null,
      },
    });

    // Scheduling an interview moves the linked submission along automatically.
    if (interview.submissionId) {
      await this.advanceSubmission(interview.submissionId, "INTERVIEW_SCHEDULED", actorId);
    }
    await this.consultantActivity(interview.consultantId, actorId, "Interview scheduled",
      `Round ${interview.round} · ${new Date(interview.scheduledAt).toLocaleString()}`);
    await this.log(companyId, actorId, "Created", `interview ${interview.interviewCode}`);
    return interview;
  }

  async update(companyId: string, actorId: string, id: string, dto: UpsertInterviewDto) {
    const existing = await this.assertExists(companyId, id);
    const interview = await this.prisma.client.interview.update({
      where: { id },
      data: {
        consultantId: dto.consultantId,
        submissionId: dto.submissionId || null,
        requirementId: dto.requirementId || null,
        vendorId: dto.vendorId || null,
      vendorName: dto.vendorName || null,
        vendorName: dto.vendorName || null,
        clientId: dto.clientId || null,
      clientName: dto.clientName || null,
        clientName: dto.clientName || null,
        round: dto.round ?? 1,
        interviewType: dto.interviewType,
        timeZone: dto.timeZone ?? "America/Los_Angeles",
        scheduledAt: new Date(dto.scheduledAt),
        durationMins: dto.durationMins ?? 60,
        interviewerName: dto.interviewerName,
        meetingLink: dto.meetingLink,
        feedback: dto.feedback,
        result: dto.result ?? "PENDING",
        recruiterNotes: dto.recruiterNotes,
        nextRoundDate: dto.nextRoundDate ? new Date(dto.nextRoundDate) : null,
      },
    });

    if (existing.result !== interview.result && interview.result !== "PENDING") {
      await this.onResultRecorded(interview, actorId);
    }
    await this.log(companyId, actorId, "Updated", `interview ${interview.interviewCode}`);
    return interview;
  }

  async recordResult(companyId: string, actorId: string, id: string, body: { result: string; feedback?: string; recruiterNotes?: string; nextRoundDate?: string }) {
    await this.assertExists(companyId, id);
    const interview = await this.prisma.client.interview.update({
      where: { id },
      data: {
        result: body.result as any,
        feedback: body.feedback,
        recruiterNotes: body.recruiterNotes,
        nextRoundDate: body.nextRoundDate ? new Date(body.nextRoundDate) : null,
      },
    });
    await this.onResultRecorded(interview, actorId);
    await this.log(companyId, actorId, "Result recorded", `${interview.interviewCode}: ${body.result}`);
    return interview;
  }

  async remove(companyId: string, actorId: string, id: string) {
    const i = await this.assertExists(companyId, id);
    await this.prisma.client.interview.delete({ where: { id } });
    await this.log(companyId, actorId, "Deleted", `interview ${i.interviewCode}`);
    return { deleted: true };
  }

  // ------------------------------ helpers ------------------------------

  /** An interview result implies a submission state — record both so the
   *  funnel and conversion reports stay accurate without manual updates. */
  private async onResultRecorded(interview: { id: string; consultantId: string; submissionId: string | null; result: string; round: number }, actorId: string) {
    const map: Record<string, string> = {
      SELECTED: "SELECTED",
      REJECTED: "REJECTED",
      NEXT_ROUND: "INTERVIEW_COMPLETED",
      HOLD: "ON_HOLD",
    };
    const submissionStatus = map[interview.result];
    if (interview.submissionId && submissionStatus) {
      await this.advanceSubmission(interview.submissionId, submissionStatus, actorId);
    }
    await this.consultantActivity(interview.consultantId, actorId, "Interview result",
      `Round ${interview.round}: ${interview.result.replace(/_/g, " ").toLowerCase()}`);
  }

  private async advanceSubmission(submissionId: string, toStatus: string, actorId: string) {
    const submission = await this.prisma.client.submission.findUnique({ where: { id: submissionId } });
    if (!submission || submission.status === toStatus) return;
    await this.prisma.client.submission.update({ where: { id: submissionId }, data: { status: toStatus as any } });
    await this.prisma.client.submissionStatusEvent.create({
      data: { submissionId, fromStatus: submission.status, toStatus: toStatus as any, actorId, note: "Updated from interview" },
    });
  }

  private consultantActivity(consultantId: string, actorId: string, action: string, details: string) {
    return this.prisma.client.consultantActivity.create({ data: { consultantId, actorId, action, details } });
  }

  private async nextCode(companyId: string) {
    const count = await this.prisma.client.interview.count({ where: { companyId } });
    return `INT-${1001 + count}`;
  }

  private async assertExists(companyId: string, id: string) {
    const i = await this.prisma.client.interview.findFirst({ where: { id, companyId } });
    if (!i) throw new NotFoundException("Interview not found.");
    return i;
  }

  private log(companyId: string, userId: string, action: string, details: string) {
    return this.auditService.log({ companyId, userId, action, module: "Bench Sales", details });
  }
}
