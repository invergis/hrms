import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../audit/audit.service";
import { UpsertPayrollDto } from "./dto/payroll.dto";
import { Prisma } from "@prisma/client";
import { calcPayroll as calc } from "./payroll.calc";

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
  sort?: "newest" | "oldest" | "grossHigh" | "netHigh";
  page?: number;
  pageSize?: number;
}


@Injectable()
export class PayrollService {
  constructor(private prisma: PrismaService, private auditService: AuditService) {}

  async list(companyId: string, query: ListPayrollQuery) {
    const { search, department, employeeId, status, method, periodStart, periodEnd, sort = "newest", page = 1, pageSize = 10 } = query;

    const where: Prisma.PayrollRecordWhereInput = {
      employee: { companyId },
      ...(department ? { department } : {}),
      ...(employeeId ? { employeeId } : {}),
      ...(status ? { status: status as any } : {}),
      ...(method ? { method: method as any } : {}),
      ...(periodStart && periodEnd ? { periodStart: new Date(periodStart), periodEnd: new Date(periodEnd) } : {}),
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

  async findOne(companyId: string, id: string) {
    const record = await this.prisma.client.payrollRecord.findFirst({
      where: { id, employee: { companyId } },
      include: { employee: { select: { id: true, name: true, initials: true, department: true } } },
    });
    if (!record) throw new NotFoundException("Payroll record not found.");
    return { ...record, ...persistedTotals(record) };
  }

  async create(companyId: string, actorId: string, dto: UpsertPayrollDto) {
    await this.assertEmployeeInCompany(companyId, dto.employeeId);
    const calcVals = calc(normalizeNumbers(dto));
    const record = await this.prisma.client.payrollRecord.create({
      data: {
        payrollCode: dto.payrollCode || `PR-${Date.now().toString().slice(-6)}`,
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
    await this.assertExists(companyId, id);
    await this.assertEmployeeInCompany(companyId, dto.employeeId);
    const calcVals = calc(normalizeNumbers(dto));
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
    await this.auditService.log({ companyId, userId: actorId, action: "Updated", module: "Payroll", details: `Updated payroll ${record.payrollCode}` });
    return record;
  }

  async duplicate(companyId: string, actorId: string, id: string) {
    const original = await this.assertExists(companyId, id);
    const copy = await this.prisma.client.payrollRecord.create({
      data: {
        payrollCode: `PR-${Date.now().toString().slice(-6)}`,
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
