// Money math for vendor invoices. Pure functions over plain numbers: callers
// Number() every Prisma Decimal before it reaches here, because `+` on
// Decimal objects concatenates strings.
//
//   total       = subtotal + tax − discount
//   outstanding = max(0, total − received)
//   status      = DRAFT until sent; then PAID / OVERDUE / PARTIALLY_PAID / SENT
//
// Each invoice line has a matching RevenueRecord. The invoice-level tax,
// discount, received and outstanding figures are shared out across those
// records in proportion to each line's amount, with the rounding remainder
// on the last line so the records always add back up to the invoice.

export type VendorInvoiceStatus = "DRAFT" | "SENT" | "PARTIALLY_PAID" | "PAID" | "OVERDUE";
export type RevenuePaymentStatus = "PENDING" | "PARTIALLY_PAID" | "PAID" | "OVERDUE";

export const round2 = (n: number) => Math.round(n * 100) / 100;

export function lineAmount(hours: number, rate: number): number {
  return round2(hours * rate);
}

export function invoiceTotals(v: { subtotal: number; taxAmount: number; discount: number; amountReceived: number }) {
  const totalAmount = round2(v.subtotal + v.taxAmount - v.discount);
  return {
    totalAmount,
    amountReceived: round2(v.amountReceived),
    outstandingAmount: round2(Math.max(0, totalAmount - v.amountReceived)),
  };
}

/** Date-only comparison: an invoice due today isn't overdue until tomorrow. */
const isPastDue = (dueDate: Date, today: Date) =>
  dueDate.toISOString().slice(0, 10) < today.toISOString().slice(0, 10);

export function invoiceStatus(v: {
  sent: boolean; totalAmount: number; amountReceived: number; dueDate: Date; today: Date;
}): VendorInvoiceStatus {
  if (!v.sent) return "DRAFT";
  const outstanding = round2(v.totalAmount - v.amountReceived);
  if (outstanding <= 0) return "PAID";
  if (isPastDue(v.dueDate, v.today)) return "OVERDUE";
  return v.amountReceived > 0 ? "PARTIALLY_PAID" : "SENT";
}

/** The matching status on the mirrored RevenueRecords. */
export function revenueStatusFor(status: VendorInvoiceStatus): RevenuePaymentStatus {
  if (status === "PAID") return "PAID";
  if (status === "OVERDUE") return "OVERDUE";
  if (status === "PARTIALLY_PAID") return "PARTIALLY_PAID";
  return "PENDING";
}

/** Splits `amount` across lines in proportion to their weights; the last
 *  line takes the rounding remainder so the parts sum exactly to `amount`. */
export function allocate(amount: number, weights: number[]): number[] {
  if (weights.length === 0) return [];
  const total = weights.reduce((s, w) => s + w, 0);
  const parts: number[] = [];
  let used = 0;
  weights.forEach((w, i) => {
    if (i === weights.length - 1) {
      parts.push(round2(amount - used));
    } else {
      const part = total > 0 ? round2((amount * w) / total) : 0;
      parts.push(part);
      used = round2(used + part);
    }
  });
  return parts;
}

/** Per-line revenue figures for an invoice, in line order. netRevenue
 *  follows revenue.calc (revenue − discount − tax). */
export function revenueShares(
  lines: number[],
  invoice: { taxAmount: number; discount: number; amountReceived: number; outstandingAmount: number },
) {
  const tax = allocate(invoice.taxAmount, lines);
  const discount = allocate(invoice.discount, lines);
  const received = allocate(invoice.amountReceived, lines);
  const outstanding = allocate(invoice.outstandingAmount, lines);
  return lines.map((amount, i) => ({
    revenueAmount: amount,
    taxAmount: tax[i],
    discount: discount[i],
    netRevenue: round2(amount - discount[i] - tax[i]),
    amountReceived: received[i],
    outstandingAmount: outstanding[i],
  }));
}

/** Adds days to a date-only value, staying in UTC. */
export function addDays(d: Date, days: number): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + days));
}

/** "VI-1001" → next "VI-1002". Starts at VI-1001. */
export function nextInvoiceNumber(existing: string[]): string {
  const max = existing.reduce((m, n) => {
    const v = /^VI-(\d+)$/.exec(n);
    return v ? Math.max(m, Number(v[1])) : m;
  }, 1000);
  return `VI-${max + 1}`;
}
