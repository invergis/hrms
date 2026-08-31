import { BadRequestException, ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../audit/audit.service";
import { GenerateC2CPaymentDto, UpdateC2CPaymentDto } from "./dto/payment.dto";
import { resolveMonthPeriod } from "../employees/timesheet-period.util";
import { Prisma } from "@prisma/client";

const CONSULTANT_SELECT = { id: true, name: true, initials: true, consultantCode: true, payRate: true };
const VENDOR_SELECT = { id: true, name: true, vendorCode: true, contactName: true, email: true };
const LINE_ITEM_INCLUDE = { consultant: { select: CONSULTANT_SELECT } };
const PAYMENT_INCLUDE = { vendor: { select: VENDOR_SELECT }, lineItems: { include: LINE_ITEM_INCLUDE } };

/** The third pipeline stage: pays the employer/W2 vendor for consultants'
 *  hours already billed to the client. Structurally identical to
 *  C2CInvoicesService.generate, but pulls from INVOICED (not APPROVED)
 *  timesheets that don't yet have a payment line item — a consultant's
 *  hours must be invoiced to the client before we pay their employer, and
 *  a timesheet's "already paid" state is simply whether a
 *  C2CPaymentLineItem references it (no extra status needed). */
@Injectable()
export class C2CPaymentsService {
  constructor(private prisma: PrismaService, private auditService: AuditService) {}

  async list(companyId: string, q: { vendorId?: string; status?: string; periodStart?: string; page?: number; pageSize?: number }) {
    const { page = 1, pageSize = 20 } = q;
    const where: Prisma.C2CPaymentWhereInput = {
      companyId,
      ...(q.vendorId ? { vendorId: q.vendorId } : {}),
      ...(q.status ? { status: q.status as any } : {}),
      ...(q.periodStart ? { periodStart: resolveMonthPeriod(q.periodStart).periodStart } : {}),
    };
    const [total, items] = await Promise.all([
      this.prisma.client.c2CPayment.count({ where }),
      this.prisma.client.c2CPayment.findMany({
        where, orderBy: { paymentDate: "desc" },
        skip: (page - 1) * pageSize, take: pageSize,
        include: PAYMENT_INCLUDE,
      }),
    ]);
    return { items, total, page, pageSize };
  }

  async findOne(companyId: string, id: string) {
    const payment = await this.prisma.client.c2CPayment.findFirst({ where: { id, companyId }, include: PAYMENT_INCLUDE });
    if (!payment) throw new NotFoundException("Payment not found.");
    return payment;
  }

  async generate(companyId: string, actorId: string, dto: GenerateC2CPaymentDto) {
    const vendor = await this.assertVendor(companyId, dto.vendorId);
    const { periodStart, periodEnd, label } = resolveMonthPeriod(dto.periodStart);

    const payable = await this.prisma.client.c2CTimesheet.findMany({
      where: {
        companyId, periodStart, periodEnd, status: "INVOICED",
        consultant: { employerVendorId: dto.vendorId },
        paymentLineItem: null,
      },
      include: { consultant: { select: CONSULTANT_SELECT } },
    });
    if (payable.length === 0) {
      throw new BadRequestException(`No invoiced-but-unpaid timesheets found for ${vendor.name} in ${label}.`);
    }

    const existing = await this.prisma.client.c2CPayment.findUnique({
      where: { vendorId_periodStart_periodEnd: { vendorId: dto.vendorId, periodStart, periodEnd } },
    });
    if (existing && existing.status !== "DRAFT") {
      throw new ConflictException(`The ${label} payment for ${vendor.name} has already been ${existing.status.toLowerCase()} — it can't be extended.`);
    }

    const lineItemsData = payable.map((ts) => {
      const rate = Number(ts.consultant.payRate ?? 0);
      const hoursWorked = Number(ts.totalHours);
      return { consultantId: ts.consultantId, timesheetId: ts.id, hoursWorked, rate, subtotal: hoursWorked * rate };
    });
    const addedAmount = lineItemsData.reduce((s, li) => s + li.subtotal, 0);

    const payment = await this.prisma.client.$transaction(async (tx) => {
      const pmt = existing
        ? await tx.c2CPayment.update({ where: { id: existing.id }, data: { totalAmount: { increment: addedAmount } } })
        : await tx.c2CPayment.create({
            data: {
              companyId, vendorId: dto.vendorId, periodStart, periodEnd,
              paymentNumber: await this.nextPaymentNumber(companyId),
              paymentDate: new Date(), totalAmount: addedAmount, status: "DRAFT",
            },
          });

      await tx.c2CPaymentLineItem.createMany({ data: lineItemsData.map((li) => ({ ...li, paymentId: pmt.id })) });

      return tx.c2CPayment.findUniqueOrThrow({ where: { id: pmt.id }, include: PAYMENT_INCLUDE });
    });

    await this.log(companyId, actorId, existing ? "Extended" : "Generated",
      `${existing ? "extended" : "generated"} ${existing ? "" : "draft "}payment ${payment.paymentNumber} for ${vendor.name} (${label}, ${payable.length} timesheet(s))`);
    return payment;
  }

  async update(companyId: string, actorId: string, id: string, dto: UpdateC2CPaymentDto) {
    const existing = await this.assertExists(companyId, id);

    if (dto.lineItems?.length) {
      await this.prisma.client.$transaction(
        dto.lineItems.map((li) =>
          this.prisma.client.c2CPaymentLineItem.update({
            where: { id: li.id },
            data: { hoursWorked: li.hoursWorked, rate: li.rate, subtotal: li.hoursWorked * li.rate },
          }),
        ),
      );
    }

    const lineItems = await this.prisma.client.c2CPaymentLineItem.findMany({ where: { paymentId: id } });
    const totalAmount = lineItems.reduce((s, li) => s + Number(li.subtotal), 0);

    const statusDates: Prisma.C2CPaymentUpdateInput = {};
    if (dto.status === "SENT" && existing.status !== "SENT") statusDates.sentDate = new Date();
    if (dto.status === "PAID" && existing.status !== "PAID") statusDates.paidDate = new Date();

    const payment = await this.prisma.client.c2CPayment.update({
      where: { id },
      data: {
        totalAmount,
        ...(dto.paymentNumber ? { paymentNumber: dto.paymentNumber } : {}),
        ...(dto.paymentDate ? { paymentDate: new Date(dto.paymentDate) } : {}),
        ...(dto.status ? { status: dto.status } : {}),
        ...(dto.notes !== undefined ? { notes: dto.notes } : {}),
        ...statusDates,
      },
      include: PAYMENT_INCLUDE,
    });
    await this.log(companyId, actorId, "Updated", `payment ${payment.paymentNumber}`);
    return payment;
  }

  /** Only draft payments can be deleted — sent/paid ones are financial
   *  history. Deleting simply removes the payment + line items; the
   *  underlying timesheets stay INVOICED and become payable again since
   *  the deleted line items no longer reference them. */
  async delete(companyId: string, actorId: string, id: string) {
    const existing = await this.assertExists(companyId, id);
    if (existing.status !== "DRAFT") {
      throw new BadRequestException("Only draft payments can be deleted. Sent or paid payments are kept as history.");
    }
    await this.prisma.client.c2CPayment.delete({ where: { id } });
    await this.log(companyId, actorId, "Deleted", `draft payment ${existing.paymentNumber}`);
    return { deleted: true };
  }

  async historyByConsultant(companyId: string, consultantId: string) {
    const lineItems = await this.prisma.client.c2CPaymentLineItem.findMany({
      where: { consultantId, payment: { companyId } },
      include: { payment: { include: { vendor: { select: VENDOR_SELECT } } } },
      orderBy: { payment: { paymentDate: "desc" } },
    });
    return lineItems.map((li) => ({
      paymentId: li.payment.id, paymentNumber: li.payment.paymentNumber, paymentDate: li.payment.paymentDate,
      periodStart: li.payment.periodStart, periodEnd: li.payment.periodEnd,
      status: li.payment.status, vendor: li.payment.vendor,
      hoursWorked: li.hoursWorked, rate: li.rate, subtotal: li.subtotal,
    }));
  }

  async historyByVendor(companyId: string, vendorId: string) {
    return this.prisma.client.c2CPayment.findMany({
      where: { companyId, vendorId },
      orderBy: { paymentDate: "desc" },
      include: PAYMENT_INCLUDE,
    });
  }

  private async nextPaymentNumber(companyId: string) {
    const count = await this.prisma.client.c2CPayment.count({ where: { companyId } });
    return `PMT-${1001 + count}`;
  }

  private async assertExists(companyId: string, id: string) {
    const record = await this.prisma.client.c2CPayment.findFirst({ where: { id, companyId } });
    if (!record) throw new NotFoundException("Payment not found.");
    return record;
  }

  private async assertVendor(companyId: string, vendorId: string) {
    const vendor = await this.prisma.client.vendor.findFirst({ where: { id: vendorId, companyId } });
    if (!vendor) throw new NotFoundException("Employer / W2 company (vendor) not found.");
    return vendor;
  }

  private log(companyId: string, userId: string, action: string, details: string) {
    return this.auditService.log({ companyId, userId, action, module: "C2C Employees", details });
  }
}
