import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../audit/audit.service";
import { CreateTimesheetDto, CreateTimesheetEntryDto, RejectTimesheetDto, UpdateTimesheetDto, UpdateTimesheetEntryDto } from "./dto/timesheet.dto";
import { parseTimesheetFile } from "./timesheet-parser";
import { resolveMonthPeriod } from "./timesheet-period.util";
import { Prisma, Timesheet, TimesheetSource } from "@prisma/client";

const EMPLOYEE_SELECT = { id: true, name: true, initials: true, employeeCode: true, hourlyRate: true, vendorRate: true };
const VENDOR_SELECT = { id: true, name: true, vendorCode: true };
const TIMESHEET_INCLUDE = {
  employee: { select: EMPLOYEE_SELECT },
  vendor: { select: VENDOR_SELECT },
  entries: { orderBy: { workDate: "asc" as const } },
};

function assertEditable(timesheet: Pick<Timesheet, "status">) {
  if (timesheet.status !== "DRAFT") {
    throw new ForbiddenException(`This timesheet is ${timesheet.status.toLowerCase()} and can no longer be edited.`);
  }
}

function duplicateConflict(existingId: string) {
  return new ConflictException({
    message: "A timesheet for this employee, vendor, and month already exists.",
    existingTimesheetId: existingId,
  });
}

@Injectable()
export class TimesheetsService {
  constructor(private prisma: PrismaService, private auditService: AuditService) {}

