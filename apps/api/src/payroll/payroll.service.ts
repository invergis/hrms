import { Injectable, NotFoundException, BadRequestException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../audit/audit.service";
import { UpsertPayrollDto } from "./dto/payroll.dto";
import { Prisma } from "@prisma/client";
import { calcPayroll as calc } from "./payroll.calc";
import { payPeriodError } from "./pay-period";

/**
 * Reads the persisted gross/net/expense off a payroll record.
 *
 * These columns are written by create/update using calcPayroll on plain
 * numbers, so they are already correct. Recomputing here would mean doing
 * arithmetic on Prisma Decimal objects, where `+` performs string
 * concatenation rather than addition — the cause of a real bug where a $2,158
 * gross reported a $21,579,590 net.
 */
function persistedTotals(record: {
  grossPay: unknown; netPay: unknown; payrollExpense: unknown;
}) {
  return {
    gross: Number(record.grossPay),
    net: Number(record.netPay),
    expense: Number(record.payrollExpense),
  };
}

export interface ListPayrollQuery {
  search?: string;
  department?: string;
  employeeId?: string;
  status?: string;
  method?: string;
  periodStart?: string;
  periodEnd?: string;
  checkDate?: string;
  sort?: "newest" | "oldest" | "grossHigh" | "netHigh";
  page?: number;
  pageSize?: number;
}


@Injectable()
export class PayrollService {
  constructor(private prisma: PrismaService, private auditService: AuditService) {}

  async list(companyId: string, query: ListPayrollQuery) {
    const { search, department, employeeId, status, method, periodStart, periodEnd, checkDate, sort = "newest", page = 1, pageSize = 10 } = query;

    const where: Prisma.PayrollRecordWhereInput = {
      employee: { companyId },
      ...(department ? { department } : {}),
      ...(employeeId ? { employeeId } : {}),
      ...(status ? { status: status as any } : {}),
      ...(method ? { method: method as any } : {}),
      // Match on a day range rather than an exact timestamp: the filter sends
      // dates, but the stored values carry a time component, so equality
      // matched nothing.
      ...(periodStart && periodEnd
        ? {
            periodStart: { gte: new Date(`${periodStart}T00:00:00.000Z`) },
            periodEnd: { lte: new Date(`${periodEnd}T23:59:59.999Z`) },
          }
        : {}),
      ...(checkDate
        ? { payrollDate: { gte: new Date(`${checkDate}T00:00:00.000Z`), lte: new Date(`${checkDate}T23:59:59.999Z`) } }
        : {}),
      ...(search
        ? { OR: [{ payrollCode: { contains: search, mode: "insensitive" } }, { employee: { name: { contains: search, mode: "insensitive" } } }] }
        : {}),
    };

    const orderBy: Prisma.PayrollRecordOrderByWithRelationInput =
      sort === "oldest" ? { payrollDate: "asc" } : sort === "newest" ? { payrollDate: "desc" } : { payrollDate: "desc" };
    // grossHigh/netHigh are derived values, sorted in-memory below.

    const all = await this.prisma.client.payrollRecord.findMany({
      where,
      orderBy,
      include: { employee: { select: { id: true, name: true, initials: true } } },
    });

    let items = all.map((p) => ({ ...p, ...persistedTotals(p) }));
    if (sort === "grossHigh") items = items.sort((a, b) => b.gross - a.gross);
    if (sort === "netHigh") items = items.sort((a, b) => b.net - a.net);

    const total = items.length;
    const paged = items.slice((page - 1) * pageSize, page * pageSize);

    return { items: paged, total, page, pageSize };
  }

  async summary(companyId: string) {
    const records = await this.prisma.client.payrollRecord.findMany({ where: { employee: { companyId } } });
    const withCalc = records.map((p) => ({ ...p, ...persistedTotals(p) }));
    const totalGross = withCalc.reduce((s, p) => s + p.gross, 0);
    const totalNet = withCalc.reduce((s, p) => s + p.net, 0);
    const totalExpense = withCalc.reduce((s, p) => s + p.expense, 0);
    const uniqueEmployees = new Set(records.map((p) => p.employeeId)).size;
    const pending = records.filter((p) => p.status === "DRAFT" || p.status === "PENDING").length;
    const completed = records.filter((p) => p.status === "PAID").length;
    return { totalGross, totalNet, totalExpense, uniqueEmployees, pending, completed };
  }

  /**
   * Distinct pay periods that actually have records, newest first.
   *
   * Derived from the data rather than generated from a calendar, so the
   * dropdown only ever offers periods that will return something.
   */
  async periods(companyId: string) {
    const rows = await this.prisma.client.payrollRecord.findMany({
      where: { employee: { companyId } },
      select: { periodStart: true, periodEnd: true, status: true },
      orderBy: { periodStart: "desc" },
    });

    const byKey = new Map<string, {
      periodStart: Date; periodEnd: Date; count: number; pending: number;
    }>();

    for (const r of rows) {
      // Group by calendar date only. Grouping on the full timestamp produced a
      // separate dropdown entry for every record, because rows created at
      // different times of day carry different periodStart values.
      const key = `${r.periodStart.toISOString().slice(0, 10)}_${r.periodEnd.toISOString().slice(0, 10)}`;
      const entry = byKey.get(key) ?? {
        periodStart: r.periodStart, periodEnd: r.periodEnd, count: 0, pending: 0,
      };
      entry.count++;
      // Surfaced in the dropdown so a period still awaiting approval is
      // obvious without opening it.
      if (r.status === "PENDING" || r.status === "DRAFT") entry.pending++;
      byKey.set(key, entry);
    }

    return [...byKey.values()].map((p) => ({
      key: `${p.periodStart.toISOString().slice(0, 10)}_${p.periodEnd.toISOString().slice(0, 10)}`,
      periodStart: p.periodStart,
      periodEnd: p.periodEnd,
      count: p.count,
      pending: p.pending,
    }));
  }

  /**
   * Moves payroll from Pending or Draft to Paid.
   *
   * Only those two states can be approved: re-approving a Paid record would
   * silently rewrite history, and a Cancelled one should be reopened
   * deliberately rather than approved by accident.
   */
  async approve(companyId: string, actorId: string, ids: string[]) {
    if (!ids.length) {
      throw new BadRequestException("No payroll records were selected.");
    }

    const records = await this.prisma.client.payrollRecord.findMany({
      where: { id: { in: ids }, employee: { companyId } },
      include: { employee: { select: { name: true } } },
    });

    if (records.length !== ids.length) {
      throw new NotFoundException("One or more payroll records could not be found.");
    }

    const approvable = records.filter((r) => r.status === "PENDING" || r.status === "DRAFT");
    const skipped = records.filter((r) => r.status !== "PENDING" && r.status !== "DRAFT");

    if (approvable.length === 0) {
      throw new BadRequestException(
        `Nothing to approve — ${skipped.length} record(s) are already ${skipped[0]?.status.toLowerCase()}.`,
      );
    }

    // One transaction so a partial approval can't leave some of a pay run
    // marked paid and the rest pending.
    await this.prisma.client.$transaction(
      approvable.map((r) =>
        this.prisma.client.payrollRecord.update({
          where: { id: r.id },
          data: { status: "PAID" },
        }),
      ),
    );

    const total = approvable.reduce((sum, r) => sum + Number(r.netPay), 0);

    await this.auditService.log({
      companyId, userId: actorId, action: "Payroll approved", module: "Payroll",
      details:
        `${approvable.length} record(s) marked Paid, totalling ` +
        `$${total.toFixed(2)} net` +
        (skipped.length ? ` (${skipped.length} skipped — not pending)` : ""),
    });

    return {
      approved: approvable.length,
      skipped: skipped.length,
      totalNet: total,
      skippedCodes: skipped.map((r) => r.payrollCode),
    };
  }

  async findOne(companyId: string, id: string) {
    const record = await this.prisma.client.payrollRecord.findFirst({
      where: { id, employee: { companyId } },
      include: { employee: { select: { id: true, name: true, initials: true, department: true } } },
    });
    if (!record) throw new NotFoundException("Payroll record not found.");
    return { ...record, ...persistedTotals(record) };
  }

  async create(companyId: string, actorId: string, dto: UpsertPayrollDto) {
    assertValidPeriod(dto);
    await this.assertEmployeeInCompany(companyId, dto.employeeId);
    const calcVals = calc(normalizeNumbers(dto));
    const payrollCode = dto.payrollCode ||
      await this.generatePayrollCode(dto.employeeId, new Date(dto.payrollDate));
    const record = await this.prisma.client.payrollRecord.create({
      data: {
        payrollCode,
        employeeId: dto.employeeId,
        department: dto.department,
        periodStart: new Date(dto.periodStart),
        periodEnd: new Date(dto.periodEnd),
        payrollDate: new Date(dto.payrollDate),
        hours: dto.hours,
        overtimeHours: dto.overtimeHours ?? 0,
        rate: dto.rate,
        bonus: dto.bonus ?? 0,
        commission: dto.commission ?? 0,
        allowance: dto.allowance ?? 0,
        tax: dto.tax ?? 0,
        insurance: dto.insurance ?? 0,
        retirement: dto.retirement ?? 0,
        otherDeductions: dto.otherDeductions ?? 0,
        employerLiability: dto.employerLiability ?? 0,
        grossPay: calcVals.gross,
        netPay: calcVals.net,
        payrollExpense: calcVals.expense,
        method: dto.method,
        status: dto.status,
        checkNumber: dto.checkNumber,
        bankRef: dto.bankRef,
        notes: dto.notes,
      },
    });
    await this.auditService.log({ companyId, userId: actorId, action: "Created", module: "Payroll", details: `Created payroll ${record.payrollCode}` });
    return record;
  }

  async update(companyId: string, actorId: string, id: string, dto: UpsertPayrollDto) {
    assertValidPeriod(dto);
    const existing = await this.assertExists(companyId, id);
    await this.assertEmployeeInCompany(companyId, dto.employeeId);
    const nums = normalizeNumbers(dto);
    const calcVals = calc(nums);

    // gross = hours*rate is exact only when the record's gross actually came
    // from that multiplication. An imported record's rate is itself derived
    // (and rounded) from its exact uploaded gross, so re-deriving gross from
    // that rate on every save would silently round it — e.g. $81.02 -> $80.80
    // — even when the edit never touched hours or rate. Only re-derive gross
    // when one of its real inputs changed; otherwise keep the persisted
    // amount and shift net/expense by the same (zero, in the common case)
    // delta so they stay consistent with it.
    const EPS = 1e-6;
    const earningsUnchanged =
      Math.abs(nums.hours - Number(existing.hours)) < EPS &&
      Math.abs(nums.overtimeHours - Number(existing.overtimeHours)) < EPS &&
      Math.abs(nums.rate - Number(existing.rate)) < EPS;
    const gross = earningsUnchanged ? Number(existing.grossPay) : calcVals.gross;
    const grossDelta = gross - calcVals.gross;

    const record = await this.prisma.client.payrollRecord.update({
      where: { id },
      data: {
        employeeId: dto.employeeId,
        department: dto.department,
        periodStart: new Date(dto.periodStart),
        periodEnd: new Date(dto.periodEnd),
        payrollDate: new Date(dto.payrollDate),
        hours: dto.hours,
        overtimeHours: dto.overtimeHours ?? 0,
        rate: dto.rate,
        bonus: dto.bonus ?? 0,
        commission: dto.commission ?? 0,
        allowance: dto.allowance ?? 0,
        tax: dto.tax ?? 0,
        insurance: dto.insurance ?? 0,
        retirement: dto.retirement ?? 0,
        otherDeductions: dto.otherDeductions ?? 0,
        employerLiability: dto.employerLiability ?? 0,
        grossPay: gross,
        netPay: calcVals.net + grossDelta,
        payrollExpense: calcVals.expense + grossDelta,
        method: dto.method,
        status: dto.status,
        checkNumber: dto.checkNumber,
        bankRef: dto.bankRef,
        notes: dto.notes,
      },
    });
    await this.auditService.log({ companyId, userId: actorId, action: "Updated", module: "Payroll", details: `Updated payroll ${record.payrollCode}` });
    return record;
  }

  async duplicate(companyId: string, actorId: string, id: string) {
    const original = await this.assertExists(companyId, id);
    await this.assertEmployeeInCompany(companyId, original.employeeId);
    const payrollCode = await this.generatePayrollCode(original.employeeId, original.payrollDate);
    const copy = await this.prisma.client.payrollRecord.create({
      data: {
        payrollCode,
        employeeId: original.employeeId,
        department: original.department,
        periodStart: original.periodStart,
        periodEnd: original.periodEnd,
        payrollDate: original.payrollDate,
        hours: original.hours,
        overtimeHours: original.overtimeHours,
        rate: original.rate,
        bonus: original.bonus,
        commission: original.commission,
        allowance: original.allowance,
        tax: original.tax,
        insurance: original.insurance,
        retirement: original.retirement,
        otherDeductions: original.otherDeductions,
        employerLiability: original.employerLiability,
        grossPay: original.grossPay,
        netPay: original.netPay,
        payrollExpense: original.payrollExpense,
        method: original.method,
        status: "DRAFT",
        notes: original.notes,
      },
    });
    await this.auditService.log({ companyId, userId: actorId, action: "Duplicated", module: "Payroll", details: `Duplicated ${original.payrollCode} as ${copy.payrollCode}` });
    return copy;
  }

  async delete(companyId: string, actorId: string, id: string) {
    const record = await this.assertExists(companyId, id);
    await this.prisma.client.payrollRecord.delete({ where: { id } });
    await this.auditService.log({ companyId, userId: actorId, action: "Deleted", module: "Payroll", details: `Deleted payroll ${record.payrollCode}` });
    return { deleted: true };
  }

  private async assertExists(companyId: string, id: string) {
    const record = await this.prisma.client.payrollRecord.findFirst({ where: { id, employee: { companyId } } });
    if (!record) throw new NotFoundException("Payroll record not found.");
    return record;
  }

  private async assertEmployeeInCompany(companyId: string, employeeId: string) {
    const employee = await this.prisma.client.employee.findFirst({ where: { id: employeeId, companyId } });
    if (!employee) throw new NotFoundException("Employee not found.");
    return employee;
  }

  /**
   * Payroll IDs encode the pay month, e.g. PR-0826. Month/year come from UTC
   * getters since payrollDate is stored as UTC midnight — local getters would
   * roll the month back a day early in timezones ahead of UTC.
   */
  private async generatePayrollCode(employeeId: string, payrollDate: Date) {
    const mm = String(payrollDate.getUTCMonth() + 1).padStart(2, "0");
    const yy = String(payrollDate.getUTCFullYear()).slice(-2);
    const base = `PR-${mm}${yy}`;

    const existing = await this.prisma.client.payrollRecord.findMany({
      where: { employeeId, payrollCode: { startsWith: base } },
      select: { payrollCode: true },
    });
    if (existing.length === 0) return base;

    // A second run for the same employee in the same month (e.g. a correction
    // or a duplicated record) gets a -2, -3, ... suffix instead of colliding.
    const highest = existing.reduce((max, r) => {
      const suffix = r.payrollCode.slice(base.length);
      const n = suffix === "" ? 1 : /^-(\d+)$/.test(suffix) ? Number(suffix.slice(1)) : 1;
      return Math.max(max, n);
    }, 0);
    return `${base}-${highest + 1}`;
  }
}

function normalizeNumbers(dto: UpsertPayrollDto) {
  return {
    hours: dto.hours,
    overtimeHours: dto.overtimeHours ?? 0,
    rate: dto.rate,
    bonus: dto.bonus ?? 0,
    commission: dto.commission ?? 0,
    allowance: dto.allowance ?? 0,
    tax: dto.tax ?? 0,
    insurance: dto.insurance ?? 0,
    retirement: dto.retirement ?? 0,
    otherDeductions: dto.otherDeductions ?? 0,
    employerLiability: dto.employerLiability ?? 0,
  };
}

function assertValidPeriod(dto: UpsertPayrollDto) {
  const error = payPeriodError(new Date(dto.periodStart), new Date(dto.periodEnd));
  if (error) throw new BadRequestException(error);
}
