// Month-by-month vendor invoice figures, for the company and for each person.
//
// An invoice belongs to the month its work was done (its period), so a
// person's row for September shows the invoices raised for their September
// hours, whether those were sent, and what has been received against them.
//
// Payments are recorded against a whole invoice, so a person's billed,
// received and outstanding amounts are their share of each invoice: tax,
// discount and payments are split across lines in proportion to line
// amounts, exactly as on the mirrored RevenueRecords.

import { monthOf } from "../timesheets/timesheet-period";
import { revenueShares, round2, type VendorInvoiceStatus } from "./vendor-invoice.calc";

export interface MonthlyInvoiceInput {
  id: string;
  periodStart: Date;
  status: VendorInvoiceStatus;
  sentAt: Date | null;
  taxAmount: number;
  discount: number;
  totalAmount: number;
  amountReceived: number;
  outstandingAmount: number;
  paymentCount: number;
  lines: {
    lineAmount: number;
    person: { type: "W2" | "C2C"; id: string; name: string; code: string };
  }[];
}

type Person = MonthlyInvoiceInput["lines"][number]["person"];

export interface MonthFigures {
  raised: number;        // invoices, drafts included
  sent: number;          // invoices sent to the vendor
  paid: number;          // invoices fully paid
  overdue: number;       // invoices past due and not fully paid
  paymentsRecorded: number;
  invoiced: number;      // invoice totals, drafts included
  received: number;
  outstanding: number;   // still owed on sent invoices
}

const emptyFigures = (): MonthFigures => ({
  raised: 0, sent: 0, paid: 0, overdue: 0, paymentsRecorded: 0, invoiced: 0, received: 0, outstanding: 0,
});

function add(f: MonthFigures, inv: MonthlyInvoiceInput, money: { invoiced: number; received: number; outstanding: number }) {
  f.raised++;
  if (inv.sentAt) f.sent++;
  if (inv.status === "PAID") f.paid++;
  if (inv.status === "OVERDUE") f.overdue++;
  f.paymentsRecorded += inv.paymentCount;
  f.invoiced = round2(f.invoiced + money.invoiced);
  f.received = round2(f.received + money.received);
  // A draft isn't owed yet: it hasn't gone to the vendor.
  if (inv.sentAt) f.outstanding = round2(f.outstanding + money.outstanding);
}

function sumFigures(list: MonthFigures[]): MonthFigures {
  const t = emptyFigures();
  for (const f of list) {
    t.raised += f.raised; t.sent += f.sent; t.paid += f.paid; t.overdue += f.overdue;
    t.paymentsRecorded += f.paymentsRecorded;
    t.invoiced = round2(t.invoiced + f.invoiced);
    t.received = round2(t.received + f.received);
    t.outstanding = round2(t.outstanding + f.outstanding);
  }
  return t;
}

/** Figures for each month of `year` ("2026"), company-wide and per person. */
export function monthlyInvoiceReport(year: string, invoices: MonthlyInvoiceInput[]) {
  const months = Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, "0")}`);
  const company = new Map(months.map((m) => [m, emptyFigures()]));

  const people = new Map<string, Person & { months: Map<string, MonthFigures> }>();

  for (const inv of invoices) {
    const month = monthOf(inv.periodStart);
    const companyMonth = company.get(month);
    if (!companyMonth) continue; // outside the year
    add(companyMonth, inv, { invoiced: inv.totalAmount, received: inv.amountReceived, outstanding: inv.outstandingAmount });

    const shares = revenueShares(inv.lines.map((l) => l.lineAmount), inv);
    // One person can have several lines on an invoice (different timesheets);
    // they still count it as one invoice.
    const perPerson = new Map<string, { person: Person; invoiced: number; received: number; outstanding: number }>();
    inv.lines.forEach((line, i) => {
      const s = shares[i];
      const key = `${line.person.type}:${line.person.id}`;
      const acc = perPerson.get(key) ?? { person: line.person, invoiced: 0, received: 0, outstanding: 0 };
      acc.invoiced = round2(acc.invoiced + s.revenueAmount + s.taxAmount - s.discount);
      acc.received = round2(acc.received + s.amountReceived);
      acc.outstanding = round2(acc.outstanding + s.outstandingAmount);
      perPerson.set(key, acc);
    });

    for (const [key, acc] of perPerson) {
      if (!people.has(key)) people.set(key, { ...acc.person, months: new Map() });
      const row = people.get(key)!;
      if (!row.months.has(month)) row.months.set(month, emptyFigures());
      add(row.months.get(month)!, inv, acc);
    }
  }

  const companyMonths = months.map((m) => ({ month: m, ...company.get(m)! }));
  return {
    year,
    months: companyMonths,
    totals: sumFigures(companyMonths),
    people: [...people.values()]
      .map(({ months: pm, ...person }) => {
        const rows = months.map((m) => ({ month: m, ...(pm.get(m) ?? emptyFigures()) }));
        return { ...person, months: rows, totals: sumFigures(rows) };
      })
      .sort((a, b) => a.name.localeCompare(b.name)),
  };
}