  async list(companyId: string, q: {
    employeeId?: string; vendorId?: string; vendorIds?: string[]; status?: string; periodStart?: string;
    page?: number; pageSize?: number;
  }) {
    const { page = 1, pageSize = 25 } = q;
    const where: Prisma.TimesheetWhereInput = {
      companyId,
      ...(q.employeeId ? { employeeId: q.employeeId } : {}),
      ...(q.vendorId ? { vendorId: q.vendorId } : {}),
      ...(q.vendorIds ? { vendorId: { in: q.vendorIds } } : {}),
      ...(q.status ? { status: q.status as any } : {}),
      ...(q.periodStart ? { periodStart: resolveMonthPeriod(q.periodStart).periodStart } : {}),
    };

    const [total, items] = await Promise.all([
      this.prisma.client.timesheet.count({ where }),
      this.prisma.client.timesheet.findMany({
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

  async create(companyId: string, actorId: string, dto: CreateTimesheetDto, source: TimesheetSource = "MANUAL") {
    await this.assertEmployee(companyId, dto.employeeId);
    await this.assertVendor(companyId, dto.vendorId);
    const { periodStart, periodEnd, label } = resolveMonthPeriod(dto.periodStart);

    const existing = await this.prisma.client.timesheet.findUnique({
      where: { employeeId_vendorId_periodStart_periodEnd: { employeeId: dto.employeeId, vendorId: dto.vendorId, periodStart, periodEnd } },
    });
    if (existing) throw duplicateConflict(existing.id);

    let timesheet: Timesheet;
    try {
      timesheet = await this.prisma.client.timesheet.create({
        data: {
          companyId, employeeId: dto.employeeId, vendorId: dto.vendorId,
          periodStart, periodEnd, label, totalHours: dto.totalHours, notes: dto.notes, source,
        },
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
        const race = await this.prisma.client.timesheet.findUnique({
          where: { employeeId_vendorId_periodStart_periodEnd: { employeeId: dto.employeeId, vendorId: dto.vendorId, periodStart, periodEnd } },
        });
        throw duplicateConflict(race!.id);
      }
      throw e;
    }

    await this.log(companyId, actorId, "Created", `timesheet ${timesheet.label} for ${dto.employeeId} @ ${dto.vendorId}`);
    return this.assertExists(companyId, timesheet.id);
  }

  async update(companyId: string, actorId: string, id: string, dto: UpdateTimesheetDto) {
    const existing = await this.assertExists(companyId, id);
    assertEditable(existing);
    if (dto.totalHours !== undefined && existing.entries.length > 0) {
      throw new BadRequestException("Total hours are auto-calculated from the daily breakdown — remove the daily entries first to set it manually.");
    }

    const timesheet = await this.prisma.client.timesheet.update({
      where: { id },
      data: {
        ...(dto.totalHours !== undefined ? { totalHours: dto.totalHours } : {}),
        ...(dto.notes !== undefined ? { notes: dto.notes } : {}),
      },
      include: TIMESHEET_INCLUDE,
    });
    await this.log(companyId, actorId, "Updated", `timesheet ${timesheet.id}`);
    return timesheet;
  }

  async remove(companyId: string, actorId: string, id: string) {
    const existing = await this.assertExists(companyId, id);
    assertEditable(existing);
    await this.prisma.client.timesheet.delete({ where: { id } });
    await this.log(companyId, actorId, "Deleted", `timesheet ${existing.label} for ${existing.employee.name} @ ${existing.vendor.name}`);
    return { deleted: true };
  }

  async submit(companyId: string, actorId: string, id: string) {
    const existing = await this.assertExists(companyId, id);
    if (existing.status !== "DRAFT") throw new BadRequestException("Only draft timesheets can be submitted.");
    if (Number(existing.totalHours) <= 0) throw new BadRequestException("Enter total hours before submitting.");

    const timesheet = await this.prisma.client.timesheet.update({
      where: { id },
      data: { status: "SUBMITTED", submittedAt: new Date(), submittedById: actorId },
      include: TIMESHEET_INCLUDE,
    });
    await this.log(companyId, actorId, "Submitted", `timesheet ${timesheet.label} for ${timesheet.employee.name} @ ${timesheet.vendor.name}`);
    return timesheet;
  }

  async approve(companyId: string, actorId: string, id: string) {
    const existing = await this.assertExists(companyId, id);
    if (existing.status !== "SUBMITTED") throw new BadRequestException("Only submitted timesheets can be approved.");

    const timesheet = await this.prisma.client.timesheet.update({
      where: { id },
      data: { status: "APPROVED", approvedAt: new Date(), approvedById: actorId },
      include: TIMESHEET_INCLUDE,
    });
    await this.log(companyId, actorId, "Approved", `timesheet ${timesheet.label} for ${timesheet.employee.name} @ ${timesheet.vendor.name}`);
    return timesheet;
  }

  async reject(companyId: string, actorId: string, id: string, dto: RejectTimesheetDto) {
    const existing = await this.assertExists(companyId, id);
    if (existing.status !== "SUBMITTED" && existing.status !== "APPROVED") {
      throw new BadRequestException("Only submitted or approved timesheets can be sent back to draft.");
    }

    const timesheet = await this.prisma.client.timesheet.update({
      where: { id },
      data: {
        status: "DRAFT",
        submittedAt: null, submittedById: null,
        approvedAt: null, approvedById: null,
        ...(dto.reason ? { notes: existing.notes ? `${existing.notes}\n\nReturned to draft: ${dto.reason}` : `Returned to draft: ${dto.reason}` } : {}),
      },
      include: TIMESHEET_INCLUDE,
    });
    await this.log(companyId, actorId, "Returned to draft", `timesheet ${timesheet.label} for ${timesheet.employee.name} @ ${timesheet.vendor.name}`);
    return timesheet;
  }

  async addEntry(companyId: string, actorId: string, timesheetId: string, dto: CreateTimesheetEntryDto) {
    const timesheet = await this.assertExists(companyId, timesheetId);
    assertEditable(timesheet);
    const workDate = new Date(dto.workDate);
    this.assertWithinPeriod(workDate, timesheet);

    await this.prisma.client.timesheetEntry.create({
      data: { timesheetId, workDate, hours: dto.hours, notes: dto.notes },
    });
    const updated = await this.recomputeTotal(timesheetId);
    await this.log(companyId, actorId, "Added", `${dto.hours}h entry to timesheet ${timesheet.label}`);
    return updated;
  }

  async updateEntry(companyId: string, actorId: string, timesheetId: string, entryId: string, dto: UpdateTimesheetEntryDto) {
    const timesheet = await this.assertExists(companyId, timesheetId);
    assertEditable(timesheet);
    const entry = await this.assertEntryExists(timesheetId, entryId);
    const workDate = dto.workDate ? new Date(dto.workDate) : undefined;
    if (workDate) this.assertWithinPeriod(workDate, timesheet);

    await this.prisma.client.timesheetEntry.update({
      where: { id: entry.id },
      data: {
        ...(workDate ? { workDate } : {}),
        ...(dto.hours !== undefined ? { hours: dto.hours } : {}),
        ...(dto.notes !== undefined ? { notes: dto.notes } : {}),
      },
    });
    const updated = await this.recomputeTotal(timesheetId);
    await this.log(companyId, actorId, "Updated", `daily entry on timesheet ${timesheet.label}`);
    return updated;
  }

  async removeEntry(companyId: string, actorId: string, timesheetId: string, entryId: string) {
    const timesheet = await this.assertExists(companyId, timesheetId);
    assertEditable(timesheet);
    await this.assertEntryExists(timesheetId, entryId);

    await this.prisma.client.timesheetEntry.delete({ where: { id: entryId } });
    const updated = await this.recomputeTotal(timesheetId);
    await this.log(companyId, actorId, "Removed", `daily entry from timesheet ${timesheet.label}`);
    return updated;
  }

  /** Parses an uploaded timesheet file and groups rows into monthly
   *  timesheets. Employee matched by code, email, or exact name; vendor by
   *  exact name. Rows for a tuple that already has a non-draft timesheet are
   *  reported as conflicts rather than silently dropped or erroring the
   *  whole import. */
  async importFile(companyId: string, actorId: string, buffer: Buffer) {
    const { rows, unmappedHeaders } = parseTimesheetFile(buffer);
    if (unmappedHeaders.length > 0) {
      throw new BadRequestException(
        `Couldn't find columns for: ${unmappedHeaders.join(", ")}. Expected Employee, Vendor, Date, and Hours columns.`,
      );
    }

    const [employees, vendors] = await Promise.all([
      this.prisma.client.employee.findMany({ where: { companyId }, select: { id: true, name: true, employeeCode: true, email: true } }),
      this.prisma.client.vendor.findMany({ where: { companyId }, select: { id: true, name: true } }),
    ]);
    const findEmployee = (identifier: string) => {
      const needle = identifier.trim().toLowerCase();
      return employees.find((e) =>
        e.employeeCode.toLowerCase() === needle || e.name.toLowerCase() === needle || e.email?.toLowerCase() === needle);
    };
    const findVendor = (name: string) => vendors.find((v) => v.name.toLowerCase() === name.trim().toLowerCase());

    const errors: { rowNumber: number; message: string }[] = [];
    type Group = { employeeId: string; vendorId: string; periodStart: Date; periodEnd: Date; label: string; rows: { workDate: Date; hours: number }[] };
    const groups = new Map<string, Group>();

    for (const row of rows) {
      const employee = findEmployee(row.employeeIdentifier);
      const vendor = findVendor(row.vendorName);
      if (!employee) { errors.push({ rowNumber: row.rowNumber, message: `Employee "${row.employeeIdentifier}" not found.` }); continue; }
      if (!vendor) { errors.push({ rowNumber: row.rowNumber, message: `Vendor "${row.vendorName}" not found.` }); continue; }
      if (!row.workDate) { errors.push({ rowNumber: row.rowNumber, message: "Missing or unreadable date." }); continue; }
      if (row.hours === null || row.hours <= 0) { errors.push({ rowNumber: row.rowNumber, message: "Missing or invalid hours." }); continue; }

      const { periodStart, periodEnd, label } = resolveMonthPeriod(row.workDate);
      const key = `${employee.id}|${vendor.id}|${periodStart.toISOString()}`;
      const group = groups.get(key) ?? { employeeId: employee.id, vendorId: vendor.id, periodStart, periodEnd, label, rows: [] };
      group.rows.push({ workDate: row.workDate, hours: row.hours });
      groups.set(key, group);
    }

    let createdTimesheets = 0;
    let updatedTimesheets = 0;
    const conflicts: string[] = [];

    for (const group of groups.values()) {
      let timesheet = await this.prisma.client.timesheet.findUnique({
        where: { employeeId_vendorId_periodStart_periodEnd: { employeeId: group.employeeId, vendorId: group.vendorId, periodStart: group.periodStart, periodEnd: group.periodEnd } },
      });
      if (timesheet && timesheet.status !== "DRAFT") {
        conflicts.push(`${group.label}: a ${timesheet.status.toLowerCase()} timesheet already exists for this employee/vendor — skipped ${group.rows.length} row(s).`);
        continue;
      }
      if (!timesheet) {
        timesheet = await this.prisma.client.timesheet.create({
          data: { companyId, employeeId: group.employeeId, vendorId: group.vendorId, periodStart: group.periodStart, periodEnd: group.periodEnd, label: group.label, totalHours: 0, source: "IMPORTED" },
        });
        createdTimesheets++;
      } else {
        updatedTimesheets++;
      }

      await this.prisma.client.timesheetEntry.createMany({
        data: group.rows.map((r) => ({ timesheetId: timesheet!.id, workDate: r.workDate, hours: r.hours })),
        skipDuplicates: true,
      });
      await this.recomputeTotal(timesheet.id);
    }

    await this.log(companyId, actorId, "Imported", `${createdTimesheets} new, ${updatedTimesheets} updated timesheet(s) (${errors.length} row errors, ${conflicts.length} conflicts)`);
    return { createdTimesheets, updatedTimesheets, errors, conflicts };
  }

  private assertWithinPeriod(workDate: Date, timesheet: Pick<Timesheet, "periodStart" | "periodEnd" | "label">) {
    if (workDate < timesheet.periodStart || workDate > timesheet.periodEnd) {
      throw new BadRequestException(`Date must fall within ${timesheet.label}.`);
    }
  }

  private async recomputeTotal(timesheetId: string) {
    const entries = await this.prisma.client.timesheetEntry.findMany({ where: { timesheetId }, select: { hours: true } });
    const totalHours = entries.reduce((s, e) => s + Number(e.hours), 0);
    return this.prisma.client.timesheet.update({
      where: { id: timesheetId },
      data: { totalHours },
      include: TIMESHEET_INCLUDE,
    });
  }

  private async assertExists(companyId: string, id: string) {
    const record = await this.prisma.client.timesheet.findFirst({ where: { id, companyId }, include: TIMESHEET_INCLUDE });
    if (!record) throw new NotFoundException("Timesheet not found.");
    return record;
  }

  private async assertEntryExists(timesheetId: string, entryId: string) {
    const entry = await this.prisma.client.timesheetEntry.findFirst({ where: { id: entryId, timesheetId } });
    if (!entry) throw new NotFoundException("Timesheet entry not found.");
    return entry;
  }

  private async assertEmployee(companyId: string, employeeId: string) {
    const employee = await this.prisma.client.employee.findFirst({ where: { id: employeeId, companyId } });
    if (!employee) throw new NotFoundException("Employee not found.");
    return employee;
  }

  private async assertVendor(companyId: string, vendorId: string) {
    const vendor = await this.prisma.client.vendor.findFirst({ where: { id: vendorId, companyId } });
    if (!vendor) throw new NotFoundException("Vendor not found.");
    return vendor;
  }

  private log(companyId: string, userId: string, action: string, details: string) {
    return this.auditService.log({ companyId, userId, action, module: "Employees", details });
  }
}
