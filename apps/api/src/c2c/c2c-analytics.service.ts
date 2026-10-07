import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { Prisma } from "@prisma/client";

export interface C2CDashboardFilters {
  clientId?: string;
  employerName?: string;
  project?: string;
  status?: string;
  dateFrom?: string;
  dateTo?: string;
}

@Injectable()
export class C2CAnalyticsService {
  constructor(private prisma: PrismaService) {}

  /** Total C2C Consultants / Active C2C / Client Revenue / C2C Cost / Gross
   *  Profit / Pending Payment for the C2C dashboard cards.
   *
   *  Mirrors how BenchAnalyticsService loads everything up front rather
   *  than issuing separate aggregate queries per card. */
  async dashboard(companyId: string, filters: C2CDashboardFilters) {
    const consultantWhere: Prisma.C2CConsultantWhereInput = {
      companyId,
      ...(filters.clientId ? { clientId: filters.clientId } : {}),
      ...(filters.employerName ? { employerName: filters.employerName } : {}),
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
      select: { id: true },
    });
    const timesheetIds = timesheets.map((t) => t.id);

    // Client revenue comes from vendor invoices (their RevenueRecords), dated
    // by invoice date; C2C cost from payments to employers, tied to the
    // filtered timesheets.
    const [revenueRecords, paymentLineItems] = await Promise.all([
      this.prisma.client.revenueRecord.findMany({
        where: {
          companyId,
          consultantId: { in: consultantIds },
          ...(dateFrom || dateTo ? { invoiceDate: { ...(dateFrom ? { gte: dateFrom } : {}), ...(dateTo ? { lte: dateTo } : {}) } } : {}),
        },
        select: { revenueAmount: true, amountReceived: true },
      }),
      this.prisma.client.c2CPaymentLineItem.findMany({
        where: { timesheetId: { in: timesheetIds } },
        select: { subtotal: true, payment: { select: { status: true } } },
      }),
    ]);

    const clientRevenue = revenueRecords.reduce((s, r) => s + Number(r.revenueAmount), 0);
    const c2cCost = paymentLineItems.reduce((s, li) => s + Number(li.subtotal), 0);
    // Actually collected from the client vs. money owed to employer vendors
    // that hasn't gone out yet (payment still Draft or Sent) and money that
    // has (payment marked Paid).
    const receivedPayment = revenueRecords.reduce((s, r) => s + Number(r.amountReceived), 0);
    const sentPayment = paymentLineItems
      .filter((li) => li.payment.status === "PAID")
      .reduce((s, li) => s + Number(li.subtotal), 0);
    const pendingPayment = paymentLineItems
      .filter((li) => li.payment.status !== "PAID")
      .reduce((s, li) => s + Number(li.subtotal), 0);

    return {
      totalConsultants: consultants.length,
      activeConsultants: consultants.filter((c) => c.status === "ACTIVE").length,
      clientRevenue,
      c2cCost,
      grossProfit: clientRevenue - c2cCost,
      receivedPayment,
      sentPayment,
      pendingPayment,
    };
  }
}
