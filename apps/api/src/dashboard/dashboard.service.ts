import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { calcPayroll } from "@invergis/shared";
import { periodFor } from "../timesheets/timesheet-period";
import { buildChecklist, monthBounds } from "./operations-checklist";
import { refreshOverdue } from "../vendor-invoices/vendor-invoice.sync";
import { fromCents, isCancelledExpense, toCents } from "../common/cash-surplus";
import { cents, FINALIZED_PAYROLL, OPERATING_EXPENSE, payrollFigures } from "../payroll/payroll.calc";

// Ports the old app's renderSummary()/renderRank()/renderChart()/companyTotals()
// logic 1:1 — same bucketing (last 6 months), same profit/margin math — but
// computed in SQL-backed queries instead of iterating in-browser arrays.
export interface ModulePermission {
  module: string;
  canView: boolean;
  canEdit: boolean;
  canDelete: boolean;
}

@Injectable()
export class DashboardService {
  constructor(private prisma: PrismaService) {}

  /**
   * Figures are filtered to the modules the caller can actually see.
   *
   * Without this, DASHBOARD permission alone exposed company-wide payroll,
   * revenue and headcount to roles explicitly denied those modules — a
   * recruiter could read total payroll cost and profit.
   */
  async summary(companyId: string, permissions: ModulePermission[] = []) {
    const canSee = (module: string) =>
      // No permission list supplied means an internal call; return everything.
      permissions.length === 0 || permissions.some((p) => p.module === module && p.canView);

    const [employees, expenses, c2c, cash] = await Promise.all([
      this.prisma.client.employee.findMany({
        where: { companyId, deleted: "NONE" },
        include: { payrollRecords: { where: FINALIZED_PAYROLL }, revenueRecords: true },
      }),
      // Queried directly rather than via the employee include below — company
      // expenses (no employeeId) wouldn't be reachable through that relation.
      // Payroll's own rows are left out: payrollTotal already counts them.
      this.prisma.client.expenseRecord.findMany({ where: { companyId, ...OPERATING_EXPENSE }, select: { amount: true, approvalStatus: true } }),
      this.c2cRevenue(companyId),
      this.companyCashRecords(companyId),
    ]);

    let payrollTotal = 0, employerOwed = 0, w2Revenue = 0, w2Received = 0;
    const invoiceNumbers = new Set<string>();
    let activeCount = 0;

    for (const e of employees) {
      if (e.status === "ACTIVE") activeCount++;
      payrollTotal += e.payrollRecords.reduce((s, p) => s + Number(p.payrollExpense), 0);
      employerOwed += e.payrollRecords.reduce((s, p) => s + payrollFigures(p).employerBalance, 0);
      w2Revenue += e.revenueRecords.reduce((s, r) => s + Number(r.revenueAmount), 0);
      w2Received += e.revenueRecords.reduce((s, r) => s + Number(r.amountReceived), 0);
      e.revenueRecords.forEach((r) => invoiceNumbers.add(r.invoiceNumber));
    }
    c2c.forEach((r) => invoiceNumbers.add(r.invoiceNumber));
    const c2cRevenue = c2c.reduce((s, r) => s + r.revenue, 0);
    const c2cCost = c2c.reduce((s, r) => s + r.cost, 0);
    const revenueTotal = w2Revenue + c2cRevenue;
    // Revenue is booked when invoiced, so the invoice total is revenueTotal;
    // payments are what clients have actually paid against those invoices.
    const paymentsReceived = w2Received + c2c.reduce((s, r) => s + r.received, 0);
    const expenseTotal = expenses.reduce((s, x) => s + Number(x.amount), 0);
    // W2 cost is the payroll actually run; C2C cost is what's passed through
    // to each consultant's employer. Profit on C2C is the spread.
    const profitTotal = revenueTotal - payrollTotal - c2cCost - expenseTotal;

    // Taken from company-wide records rather than the employee loop above, so
    // it also covers C2C, and people no longer on the active list. C2C money
    // received counts, so the pass-through cost of earning it does too.
    const companyReceiptsCents = cash.receiptsCents;
    const companyExpensesCents = cash.payrollCents + toCents(c2cCost)
      + expenses.filter((x) => !isCancelledExpense(x.approvalStatus)).reduce((s, x) => s + toCents(x.amount), 0);

    const showEmployees = canSee("EMPLOYEES");
    const showPayroll = canSee("PAYROLL");
    const showExpenses = canSee("EXPENSES");
    const showRevenue = canSee("REVENUE");
    // Profit is derived from all three, so it's only meaningful — and only
    // safe — when the caller can see each of them.
    const showProfit = showPayroll && showExpenses && showRevenue;

    return {
      // null rather than 0: the UI hides a null card, where a zero would read
      // as "the company has no payroll", which is a different claim.
      employeeCount: showEmployees ? employees.length : null,
      activeEmployeeCount: showEmployees ? activeCount : null,
      payrollCost: showPayroll ? payrollTotal : null,
      // Already inside payrollCost and so inside profit: this is cash still to
      // go out, not a further cost.
      employerLiabilityOwed: showPayroll ? cents(employerOwed) : null,
      expenseCost: showExpenses ? expenseTotal : null,
      revenueTotal: showRevenue ? revenueTotal : null,
      w2Revenue: showRevenue ? w2Revenue : null,
      c2cRevenue: showRevenue ? c2cRevenue : null,
      c2cCost: showRevenue ? c2cCost : null,
      c2cMargin: showRevenue ? c2cRevenue - c2cCost : null,
      profitTotal: showProfit ? profitTotal : null,
      companyCashSurplus: showProfit ? fromCents(companyReceiptsCents - companyExpensesCents) : null,
      companyPaymentsReceived: showProfit ? fromCents(companyReceiptsCents) : null,
      companyExpenses: showProfit ? fromCents(companyExpensesCents) : null,
      marginPercent: showProfit && revenueTotal > 0 ? (profitTotal / revenueTotal) * 100 : null,
      invoiceTotal: showRevenue ? revenueTotal : null,
      invoiceCount: showRevenue ? invoiceNumbers.size : null,
      paymentsReceived: showRevenue ? paymentsReceived : null,
      outstanding: showRevenue ? Math.max(0, revenueTotal - paymentsReceived) : null,
    };
  }

