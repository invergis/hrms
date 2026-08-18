import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../audit/audit.service";
import { PeriodsService } from "./periods.service";
import { UpsertTimesheetEntryDto } from "./dto/timesheet.dto";
import { parseTimesheetFile } from "./timesheet-parser";
import { Prisma, TimesheetPeriod, TimesheetSource } from "@prisma/client";

const EMPLOYEE_SELECT = { id: true, name: true, initials: true, employeeCode: true };
const VENDOR_SELECT = { id: true, name: true, vendorCode: true };
const PERIOD_SELECT = { id: true, label: true, periodStart: true, periodEnd: true, status: true };

function assertWithinPeriod(workDate: Date, period: TimesheetPeriod) {
  if (workDate < period.periodStart || workDate > period.periodEnd) {
    throw new BadRequestException(
      `Date must fall within the open timesheet period, ${period.label} (${period.periodStart.toISOString().slice(0, 10)} – ${period.periodEnd.toISOString().slice(0, 10)}).`,
    );
  }
}

@Injectable()
export class TimesheetsService {
  constructor(private prisma: PrismaService, private auditService: AuditService, private periods: PeriodsService) {}

  async list(companyId: string, q: {
    employeeId?: string; vendorId?: string; dateFrom?: string; dateTo?: string;
    unbilledOnly?: boolean; page?: number; pageSize?: number;
  }) {
    const { page = 1, pageSize = 25 } = q;
    const where: Prisma.TimesheetEntryWhereInput = {
      companyId,
      ...(q.employeeId ? { employeeId: q.employeeId } : {}),
      ...(q.vendorId ? { vendorId: q.vendorId } : {}),
      ...(q.unbilledOnly ? { invoiceLineItemId: null } : {}),
      ...(q.dateFrom || q.dateTo ? {
        workDate: {
          ...(q.dateFrom ? { gte: new Date(q.dateFrom) } : {}),
          ...(q.dateTo ? { lte: new Date(q.dateTo) } : {}),
        },
      } : {}),
    };

    const [total, items] = await Promise.all([
      this.prisma.client.timesheetEntry.count({ where }),
      this.prisma.client.timesheetEntry.findMany({
        where,
        orderBy: { workDate: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: { employee: { select: EMPLOYEE_SELECT }, vendor: { select: VENDOR_SELECT }, period: { select: PERIOD_SELECT } },
      }),
    ]);
    return { items, total, page, pageSize };
  }

  async create(companyId: string, actorId: string, dto: UpsertTimesheetEntryDto) {
    await this.assertEmployee(companyId, dto.employeeId);
    await this.assertVendor(companyId, dto.vendorId);
    const period = await this.periods.getOrCreateOpen(companyId);
    const workDate = new Date(dto.workDate);
    assertWithinPeriod(workDate, period);

    const entry = await this.prisma.client.timesheetEntry.create({
      data: {
        companyId,
        periodId: period.id,
        employeeId: dto.employeeId,
        vendorId: dto.vendorId,
        workDate,
        hours: dto.hours,
        source: dto.source ?? "MANUAL",
        notes: dto.notes,
      },
      include: { employee: { select: EMPLOYEE_SELECT }, vendor: { select: VENDOR_SELECT }, period: { select: PERIOD_SELECT } },
    });
    await this.log(companyId, actorId, "Created", `${entry.hours}h for ${entry.employee.name} @ ${entry.vendor.name}`);
    return entry;
  }

  async update(companyId: string, actorId: string, id: string, dto: Partial<UpsertTimesheetEntryDto>) {
    const existing = await this.assertExists(companyId, id);
    this.assertEditable(existing);

    const workDate = dto.workDate ? new Date(dto.workDate) : undefined;
    if (workDate) assertWithinPeriod(workDate, existing.period);

    const entry = await this.prisma.client.timesheetEntry.update({
      where: { id },
      data: {
        ...(workDate ? { workDate } : {}),
        ...(dto.hours !== undefined ? { hours: dto.hours } : {}),
        ...(dto.notes !== undefined ? { notes: dto.notes } : {}),
      },
      include: { employee: { select: EMPLOYEE_SELECT }, vendor: { select: VENDOR_SELECT }, period: { select: PERIOD_SELECT } },
    });
    await this.log(companyId, actorId, "Updated", `timesheet entry ${entry.id}`);
    return entry;
  }

  async delete(companyId: string, actorId: string, id: string) {
    const existing = await this.assertExists(companyId, id);
    this.assertEditable(existing);
    await this.prisma.client.timesheetEntry.delete({ where: { id } });
    await this.log(companyId, actorId, "Deleted", `timesheet entry ${existing.id}`);
    return { deleted: true };
  }

  private assertEditable(entry: { invoiceLineItemId: string | null; period: TimesheetPeriod }) {
    if (entry.period.status === "CLOSED") {
      throw new BadRequestException(`The ${entry.period.label} timesheet period has been closed and approved — it can no longer be edited.`);
    }
    if (entry.invoiceLineItemId) {
      throw new BadRequestException("This entry has already been billed on an invoice and can't be edited.");
    }
  }

  /** Parses an uploaded timesheet file and bulk-creates entries. Employee is
   *  matched by code, email, or exact name; vendor by exact name. Rows that
   *  can't be matched are reported back rather than silently dropped. */
  async importFile(companyId: string, actorId: string, buffer: Buffer) {
    const { rows, unmappedHeaders } = parseTimesheetFile(buffer);
    if (unmappedHeaders.length > 0) {
      throw new BadRequestException(
        `Couldn't find columns for: ${unmappedHeaders.join(", ")}. Expected Employee, Vendor, Date, and Hours columns.`,
      );
    }

    const [employees, vendors, period] = await Promise.all([
      this.prisma.client.employee.findMany({ where: { companyId }, select: { id: true, name: true, employeeCode: true, email: true } }),
      this.prisma.client.vendor.findMany({ where: { companyId }, select: { id: true, name: true } }),
      this.periods.getOrCreateOpen(companyId),
    ]);
    const findEmployee = (identifier: string) => {
      const needle = identifier.trim().toLowerCase();
      return employees.find((e) =>
        e.employeeCode.toLowerCase() === needle || e.name.toLowerCase() === needle || e.email?.toLowerCase() === needle);
    };
    const findVendor = (name: string) => vendors.find((v) => v.name.toLowerCase() === name.trim().toLowerCase());

    const created: string[] = [];
    const errors: { rowNumber: number; message: string }[] = [];

    for (const row of rows) {
      const employee = findEmployee(row.employeeIdentifier);
      const vendor = findVendor(row.vendorName);
      if (!employee) { errors.push({ rowNumber: row.rowNumber, message: `Employee "${row.employeeIdentifier}" not found.` }); continue; }
      if (!vendor) { errors.push({ rowNumber: row.rowNumber, message: `Vendor "${row.vendorName}" not found.` }); continue; }
      if (!row.workDate) { errors.push({ rowNumber: row.rowNumber, message: "Missing or unreadable date." }); continue; }
      if (row.hours === null || row.hours <= 0) { errors.push({ rowNumber: row.rowNumber, message: "Missing or invalid hours." }); continue; }
      if (row.workDate < period.periodStart || row.workDate > period.periodEnd) {
        errors.push({ rowNumber: row.rowNumber, message: `Date falls outside the open timesheet period (${period.label}).` });
        continue;
      }

      const entry = await this.prisma.client.timesheetEntry.create({
        data: {
          companyId, periodId: period.id, employeeId: employee.id, vendorId: vendor.id,
          workDate: row.workDate, hours: row.hours, source: TimesheetSource.IMPORTED,
        },
      });
      created.push(entry.id);
    }

    await this.log(companyId, actorId, "Imported", `${created.length} timesheet entries (${errors.length} row errors)`);
    return { createdCount: created.length, errors };
  }

  private async assertExists(companyId: string, id: string) {
    const record = await this.prisma.client.timesheetEntry.findFirst({ where: { id, companyId }, include: { period: true } });
    if (!record) throw new NotFoundException("Timesheet entry not found.");
    return record;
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
