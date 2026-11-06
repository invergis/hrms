import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../audit/audit.service";
import { UpsertReportDto } from "./dto/report.dto";
import { Prisma } from "@prisma/client";
import { FINALIZED_PAYROLL, OPERATING_EXPENSE, payrollFigures } from "../payroll/payroll.calc";

export interface ListReportsQuery {
  search?: string;
  type?: string;
  status?: string;
  sort?: "newest" | "oldest" | "alphabetical";
  page?: number;
  pageSize?: number;
}

export const REPORT_TYPES = [
  "Employee Report", "Payroll Report", "Expense Report", "Revenue Report", "Profit Report",
  "Department Report", "Client Report", "Project Report", "Monthly Report", "Quarterly Report",
  "Yearly Report", "Custom Date Range Report",
];

@Injectable()
export class ReportsService {
  constructor(private prisma: PrismaService, private auditService: AuditService) {}

  async list(companyId: string, query: ListReportsQuery) {
    const { search, type, status, sort = "newest", page = 1, pageSize = 10 } = query;

    const where: Prisma.ReportWhereInput = {
      companyId,
      ...(type ? { type } : {}),
      ...(status ? { status: status as any } : {}),
      ...(search
        ? { OR: [{ name: { contains: search, mode: "insensitive" } }, { reportCode: { contains: search, mode: "insensitive" } }] }
        : {}),
    };

    const orderBy: Prisma.ReportOrderByWithRelationInput =
      sort === "oldest" ? { generatedAt: "asc" } : sort === "alphabetical" ? { name: "asc" } : { generatedAt: "desc" };

    const [total, items] = await Promise.all([
      this.prisma.client.report.count({ where }),
      this.prisma.client.report.findMany({
        where,
        orderBy,
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: { generatedBy: { select: { id: true, name: true } }, employee: { select: { id: true, name: true } } },
      }),
    ]);

    return { items, total, page, pageSize };
  }