  /** Money in and payroll out across the whole company. A deleted payment is
   *  gone from its table and an invoice has no voided state, so everything
   *  here stands. Manual revenue has no payment rows, only its own amount. */
  private async companyCashRecords(companyId: string) {
    const [payments, manualRevenue, payroll] = await Promise.all([
      this.prisma.client.vendorInvoicePayment.findMany({ where: { invoice: { companyId } }, select: { amount: true } }),
      this.prisma.client.revenueRecord.findMany({
        where: { companyId, vendorInvoiceLineId: null },
        select: { amountReceived: true },
      }),
      this.prisma.client.payrollRecord.findMany({
        where: { employee: { companyId }, ...FINALIZED_PAYROLL },
        select: { payrollExpense: true },
      }),
    ]);
    return {
      receiptsCents: payments.reduce((s, p) => s + toCents(p.amount), 0)
        + manualRevenue.reduce((s, r) => s + toCents(r.amountReceived), 0),
      payrollCents: payroll.reduce((s, p) => s + toCents(p.payrollExpense), 0),
    };
  }

  /** Last 6 months of payroll expense / revenue / net profit, bucketed by
   *  calendar month — same buckets as the old renderChart(). */
  async monthlyPerformance(companyId: string, permissions: ModulePermission[] = []) {
    const canSee = (m: string) => permissions.length === 0 || permissions.some((p) => p.module === m && p.canView);
    if (!canSee("PAYROLL") && !canSee("REVENUE")) return [];

    const [payroll, revenue, c2c, expenses] = await Promise.all([
      this.prisma.client.payrollRecord.findMany({
        where: { employee: { companyId }, ...FINALIZED_PAYROLL },
        select: { payrollDate: true, payrollExpense: true },
      }),
      this.prisma.client.revenueRecord.findMany({
        where: { companyId },
        select: { invoiceDate: true, revenueAmount: true },
      }),
      this.c2cRevenue(companyId),
      this.prisma.client.expenseRecord.findMany({
        where: { companyId, ...OPERATING_EXPENSE },
        select: { expenseDate: true, amount: true },
      }),
    ]);

    const buckets = new Map<string, { payroll: number; revenue: number; expense: number }>();
    const bucket = (d: Date) => {
      const key = d.toISOString().slice(0, 7);
      if (!buckets.has(key)) buckets.set(key, { payroll: 0, revenue: 0, expense: 0 });
      return buckets.get(key)!;
    };
    payroll.forEach((p) => (bucket(p.payrollDate).payroll += Number(p.payrollExpense)));
    revenue.forEach((r) => (bucket(r.invoiceDate).revenue += Number(r.revenueAmount)));
    // C2C pass-through cost lands in the month its revenue is invoiced.
    c2c.forEach((r) => (bucket(r.invoiceDate).expense += r.cost));
    expenses.forEach((x) => (bucket(x.expenseDate).expense += Number(x.amount)));

    const months = [...buckets.keys()].sort().slice(-6);
    return months.map((key) => {
      const d = buckets.get(key)!;
      const label = new Date(`${key}-01T00:00:00`).toLocaleDateString("en-US", { month: "short" });
      return {
        month: label,
        payroll: d.payroll,
        revenue: d.revenue,
        profit: d.revenue - d.payroll - d.expense,
      };
    });
  }

