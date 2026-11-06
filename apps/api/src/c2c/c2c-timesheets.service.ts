import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../audit/audit.service";
import {
  CreateC2CTimesheetDto, CreateC2CTimesheetEntryDto, RejectC2CTimesheetDto, UpdateC2CTimesheetDto, UpdateC2CTimesheetEntryDto,
} from "./dto/timesheet.dto";
import { resolveMonthPeriod } from "../employees/timesheet-period.util";
import { C2CTimesheet, Prisma } from "@prisma/client";
import { assertUnlocked, enforceJoiningRule, periodViolation, workDateViolation } from "../timesheets/joining-date";

const CONSULTANT_SELECT = { id: true, name: true, initials: true, consultantCode: true, billingRate: true, payRate: true, startDate: true };
const CLIENT_SELECT = { id: true, name: true, vendorCode: true };
const TIMESHEET_INCLUDE = {
  consultant: { select: CONSULTANT_SELECT },
  client: { select: CLIENT_SELECT },
  entries: { orderBy: { workDate: "asc" as const } },
};

function assertEditable(timesheet: Pick<C2CTimesheet, "status">) {
  if (timesheet.status !== "DRAFT") {
    throw new ForbiddenException(`This timesheet is ${timesheet.status.toLowerCase()} and can no longer be edited.`);
  }
}

function duplicateConflict(existingId: string) {
  return new ConflictException({
    message: "A timesheet for this consultant, client, and month already exists.",
    existingTimesheetId: existingId,
  });
}

@Injectable()
export class C2CTimesheetsService {
  constructor(private prisma: PrismaService, private auditService: AuditService) {}

