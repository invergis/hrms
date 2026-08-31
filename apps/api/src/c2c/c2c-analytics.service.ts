import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { Prisma } from "@prisma/client";

export interface C2CDashboardFilters {
  clientId?: string;
  employerVendorId?: string;
  project?: string;
  status?: string;
  dateFrom?: string;
  dateTo?: string;
}

@Injectable()
export class C2CAnalyticsService {
  constructor(private prisma: PrismaService) {}

  /** Total C2C Consultants / Active C2C / Total Billable Hours / Client
   *  Revenue / C2C Cost / Gross Profit for the C2C dashboard cards.
   *
   *  Hours/Revenue/Cost are all tied to the same filtered set of
   *  timesheets (by period date range), so the three numbers can never
   *  drift out of sync with each other — mirrors how BenchAnalyticsService
   *  loads everything up front rather than issuing separate aggregate
   *  queries per card. */
  async dashboard(companyId: string, filters: C2CDashboardFilters) {
    const consultantWhere: Prisma.C2CConsultantWhereInput = {
      companyId,
      ...(filters.clientId ? { clientId: filters.clientId } : {}),
      ...(filters.employerVendorId ? { employerVendorId: filters.employerVendorId } : {}),
      ...(filters.project ? { project: filters.project } : {}),
      ...(filters.status ? { status: filters.status as any } : {}),
    };
    const consultants = await this.prisma.client.c2CConsultant.findMany({
      where: consultantWhere,
      select: { id: true, status: true },
    });
    const consultantIds = consultants.map((c) => c.id);

    const dateFrom = filters.dateFrom ? new Date(filters.dateFrom) : undefined;
    const dateTo = filters.dateTo ? new Date(filters.dateTo) : undefined;
    const timesheets = await this.prisma.client.c2CTimesheet.findMany({
      where: {
        companyId,
        consultantId: { in: consultantIds },
        ...(dateFrom || dateTo ? { periodStart: { ...(dateFrom ? { gte: dateFrom } : {}), ...(dateTo ? { lte: dateTo } : {}) } } : {}),
      },
      select: { id: true, totalHours: true },
    });
    const timesheetIds = timesheets.map((t) => t.id);

    const [invoiceLineItems, paymentLineItems] = await Promise.all([
      this.prisma.client.c2CInvoiceLineItem.findMany({ where: { timesheetId: { in: timesheetIds } }, select: { subtotal: true } }),
      this.prisma.client.c2CPaymentLineItem.findMany({ where: { timesheetId: { in: timesheetIds } }, select: { subtotal: true } }),
    ]);

    const totalBillableHours = timesheets.reduce((s, t) => s + Number(t.totalHours), 0);
    const clientRevenue = invoiceLineItems.reduce((s, li) => s + Number(li.subtotal), 0);
    const c2cCost = paymentLineItems.reduce((s, li) => s + Number(li.subtotal), 0);

    return {
      totalConsultants: consultants.length,
      activeConsultants: consultants.filter((c) => c.status === "ACTIVE").length,
      totalBillableHours,
      clientRevenue,
      c2cCost,
      grossProfit: clientRevenue - c2cCost,
    };
  }
}
