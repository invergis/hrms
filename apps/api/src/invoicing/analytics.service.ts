import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

const EMPLOYEE_SELECT = { id: true, name: true, initials: true, employeeCode: true, hourlyRate: true, status: true };
const VENDOR_SELECT = { id: true, name: true, vendorCode: true, billingCycle: true };

@Injectable()
export class InvoicingAnalyticsService {
  constructor(private prisma: PrismaService) {}

  /** Employees Dashboard — the primary ask: for every employee who has ever
   *  had a vendor assignment, their hours this month, current vendor(s), and
   *  most recent invoice. */
  async employeesDashboard(companyId: string) {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

    const assignments = await this.prisma.client.vendorAssignment.findMany({
      where: { companyId },
      include: { employee: { select: EMPLOYEE_SELECT }, vendor: { select: VENDOR_SELECT } },
      orderBy: { startDate: "desc" },
    });
    if (assignments.length === 0) return [];

    const employeeIds = [...new Set(assignments.map((a) => a.employeeId))];

    const [hoursThisMonth, lineItems] = await Promise.all([
      this.prisma.client.workHourEntry.groupBy({
        by: ["employeeId"],
        where: { companyId, employeeId: { in: employeeIds }, workDate: { gte: monthStart, lte: monthEnd } },
        _sum: { hours: true },
      }),
      this.prisma.client.invoiceLineItem.findMany({
        where: { employeeId: { in: employeeIds }, invoice: { companyId } },
        include: { invoice: { select: { id: true, invoiceNumber: true, invoiceDate: true, status: true, billingPeriodLabel: true } } },
        orderBy: { invoice: { invoiceDate: "desc" } },
      }),
    ]);

    const hoursByEmployee = new Map(hoursThisMonth.map((h) => [h.employeeId, Number(h._sum.hours ?? 0)]));
    const lastInvoiceByEmployee = new Map<string, (typeof lineItems)[number]["invoice"]>();
    for (const li of lineItems) {
      if (!lastInvoiceByEmployee.has(li.employeeId)) lastInvoiceByEmployee.set(li.employeeId, li.invoice);
    }

    const byEmployee = new Map<string, { employee: (typeof assignments)[number]["employee"]; vendors: (typeof assignments)[number]["vendor"][] }>();
    for (const a of assignments) {
      const bucket = byEmployee.get(a.employeeId) ?? { employee: a.employee, vendors: [] };
      if (a.endDate === null && !bucket.vendors.some((v) => v.id === a.vendor.id)) bucket.vendors.push(a.vendor);
      byEmployee.set(a.employeeId, bucket);
    }

    return [...byEmployee.values()].map((b) => ({
      employee: b.employee,
      currentVendors: b.vendors,
      hoursThisMonth: hoursByEmployee.get(b.employee.id) ?? 0,
      lastInvoice: lastInvoiceByEmployee.get(b.employee.id) ?? null,
    }));
  }

  /** Vendor View list summary — invoice status per vendor at a glance. */
  async vendorsDashboard(companyId: string) {
    const vendors = await this.prisma.client.vendor.findMany({
      where: { companyId },
      select: { ...VENDOR_SELECT, _count: { select: { vendorAssignments: { where: { endDate: null } } } } },
      orderBy: { name: "asc" },
    });
    if (vendors.length === 0) return [];

    const vendorIds = vendors.map((v) => v.id);
    const invoices = await this.prisma.client.invoice.findMany({
      where: { companyId, vendorId: { in: vendorIds } },
      select: { id: true, vendorId: true, invoiceNumber: true, invoiceDate: true, status: true, billingPeriodLabel: true, totalAmount: true },
      orderBy: { invoiceDate: "desc" },
    });
    const lastInvoiceByVendor = new Map<string, (typeof invoices)[number]>();
    for (const inv of invoices) {
      if (!lastInvoiceByVendor.has(inv.vendorId)) lastInvoiceByVendor.set(inv.vendorId, inv);
    }

    return vendors.map((v) => ({
      ...v,
      activeAssignments: v._count.vendorAssignments,
      lastInvoice: lastInvoiceByVendor.get(v.id) ?? null,
    }));
  }
}