  async list(companyId: string, q: {
    consultantId?: string; clientId?: string; status?: string; periodStart?: string;
    page?: number; pageSize?: number;
  }) {
    const { page = 1, pageSize = 25 } = q;
    const where: Prisma.C2CTimesheetWhereInput = {
      companyId,
      ...(q.consultantId ? { consultantId: q.consultantId } : {}),
      ...(q.clientId ? { clientId: q.clientId } : {}),
      ...(q.status ? { status: q.status as any } : {}),
      ...(q.periodStart ? { periodStart: resolveMonthPeriod(q.periodStart).periodStart } : {}),
    };

    const [total, items] = await Promise.all([
      this.prisma.client.c2CTimesheet.count({ where }),
      this.prisma.client.c2CTimesheet.findMany({
        where,
        orderBy: [{ periodStart: "desc" }, { createdAt: "desc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: TIMESHEET_INCLUDE,
      }),
    ]);
    return { items, total, page, pageSize };
  }

  async get(companyId: string, id: string) {
    return this.assertExists(companyId, id);
  }

  async create(companyId: string, actorId: string, dto: CreateC2CTimesheetDto, actorRole?: string) {
    const consultant = await this.assertConsultant(companyId, dto.consultantId);
    await this.assertClient(companyId, dto.clientId);
    const { periodStart, periodEnd, label } = resolveMonthPeriod(dto.periodStart);
    const override = enforceJoiningRule(periodViolation(consultant, { periodStart, periodEnd, label }, dto.totalHours), actorRole, dto);

    const existing = await this.prisma.client.c2CTimesheet.findUnique({
      where: { consultantId_clientId_periodStart_periodEnd: { consultantId: dto.consultantId, clientId: dto.clientId, periodStart, periodEnd } },
    });
    if (existing) throw duplicateConflict(existing.id);

    let timesheet: C2CTimesheet;
    try {
      timesheet = await this.prisma.client.c2CTimesheet.create({
        data: {
          companyId, consultantId: dto.consultantId, clientId: dto.clientId,
          periodStart, periodEnd, label, totalHours: dto.totalHours, notes: dto.notes,
        },
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
        const race = await this.prisma.client.c2CTimesheet.findUnique({
          where: { consultantId_clientId_periodStart_periodEnd: { consultantId: dto.consultantId, clientId: dto.clientId, periodStart, periodEnd } },
        });
        throw duplicateConflict(race!.id);
      }
      throw e;
    }

    await this.log(companyId, actorId, "Created", `timesheet ${timesheet.label} for ${dto.consultantId} @ ${dto.clientId}`);
    await this.logOverride(companyId, actorId, override, consultant.name, timesheet.label);
    return this.assertExists(companyId, timesheet.id);
  }

  async update(companyId: string, actorId: string, id: string, dto: UpdateC2CTimesheetDto, actorRole?: string) {
    const existing = await this.assertExists(companyId, id);
    assertUnlocked(existing.consultant.startDate, existing.periodEnd, actorRole);
    assertEditable(existing);
    if (dto.totalHours !== undefined && existing.entries.length > 0) {
      throw new BadRequestException("Total hours are auto-calculated from the daily breakdown — remove the daily entries first to set it manually.");
    }

    // Hours going down, or notes alone, leave what's on file no worse.
    const addsHours = dto.totalHours !== undefined && dto.totalHours > Number(existing.totalHours);
    const override = addsHours
      ? enforceJoiningRule(periodViolation(existing.consultant, existing, dto.totalHours!), actorRole, dto)
      : null;

    const timesheet = await this.prisma.client.c2CTimesheet.update({
      where: { id },
      data: {
        ...(dto.totalHours !== undefined ? { totalHours: dto.totalHours } : {}),
        ...(dto.notes !== undefined ? { notes: dto.notes } : {}),
      },
      include: TIMESHEET_INCLUDE,
    });
    await this.log(companyId, actorId, "Updated", `timesheet ${timesheet.id}`);
    await this.logOverride(companyId, actorId, override, existing.consultant.name, existing.label);
    return timesheet;
  }

  async remove(companyId: string, actorId: string, id: string, actorRole?: string) {
    const existing = await this.assertExists(companyId, id);
    assertUnlocked(existing.consultant.startDate, existing.periodEnd, actorRole);
    assertEditable(existing);
    await this.prisma.client.c2CTimesheet.delete({ where: { id } });
    await this.log(companyId, actorId, "Deleted", `timesheet ${existing.label} for ${existing.consultant.name} @ ${existing.client.name}`);
    return { deleted: true };
  }

  async submit(companyId: string, actorId: string, id: string, actorRole?: string) {
    const existing = await this.assertExists(companyId, id);
    assertUnlocked(existing.consultant.startDate, existing.periodEnd, actorRole);
    if (existing.status !== "DRAFT") throw new BadRequestException("Only draft timesheets can be submitted.");
    if (Number(existing.totalHours) <= 0) throw new BadRequestException("Enter total hours before submitting.");

    const timesheet = await this.prisma.client.c2CTimesheet.update({
      where: { id },
      data: { status: "SUBMITTED", submittedAt: new Date(), submittedById: actorId },
      include: TIMESHEET_INCLUDE,
    });
    await this.log(companyId, actorId, "Submitted", `timesheet ${timesheet.label} for ${timesheet.consultant.name} @ ${timesheet.client.name}`);
    return timesheet;
  }

  async approve(companyId: string, actorId: string, id: string, actorRole?: string) {
    const existing = await this.assertExists(companyId, id);
    assertUnlocked(existing.consultant.startDate, existing.periodEnd, actorRole);
    if (existing.status !== "SUBMITTED") throw new BadRequestException("Only submitted timesheets can be approved.");

    const timesheet = await this.prisma.client.c2CTimesheet.update({
      where: { id },
      data: { status: "APPROVED", approvedAt: new Date(), approvedById: actorId },
      include: TIMESHEET_INCLUDE,
    });
    await this.log(companyId, actorId, "Approved", `timesheet ${timesheet.label} for ${timesheet.consultant.name} @ ${timesheet.client.name}`);
    return timesheet;
  }

  async reject(companyId: string, actorId: string, id: string, dto: RejectC2CTimesheetDto, actorRole?: string) {
    const existing = await this.assertExists(companyId, id);
    assertUnlocked(existing.consultant.startDate, existing.periodEnd, actorRole);
    if (existing.status !== "SUBMITTED" && existing.status !== "APPROVED") {
      throw new BadRequestException("Only submitted or approved timesheets can be sent back to draft.");
    }

    const timesheet = await this.prisma.client.c2CTimesheet.update({
      where: { id },
      data: {
        status: "DRAFT",
        submittedAt: null, submittedById: null,
        approvedAt: null, approvedById: null,
        ...(dto.reason ? { notes: existing.notes ? `${existing.notes}\n\nReturned to draft: ${dto.reason}` : `Returned to draft: ${dto.reason}` } : {}),
      },
      include: TIMESHEET_INCLUDE,
    });
    await this.log(companyId, actorId, "Returned to draft", `timesheet ${timesheet.label} for ${timesheet.consultant.name} @ ${timesheet.client.name}`);
    return timesheet;
  }

  async addEntry(companyId: string, actorId: string, timesheetId: string, dto: CreateC2CTimesheetEntryDto, actorRole?: string) {
    const timesheet = await this.assertExists(companyId, timesheetId);
    assertUnlocked(timesheet.consultant.startDate, timesheet.periodEnd, actorRole);
    assertEditable(timesheet);
    const workDate = new Date(dto.workDate);
    this.assertWithinPeriod(workDate, timesheet);
    const override = enforceJoiningRule(workDateViolation(timesheet.consultant, workDate), actorRole, dto);

    await this.prisma.client.c2CTimesheetEntry.create({
      data: { timesheetId, workDate, hours: dto.hours, notes: dto.notes },
    });
    const updated = await this.recomputeTotal(timesheetId);
    await this.log(companyId, actorId, "Added", `${dto.hours}h entry to timesheet ${timesheet.label}`);
    await this.logOverride(companyId, actorId, override, timesheet.consultant.name, dto.workDate.slice(0, 10));
    return updated;
  }

  async updateEntry(companyId: string, actorId: string, timesheetId: string, entryId: string, dto: UpdateC2CTimesheetEntryDto, actorRole?: string) {
    const timesheet = await this.assertExists(companyId, timesheetId);
    assertUnlocked(timesheet.consultant.startDate, timesheet.periodEnd, actorRole);
    assertEditable(timesheet);
    const entry = await this.assertEntryExists(timesheetId, entryId);
    const workDate = dto.workDate ? new Date(dto.workDate) : undefined;
    if (workDate) this.assertWithinPeriod(workDate, timesheet);

    // An entry already on file can keep its date; moving it or adding hours can't dodge the rule.
    const newDate = workDate ?? entry.workDate;
    const keepsHistory = newDate.getTime() === entry.workDate.getTime() && (dto.hours === undefined || dto.hours <= Number(entry.hours));
    const override = keepsHistory ? null : enforceJoiningRule(workDateViolation(timesheet.consultant, newDate), actorRole, dto);

    await this.prisma.client.c2CTimesheetEntry.update({
      where: { id: entry.id },
      data: {
        ...(workDate ? { workDate } : {}),
        ...(dto.hours !== undefined ? { hours: dto.hours } : {}),
        ...(dto.notes !== undefined ? { notes: dto.notes } : {}),
      },
    });
    const updated = await this.recomputeTotal(timesheetId);
    await this.log(companyId, actorId, "Updated", `daily entry on timesheet ${timesheet.label}`);
    await this.logOverride(companyId, actorId, override, timesheet.consultant.name, newDate.toISOString().slice(0, 10));
    return updated;
  }

  async removeEntry(companyId: string, actorId: string, timesheetId: string, entryId: string, actorRole?: string) {
    const timesheet = await this.assertExists(companyId, timesheetId);
    assertUnlocked(timesheet.consultant.startDate, timesheet.periodEnd, actorRole);
    assertEditable(timesheet);
    await this.assertEntryExists(timesheetId, entryId);

    await this.prisma.client.c2CTimesheetEntry.delete({ where: { id: entryId } });
    const updated = await this.recomputeTotal(timesheetId);
    await this.log(companyId, actorId, "Removed", `daily entry from timesheet ${timesheet.label}`);
    return updated;
  }

  private async logOverride(companyId: string, actorId: string, reason: string | null, name: string, when: string) {
    if (reason) await this.log(companyId, actorId, "Joining date override", `${name}, ${when}: ${reason}`);
  }

  private assertWithinPeriod(workDate: Date, timesheet: Pick<C2CTimesheet, "periodStart" | "periodEnd" | "label">) {
    if (workDate < timesheet.periodStart || workDate > timesheet.periodEnd) {
      throw new BadRequestException(`Date must fall within ${timesheet.label}.`);
    }
  }

  private async recomputeTotal(timesheetId: string) {
    const entries = await this.prisma.client.c2CTimesheetEntry.findMany({ where: { timesheetId }, select: { hours: true } });
    const totalHours = entries.reduce((s, e) => s + Number(e.hours), 0);
    return this.prisma.client.c2CTimesheet.update({
      where: { id: timesheetId },
      data: { totalHours },
      include: TIMESHEET_INCLUDE,
    });
  }

  private async assertExists(companyId: string, id: string) {
    const record = await this.prisma.client.c2CTimesheet.findFirst({ where: { id, companyId }, include: TIMESHEET_INCLUDE });
    if (!record) throw new NotFoundException("Timesheet not found.");
    return record;
  }

  private async assertEntryExists(timesheetId: string, entryId: string) {
    const entry = await this.prisma.client.c2CTimesheetEntry.findFirst({ where: { id: entryId, timesheetId } });
    if (!entry) throw new NotFoundException("Timesheet entry not found.");
    return entry;
  }

  private async assertConsultant(companyId: string, consultantId: string) {
    const consultant = await this.prisma.client.c2CConsultant.findFirst({ where: { id: consultantId, companyId } });
    if (!consultant) throw new NotFoundException("C2C consultant not found.");
    return consultant;
  }

  private async assertClient(companyId: string, clientId: string) {
    const client = await this.prisma.client.c2CVendor.findFirst({ where: { id: clientId, companyId } });
    if (!client) throw new NotFoundException("Client not found.");
    return client;
  }

  private log(companyId: string, userId: string, action: string, details: string) {
    return this.auditService.log({ companyId, userId, action, module: "C2C Employees", details });
  }
}
