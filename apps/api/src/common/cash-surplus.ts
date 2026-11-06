// Cash surplus is a receipts-versus-expenses figure: money actually received
// minus recorded costs. It isn't profit (revenue is booked when invoiced) or a
// bank balance.
//
// Sums run on whole cents, so Decimal columns can't pick up floating-point
// drift or string-concatenate.
//
// Date rules: a range is whole calendar days, inclusive at both ends, compared
// on the stored calendar date so a timezone can't move a record across a month
// boundary. Payments count on their payment date and payroll on its pay date.
// An open end means no limit on that side.

import { BadRequestException } from "@nestjs/common";
import { allocate } from "../vendor-invoices/vendor-invoice.calc";

export const toCents = (value: unknown) => Math.round(Number(value) * 100);
export const fromCents = (cents: number) => cents / 100;

export interface DateRange {
  from?: string; // YYYY-MM-DD
  to?: string;
}

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

export function parseRange(from?: string, to?: string): DateRange {
  for (const day of [from, to]) {
    if (day && (!ISO_DAY.test(day) || Number.isNaN(Date.parse(day)))) {
      throw new BadRequestException("Dates must be in YYYY-MM-DD format.");
    }
  }
  if (from && to && from > to) throw new BadRequestException("The start date is after the end date.");
  return { from: from || undefined, to: to || undefined };
}

export function inRange(date: Date | null | undefined, { from, to }: DateRange) {
  if (!from && !to) return true;
  if (!date) return false;
  const day = date.toISOString().slice(0, 10);
  return (!from || day >= from) && (!to || day <= to);
}

export interface InvoicePayment {
  amount: unknown;
  paymentDate: Date;
  createdAt: Date;
}

/**
 * One line's share of each payment on its invoice, as dated cents.
 *
 * Shares come from the running total, not each payment alone: rounding each
 * payment separately could drift from RevenueRecord.amountReceived, which is
 * split from the total. Differencing the running split adds back to it exactly.
 */
export function lineReceipts(lineAmounts: number[], lineIndex: number, payments: InvoicePayment[]) {
  const ordered = [...payments].sort((a, b) =>
    a.paymentDate.getTime() - b.paymentDate.getTime() || a.createdAt.getTime() - b.createdAt.getTime());
  let received = 0;
  let allocated = 0;
  return ordered.map((payment) => {
    received += toCents(payment.amount);
    const cumulative = toCents(allocate(fromCents(received), lineAmounts)[lineIndex]);
    const cents = cumulative - allocated;
    allocated = cumulative;
    return { date: payment.paymentDate, cents };
  });
}

export interface EmployeeRevenueRow {
  id: string;
  amountReceived: unknown;
  receivedDate: Date | null;
  vendorInvoiceLine: {
    id: string;
    invoice: {
      lines: { id: string; lineAmount: unknown; createdAt: Date }[];
      payments: InvoicePayment[];
    };
  } | null;
}

/** Cents received for an employee in a range. Invoice lines use the payments
 *  behind them. Manually entered revenue has one amount and one date; with no
 *  date it counts only in all-time figures. */
export function receivedCents(rows: EmployeeRevenueRow[], range: DateRange) {
  const allTime = !range.from && !range.to;
  return rows.reduce((total, row) => {
    const line = row.vendorInvoiceLine;
    if (allTime || !line) {
      return total + (inRange(row.receivedDate, range) ? toCents(row.amountReceived) : 0);
    }
    // Same order recomputeInvoice shares amounts out in.
    const lines = [...line.invoice.lines].sort((a, b) =>
      a.createdAt.getTime() - b.createdAt.getTime() || a.id.localeCompare(b.id));
    const index = lines.findIndex((l) => l.id === line.id);
    const receipts = lineReceipts(lines.map((l) => Number(l.lineAmount)), index, line.invoice.payments);
    return total + receipts.filter((r) => inRange(r.date, range)).reduce((s, r) => s + r.cents, 0);
  }, 0);
}

export function employeeCashSurplus(paymentsCents: number, payrollCents: number) {
  return {
    paymentsReceived: fromCents(paymentsCents),
    payrollCost: fromCents(payrollCents),
    cashSurplus: fromCents(paymentsCents - payrollCents),
  };
}

/** Expenses that no longer stand. Payroll-linked rows never reach this check:
 *  they're left out already, since payroll cost counts that money. */
export const isCancelledExpense = (status: string) => status === "REJECTED" || status === "VOIDED";
