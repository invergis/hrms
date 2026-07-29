import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { calcPayroll } from "@invergis/shared";

// Ports the old app's renderSummary()/renderRank()/renderChart()/companyTotals()
// logic 1:1 — same bucketing (last 6 months), same profit/margin math — but
// computed in SQL-backed queries instead of iterating in-browser arrays.
@Injectable()
export class DashboardService {
  constructor(private prisma: PrismaService) {}

  async summary(companyId: string) {
    const employees = await this.prisma.client.employee.findMany({
      where: { companyId, deleted: "NONE" },
      include: { payrollRecords: true, expenseRecords: true, revenueRecords: true },
    });

    let payrollTotal = 0, expenseTotal = 0, revenueTotal = 0;
    let activeCount = 0;

    for (const e of employees) {
      if (e.status === "ACTIVE") activeCount++;
      payrollTotal += e.payrollRecords.reduce((s, p) => s + Number(p.payrollExpense), 0);
      expenseTotal += e.expenseRecords.reduce((s, x) => s + Number(x.amount), 0);
      revenueTotal += e.revenueRecords.reduce((s, r) => s + Number(r.revenueAmount), 0);
    }
    const profitTotal = revenueTotal - payrollTotal - expenseTotal;

    return {
      employeeCount: employees.length,
      activeEmployeeCount: activeCount,
      payrollCost: payrollTotal,
      expenseCost: expenseTotal,
      revenueTotal,
      profitTotal,
      marginPercent: revenueTotal ? (profitTotal / revenueTotal) * 100 : 0,
    };
  }

  /** Last 6 months of payroll expense / revenue / net profit, bucketed by
   *  calendar month — same buckets as the old renderChart(). */
  async monthlyPerformance(companyId: string) {
    const [payroll, revenue, expenses] = await Promise.all([
      this.prisma.client.payrollRecord.findMany({
        where: { employee: { companyId } },
        select: { payrollDate: true, payrollExpense: true },
      }),
      this.prisma.client.revenueRecord.findMany({
        where: { employee: { companyId } },
        select: { invoiceDate: true, revenueAmount: true },
      }),
      this.prisma.client.expenseRecord.findMany({
        where: { employee: { companyId } },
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

  /** Top 4 most profitable active employees — same ranking as renderRank(). */
  async topPerformers(companyId: string) {
    const employees = await this.prisma.client.employee.findMany({
      where: { companyId, deleted: "NONE" },
      include: { payrollRecords: true, expenseRecords: true, revenueRecords: true },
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