  /** This month's operations checklist, derived entirely from existing
   *  records. Items for modules the caller can't view are left out. */
  async operationsChecklist(companyId: string, permissions: ModulePermission[] = []) {
    const canSee = (m: string) => permissions.length === 0 || permissions.some((p) => p.module === m && p.canView);
    const now = new Date();
    const { start, end } = monthBounds(now);

    if (canSee("INVOICES")) await refreshOverdue(this.prisma.client, companyId);
    const [timesheets, payroll, invoices, expenses] = await Promise.all([
      canSee("TIMESHEETS") ? this.timesheetCoverage(companyId, now) : null,
      canSee("PAYROLL")
        ? this.prisma.client.payrollRecord.findMany({
            // Pay period overlaps the month, so a period straddling a month
            // boundary counts toward both months.
            where: { employee: { companyId }, periodStart: { lte: end }, periodEnd: { gte: start } },
            select: { employeeId: true, hours: true, status: true },
          })
        : null,
      canSee("INVOICES") ? this.invoiceProgress(companyId, start, end) : null,
      canSee("EXPENSES")
        ? this.prisma.client.expenseRecord.findMany({
            where: { companyId, ...OPERATING_EXPENSE, expenseDate: { gte: start, lte: end } },
            select: { approvalStatus: true },
          })
        : null,
    ]);

    return buildChecklist(now, {
      timesheets,
      payroll: payroll?.map((p) => ({ employeeId: p.employeeId, hours: Number(p.hours), status: p.status })) ?? null,
      invoices,
      expenses: expenses ?? null,
    });
  }

  /** How many active people have their timesheet in for the current
   *  month. Received = submitted or approved. */
  private async timesheetCoverage(companyId: string, now: Date) {
    const period = periodFor(now);
    const [employees, consultants, sheets] = await Promise.all([
      this.prisma.client.employee.findMany({ where: { companyId, status: "ACTIVE", deleted: "NONE" }, select: { id: true } }),
      this.prisma.client.c2CConsultant.findMany({ where: { companyId, status: "ACTIVE" }, select: { id: true } }),
      this.prisma.client.periodTimesheet.findMany({
        where: { companyId, periodStart: { gte: period.periodStart, lte: period.periodEnd } },
        select: { employeeId: true, consultantId: true, status: true },
      }),
    ]);
    const received = new Set<string>();
    const drafted = new Set<string>();
    for (const t of sheets) {
      const key = t.employeeId ? `W2:${t.employeeId}` : `C2C:${t.consultantId}`;
      (t.status === "SUBMITTED" || t.status === "APPROVED" ? received : drafted).add(key);
    }
    const active = [...employees.map((e) => `W2:${e.id}`), ...consultants.map((c) => `C2C:${c.id}`)];
    return {
      periodLabel: period.label,
      activePeople: active.length,
      received: active.filter((k) => received.has(k)).length,
      drafts: active.filter((k) => !received.has(k) && drafted.has(k)).length,
    };
  }

