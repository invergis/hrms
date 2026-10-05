// Money and hours math for semi-monthly timesheets. Pure functions over plain
// numbers: callers Number() every Prisma Decimal before it reaches here,
// because `+` on Decimal objects concatenates strings.
//
// Billing rule (agreed with the business):
//   - Regular and overtime hours are billable, at the bill rate.
//   - PTO and holiday hours are never billed.
//   - W2 pay cost: regular, PTO and holiday at the pay rate; overtime at the
//     pay rate × the company's overtime multiplier (Payroll settings, 1.5).
//   - C2C pay cost: billable hours × pay rate — what we pass through to the
//     consultant's employer. The difference is our spread.
//
// The W2 pay cost here is an estimate shown in the module; company profit
// keeps using the payroll actually run, so W2 cost is never counted twice.

export type PersonKind = "W2" | "C2C";

export interface TimesheetFigures {
  regularHours: number;
  overtimeHours: number;
  ptoHours: number;
  holidayHours: number;
  billRate: number;
  payRate: number;
}

export interface Totals {
  regularHours: number;
  overtimeHours: number;
  ptoHours: number;
  holidayHours: number;
  totalHours: number;
  billableHours: number;
  billableAmount: number;
  payCost: number;
  margin: number; // billableAmount − payCost
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export const billableHours = (t: TimesheetFigures) => t.regularHours + t.overtimeHours;

export const totalHours = (t: TimesheetFigures) =>
  t.regularHours + t.overtimeHours + t.ptoHours + t.holidayHours;

export function billableAmount(t: TimesheetFigures): number {
  return round2(billableHours(t) * t.billRate);
}

export function payCost(t: TimesheetFigures, kind: PersonKind, overtimeMultiplier: number): number {
  if (kind === "C2C") return round2(billableHours(t) * t.payRate);
  const straight = (t.regularHours + t.ptoHours + t.holidayHours) * t.payRate;
  return round2(straight + t.overtimeHours * t.payRate * overtimeMultiplier);
}

export function emptyTotals(): Totals {
  return {
    regularHours: 0, overtimeHours: 0, ptoHours: 0, holidayHours: 0,
    totalHours: 0, billableHours: 0, billableAmount: 0, payCost: 0, margin: 0,
  };
}

/** Totals for one timesheet. */
export function totalsFor(t: TimesheetFigures, kind: PersonKind, overtimeMultiplier: number): Totals {
  const billable = billableAmount(t);
  const cost = payCost(t, kind, overtimeMultiplier);
  return {
    regularHours: t.regularHours,
    overtimeHours: t.overtimeHours,
    ptoHours: t.ptoHours,
    holidayHours: t.holidayHours,
    totalHours: totalHours(t),
    billableHours: billableHours(t),
    billableAmount: billable,
    payCost: cost,
    margin: round2(billable - cost),
  };
}

/** Sums totals — used for a person's month, and for grand totals. Each
 *  timesheet is priced at its own captured rates before summing, so a rate
 *  change mid-month is reflected correctly. */
export function sumTotals(list: Totals[]): Totals {
  const out = emptyTotals();
  for (const t of list) {
    out.regularHours += t.regularHours;
    out.overtimeHours += t.overtimeHours;
    out.ptoHours += t.ptoHours;
    out.holidayHours += t.holidayHours;
    out.totalHours += t.totalHours;
    out.billableHours += t.billableHours;
    out.billableAmount += t.billableAmount;
    out.payCost += t.payCost;
  }
  for (const k of Object.keys(out) as (keyof Totals)[]) out[k] = round2(out[k]);
  out.margin = round2(out.billableAmount - out.payCost);
  return out;
}
