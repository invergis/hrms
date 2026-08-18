import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../audit/audit.service";
import { InvoicesService } from "./invoices.service";
import { TimesheetPeriod } from "@prisma/client";

function monthLabel(d: Date) {
  return d.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
}

/** First and last calendar day (UTC) of the month containing `d`. */
function monthBounds(d: Date) {
  const start = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));
  const end = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0));
  return { start, end };
}

function nextMonthBounds(periodEnd: Date) {
  const dayAfter = new Date(Date.UTC(periodEnd.getUTCFullYear(), periodEnd.getUTCMonth(), periodEnd.getUTCDate() + 1));
  return monthBounds(dayAfter);
}

@Injectable()
export class PeriodsService {
  constructor(
    private prisma: PrismaService,
    private auditService: AuditService,
    private invoices: InvoicesService,
  ) {}

  /** The single OPEN period for a company — hours can only be logged into
   *  this one. Created lazily for the current calendar month on first use. */
  async getOrCreateOpen(companyId: string): Promise<TimesheetPeriod> {
    const existing = await this.prisma.client.timesheetPeriod.findFirst({
      where: { companyId, status: "OPEN" },
    });
    if (existing) return existing;

    const { start, end } = monthBounds(new Date());
    return this.prisma.client.timesheetPeriod.create({
      data: { companyId, periodStart: start, periodEnd: end, label: monthLabel(start) },
    });
  }

  async current(companyId: string) {
    const period = await this.getOrCreateOpen(companyId);
    const entries = await this.prisma.client.timesheetEntry.findMany({
      where: { periodId: period.id },
      select: { hours: true, employeeId: true, vendorId: true },
    });
    return {
      ...period,
      stats: {
        totalHours: entries.reduce((s, e) => s + Number(e.hours), 0),
        employeeCount: new Set(entries.map((e) => e.employeeId)).size,
        vendorCount: new Set(entries.map((e) => e.vendorId)).size,
      },
    };
  }

  async list(companyId: string) {
    const periods = await this.prisma.client.timesheetPeriod.findMany({
      where: { companyId },
      orderBy: { periodStart: "desc" },
      include: { invoices: { select: { id: true, totalAmount: true } } },
    });
    return periods.map((p) => ({
      ...p,
      invoiceCount: p.invoices.length,
      invoiceTotal: p.invoices.reduce((s, i) => s + Number(i.totalAmount), 0),
      invoices: undefined,
    }));
  }

  /** Locks this period's hours, generates one draft invoice per vendor that
   *  has hours in it, and opens next month as the new current period. */
  async close(companyId: string, actorId: string, id: string) {
    const period = await this.prisma.client.timesheetPeriod.findFirst({ where: { id, companyId } });
    if (!period) throw new NotFoundException("Timesheet period not found.");
    if (period.status !== "OPEN") throw new BadRequestException("This period is already closed.");

    const vendorIds = await this.prisma.client.timesheetEntry.findMany({
      where: { periodId: period.id },
      select: { vendorId: true },
      distinct: ["vendorId"],
    });

    const closed = await this.prisma.client.timesheetPeriod.update({
      where: { id: period.id },
      data: { status: "CLOSED", closedAt: new Date(), closedById: actorId },
    });

    const generatedInvoices = [];
    for (const { vendorId } of vendorIds) {
      generatedInvoices.push(await this.invoices.generateForPeriod(companyId, actorId, vendorId, closed));
    }

    const { start, end } = nextMonthBounds(period.periodEnd);
    const nextPeriod = await this.prisma.client.timesheetPeriod.upsert({
      where: { companyId_periodStart_periodEnd: { companyId, periodStart: start, periodEnd: end } },
      update: {},
      create: { companyId, periodStart: start, periodEnd: end, label: monthLabel(start) },
    });

    await this.auditService.log({
      companyId, userId: actorId, action: "Closed", module: "Employees",
      details: `Closed timesheet period ${closed.label}, generated ${generatedInvoices.length} invoice(s)`,
    });

    return { period: closed, invoices: generatedInvoices, nextPeriod };
  }
}