  /** Runs the report's filters against live data and returns the computed
   *  totals + matching records — the equivalent of the original app's
   *  computeReportTotals()/openReportView(). */
  async generate(companyId: string, filters: UpsertReportDto) {
    const dateFrom = filters.dateFrom ? new Date(filters.dateFrom) : undefined;
    const dateTo = filters.dateTo ? new Date(filters.dateTo) : undefined;

    const employeeWhere: Prisma.EmployeeWhereInput = {
      companyId,
      deleted: "NONE",
      ...(filters.department ? { department: filters.department } : {}),
      ...(filters.employeeId ? { id: filters.employeeId } : {}),
    };

    const dateRange = (field: string) =>
      dateFrom || dateTo ? { [field]: { ...(dateFrom ? { gte: dateFrom } : {}), ...(dateTo ? { lte: dateTo } : {}) } } : {};

    const [employees, payroll, expenses, revenue, c2cPayments] = await Promise.all([
      this.prisma.client.employee.findMany({ where: employeeWhere, select: { id: true, name: true, department: true, status: true, annualSalary: true } }),
      this.prisma.client.payrollRecord.findMany({
        where: { employee: employeeWhere, ...FINALIZED_PAYROLL, ...dateRange("payrollDate") },
        include: { employee: { select: { name: true } } },
      }),
      this.prisma.client.expenseRecord.findMany({
        where: {
          employee: employeeWhere,
          ...OPERATING_EXPENSE,
          ...(filters.expenseCategory ? { category: filters.expenseCategory } : {}),
          ...(filters.client ? { client: filters.client } : {}),
          ...(filters.project ? { project: filters.project } : {}),
          ...dateRange("expenseDate"),
        },
        include: { employee: { select: { name: true } } },
      }),
      this.prisma.client.revenueRecord.findMany({
        where: {
          employee: employeeWhere,
          ...(filters.client ? { client: filters.client } : {}),
          ...(filters.project ? { project: filters.project } : {}),
          ...(filters.revenueStatus ? { paymentStatus: filters.revenueStatus as any } : {}),
          ...dateRange("invoiceDate"),
        },
        include: { employee: { select: { name: true } } },
      }),
      // C2C payments are a separate domain (consultants, not Employee), so
      // they're reported alongside the W2 totals rather than folded into
      // totalCost/totalProfit — there's no corresponding C2C revenue in
      // this query to net them against.
      this.prisma.client.c2CPayment.findMany({
        where: {
          companyId,
          ...(filters.c2cPaymentStatus ? { status: filters.c2cPaymentStatus as any } : {}),
          ...dateRange("paymentDate"),
        },
        orderBy: { paymentDate: "desc" },
      }),
    ]);

    const payrollCost = payroll.reduce((s, p) => s + Number(p.payrollExpense), 0);
    const figures = payroll.map(payrollFigures);
    const employerLiability = figures.reduce((s, p) => s + p.employerLiability, 0);
    const employerLiabilityUnpaid = figures.reduce((s, p) => s + p.employerBalance, 0);
    const expenseCost = expenses.reduce((s, x) => s + Number(x.amount), 0);
    const totalRevenue = revenue.reduce((s, r) => s + Number(r.revenueAmount), 0);
    const totalCost = payrollCost + expenseCost;
    const totalProfit = totalRevenue - totalCost;
    const c2cPaymentTotal = c2cPayments.reduce((s, p) => s + Number(p.totalAmount), 0);

    return {
      totals: {
        totalRevenue,
        totalCost,
        totalProfit,
        payrollCost,
        employerLiability,
        employerLiabilityUnpaid,
        expenseCost,
        margin: totalRevenue ? (totalProfit / totalRevenue) * 100 : 0,
        employeeCount: employees.length,
        payrollCount: payroll.length,
        expenseCount: expenses.length,
        revenueCount: revenue.length,
        c2cPaymentCount: c2cPayments.length,
        c2cPaymentTotal,
      },
      grouped: this.groupResults(filters.groupBy, { payroll, expenses, revenue }),
      records: {
        employees,
        payroll: payroll.slice(0, 100),
        expenses: expenses.slice(0, 100),
        revenue: revenue.slice(0, 100),
        c2cPayments: c2cPayments.slice(0, 100),
      },
    };
  }

  /** Aggregates revenue/cost/profit by the chosen dimension, matching the
   *  original app's "Group by" options. */
  private groupResults(groupBy: string | undefined, data: { payroll: any[]; expenses: any[]; revenue: any[] }) {
    if (!groupBy || groupBy === "None") return [];

    const buckets = new Map<string, { key: string; revenue: number; cost: number; profit: number }>();
    const bucket = (key: string) => {
      const k = key || "Unassigned";
      if (!buckets.has(k)) buckets.set(k, { key: k, revenue: 0, cost: 0, profit: 0 });
      return buckets.get(k)!;
    };

    const keyFor = (rec: any, kind: "payroll" | "expense" | "revenue") => {
      switch (groupBy) {
        case "Department": return rec.department;
        case "Employee": return rec.employee?.name;
        case "Client": return rec.client;
        case "Project": return rec.project;
        case "Month": {
          const d = kind === "payroll" ? rec.payrollDate : kind === "expense" ? rec.expenseDate : rec.invoiceDate;
          return new Date(d).toISOString().slice(0, 7);
        }
        default: return "";
      }
    };

    data.payroll.forEach((p) => { bucket(keyFor(p, "payroll")).cost += Number(p.payrollExpense); });
    data.expenses.forEach((x) => { bucket(keyFor(x, "expense")).cost += Number(x.amount); });
    data.revenue.forEach((r) => { bucket(keyFor(r, "revenue")).revenue += Number(r.revenueAmount); });

    return [...buckets.values()].map((b) => ({ ...b, profit: b.revenue - b.cost })).sort((a, b) => b.profit - a.profit);
  }

  async findOne(companyId: string, id: string) {
    const report = await this.prisma.client.report.findFirst({
      where: { id, companyId },
      include: { generatedBy: { select: { id: true, name: true } }, employee: { select: { id: true, name: true } } },
    });
    if (!report) throw new NotFoundException("Report not found.");
    return report;
  }

