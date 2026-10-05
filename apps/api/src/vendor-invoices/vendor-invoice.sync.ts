// Keeps a vendor invoice's stored figures and its mirrored RevenueRecords in
// step with its payments. Every write that touches an invoice's money ends by
// calling recomputeInvoice inside the same transaction, so the invoice, its
// payments and its revenue records can never disagree.
//
// Shared with RevenueService and the dashboard, which call refreshOverdue
// before reading so an invoice past its due date shows as overdue everywhere.

import { Prisma, PrismaClient } from "@prisma/client";
import { invoiceStatus, invoiceTotals, revenueShares, revenueStatusFor } from "./vendor-invoice.calc";

type Tx = Prisma.TransactionClient;

const todayUtc = () => {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
};

export async function recomputeInvoice(tx: Tx, invoiceId: string, today = todayUtc()) {
  const invoice = await tx.vendorInvoice.findUniqueOrThrow({
    where: { id: invoiceId },
    include: {
      lines: { orderBy: { createdAt: "asc" }, include: { revenueRecord: { select: { id: true } } } },
      payments: { orderBy: [{ paymentDate: "desc" }, { createdAt: "desc" }] },
    },
  });

  const received = invoice.payments.reduce((s, p) => s + Number(p.amount), 0);
  const totals = invoiceTotals({
    subtotal: Number(invoice.subtotal),
    taxAmount: Number(invoice.taxAmount),
    discount: Number(invoice.discount),
    amountReceived: received,
  });
  const status = invoiceStatus({
    sent: invoice.sentAt !== null, totalAmount: totals.totalAmount, amountReceived: received,
    dueDate: invoice.dueDate, today,
  });
  const latest = invoice.payments[0];

  await tx.vendorInvoice.update({
    where: { id: invoiceId },
    data: { ...totals, status, paidAt: status === "PAID" ? latest?.paymentDate ?? new Date() : null },
  });

  const shares = revenueShares(
    invoice.lines.map((l) => Number(l.lineAmount)),
    {
      taxAmount: Number(invoice.taxAmount), discount: Number(invoice.discount),
      amountReceived: totals.amountReceived, outstandingAmount: totals.outstandingAmount,
    },
  );
  await Promise.all(invoice.lines.map((line, i) => line.revenueRecord && tx.revenueRecord.update({
    where: { id: line.revenueRecord.id },
    data: {
      ...shares[i],
      invoiceNumber: invoice.invoiceNumber,
      invoiceDate: invoice.issueDate,
      dueDate: invoice.dueDate,
      paymentStatus: revenueStatusFor(status),
      receivedDate: latest?.paymentDate ?? null,
      ...(latest ? { paymentMethod: latest.method } : {}),
    },
  })));

  return status;
}

/** Marks sent invoices whose due date has passed as overdue (and their
 *  revenue records with them). Cheap when there's nothing to change. */
export async function refreshOverdue(prisma: PrismaClient, companyId: string) {
  const today = todayUtc();
  const due = await prisma.vendorInvoice.findMany({
    where: { companyId, status: { in: ["SENT", "PARTIALLY_PAID"] }, dueDate: { lt: today } },
    select: { id: true },
  });
  for (const { id } of due) {
    await prisma.$transaction((tx) => recomputeInvoice(tx, id, today));
  }
}