  /** C2C revenue records with the pass-through cost of each: billed hours ×
   *  the pay rate captured on the timesheet. Every C2C record comes from a
   *  vendor invoice line, which is what links it back to that timesheet. */
  private async c2cRevenue(companyId: string) {
    const rows = await this.prisma.client.revenueRecord.findMany({
      where: { companyId, consultantId: { not: null } },
      select: {
        invoiceDate: true, invoiceNumber: true, revenueAmount: true, amountReceived: true,
        vendorInvoiceLine: { select: { hours: true, timesheet: { select: { payRate: true } } } },
      },
    });
    return rows.map((r) => ({
      invoiceDate: r.invoiceDate,
      invoiceNumber: r.invoiceNumber,
      revenue: Number(r.revenueAmount),
      received: Number(r.amountReceived),
      cost: r.vendorInvoiceLine
        ? Math.round(Number(r.vendorInvoiceLine.hours) * Number(r.vendorInvoiceLine.timesheet.payRate) * 100) / 100
        : 0,
    }));
  }

  /** Invoicing for this month's approved timesheets, and overdue invoices
   *  company-wide. "Invoiced" means on an invoice that has been sent. */
  private async invoiceProgress(companyId: string, start: Date, end: Date) {
    const [approved, overdue] = await Promise.all([
      this.prisma.client.periodTimesheet.findMany({
        where: { companyId, status: "APPROVED", periodStart: { gte: start, lte: end } },
        select: { invoiceLine: { select: { invoice: { select: { status: true } } } } },
      }),
      this.prisma.client.vendorInvoice.findMany({
        where: { companyId, status: "OVERDUE" },
        select: { outstandingAmount: true },
      }),
    ]);
    const onInvoice = approved.filter((t) => t.invoiceLine);
    return {
      approvedTimesheets: approved.length,
      invoiced: onInvoice.filter((t) => t.invoiceLine!.invoice.status !== "DRAFT").length,
      inDraft: onInvoice.filter((t) => t.invoiceLine!.invoice.status === "DRAFT").length,
      overdueCount: overdue.length,
      overdueAmount: overdue.reduce((s, i) => s + Number(i.outstandingAmount), 0),
    };
  }

  /** Top 4 most profitable active employees — same ranking as renderRank(). */
  async topPerformers(companyId: string, permissions: ModulePermission[] = []) {
    // Names plus individual earnings — hidden unless the caller can see
    // employees and the money behind the figure.
    const canSee = (m: string) => permissions.length === 0 || permissions.some((p) => p.module === m && p.canView);
    if (!canSee("EMPLOYEES") || !canSee("REVENUE")) return [];

    const employees = await this.prisma.client.employee.findMany({
      where: { companyId, deleted: "NONE" },
      include: {
        payrollRecords: { where: FINALIZED_PAYROLL },
        expenseRecords: { where: OPERATING_EXPENSE },
        revenueRecords: true,
      },
    });

    const ranked = employees
      .map((e) => {
        const payrollCost = e.payrollRecords.reduce((s, p) => s + Number(p.payrollExpense), 0);
        const expenseCost = e.expenseRecords.reduce((s, x) => s + Number(x.amount), 0);
        const revenue = e.revenueRecords.reduce((s, r) => s + Number(r.revenueAmount), 0);
        const profit = revenue - payrollCost - expenseCost;
        const margin = revenue ? (profit / revenue) * 100 : 0;
        return { id: e.id, name: e.name, initials: e.initials, department: e.department, profit, margin, revenue };
      })
      .filter((x) => x.revenue > 0)
      .sort((a, b) => b.profit - a.profit)
      .slice(0, 4);

    return ranked;
  }
}