  async create(companyId: string, actorId: string, dto: UpsertReportDto) {
    const report = await this.prisma.client.report.create({
      data: {
        companyId,
        reportCode: `RPT-${Date.now().toString().slice(-6)}`,
        name: dto.name || `${dto.type} — ${new Date().toLocaleDateString()}`,
        type: dto.type,
        generatedById: actorId,
        dateFrom: dto.dateFrom ? new Date(dto.dateFrom) : null,
        dateTo: dto.dateTo ? new Date(dto.dateTo) : null,
        department: dto.department,
        employeeId: dto.employeeId || null,
        client: dto.client,
        project: dto.project,
        payPeriod: dto.payPeriod,
        expenseCategory: dto.expenseCategory,
        revenueStatus: dto.revenueStatus,
        c2cPaymentStatus: dto.c2cPaymentStatus,
        groupBy: dto.groupBy,
        sortBy: dto.sortBy,
        includeCharts: dto.includeCharts ?? true,
        includeSummary: dto.includeSummary ?? true,
        includeDetailed: dto.includeDetailed ?? true,
        status: dto.status ?? "GENERATED",
      },
    });
    await this.auditService.log({ companyId, userId: actorId, action: "Generated", module: "Reports", details: `Generated report ${report.name}` });
    return report;
  }

  async delete(companyId: string, actorId: string, id: string) {
    const report = await this.findOne(companyId, id);
    await this.prisma.client.report.delete({ where: { id } });
    await this.auditService.log({ companyId, userId: actorId, action: "Deleted", module: "Reports", details: `Deleted report ${report.name}` });
    return { deleted: true };
  }

  /** CSV export of a saved report's underlying records. */
  async exportCsv(companyId: string, id: string) {
    const report = await this.findOne(companyId, id);
    const result = await this.generate(companyId, {
      type: report.type,
      dateFrom: report.dateFrom?.toISOString(),
      dateTo: report.dateTo?.toISOString(),
      department: report.department ?? undefined,
      employeeId: report.employeeId ?? undefined,
      client: report.client ?? undefined,
      project: report.project ?? undefined,
      expenseCategory: report.expenseCategory ?? undefined,
      revenueStatus: report.revenueStatus ?? undefined,
      c2cPaymentStatus: report.c2cPaymentStatus ?? undefined,
      groupBy: report.groupBy ?? undefined,
    });

    const lines: string[] = [];
    lines.push(`Report,${csvEscape(report.name)}`);
    lines.push(`Type,${csvEscape(report.type)}`);
    lines.push(`Generated,${report.generatedAt.toISOString()}`);
    lines.push("");
    lines.push("Metric,Value");
    lines.push(`Total revenue,${result.totals.totalRevenue}`);
    lines.push(`Total cost,${result.totals.totalCost}`);
    lines.push(`Total profit,${result.totals.totalProfit}`);
    lines.push(`Margin %,${result.totals.margin.toFixed(2)}`);
    lines.push(`Payroll cost,${result.totals.payrollCost}`);
    lines.push(`Employer payroll liability,${result.totals.employerLiability}`);
    lines.push(`Employer liability unpaid,${result.totals.employerLiabilityUnpaid}`);
    lines.push(`Other expenses,${result.totals.expenseCost}`);
    lines.push(`C2C payment count,${result.totals.c2cPaymentCount}`);
    lines.push(`C2C payment total,${result.totals.c2cPaymentTotal}`);

    if (result.grouped.length) {
      lines.push("");
      lines.push("Group,Revenue,Cost,Profit");
      result.grouped.forEach((g) => lines.push(`${csvEscape(g.key)},${g.revenue},${g.cost},${g.profit}`));
    }

    return { filename: `${report.reportCode}.csv`, csv: lines.join("\n") };
  }
}

function csvEscape(value: string) {
  if (value == null) return "";
  return /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}
