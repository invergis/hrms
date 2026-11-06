export interface PayrollCalcInput {
  hours: number;
  overtimeHours: number;
  rate: number;
  bonus: number;
  commission: number;
  allowance: number;
  tax: number;
  insurance: number;
  retirement: number;
  otherDeductions: number;
  employerLiability: number;
  otherEmployerCosts?: number;
}

export interface PayrollCalcResult {
  gross: number;
  totalPay: number;
  net: number;
  expense: number;
}

// Duplicated from @invergis/shared, which ships as raw TypeScript the compiled
// API can't load at runtime. A spec keeps the two copies equal.
export const PAYROLL_EXPENSE_CATEGORIES = {
  EMPLOYEE_COMPENSATION: "Payroll – Employee Compensation",
  EMPLOYER_LIABILITY: "Employer Payroll Liability",
  OTHER_EMPLOYER_COST: "Other Employer Payroll Costs",
} as const;

export const cents = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

/**
 * gross    = hours*rate + overtime*rate*1.5
 * totalPay = gross + bonus + commission + allowance
 * net      = totalPay - tax - insurance - retirement - otherDeductions
 * expense  = totalPay + employerLiability + otherEmployerCosts
 *
 * Employee tax is not added to expense: it is withheld out of Total Pay.
 * Results are rounded to cents so the persisted columns add up exactly.
 *
 * This is the single source of truth for payroll math — used by the API
 * (payroll.service.ts) and mirrored by the web form's live preview
 * (apps/web/lib/payroll-calc.ts, packages/shared/src/schemas/payroll.ts).
 * Keep them in sync if this changes.
 */
export function calcPayroll(v: PayrollCalcInput): PayrollCalcResult {
  const gross = cents(v.hours * v.rate + v.overtimeHours * v.rate * 1.5);
  const totalPay = cents(gross + v.bonus + v.commission + v.allowance);
  const net = cents(totalPay - v.tax - v.insurance - v.retirement - v.otherDeductions);
  const expense = cents(totalPay + v.employerLiability + (v.otherEmployerCosts ?? 0));
  return { gross, totalPay, net, expense };
}

/** Query filters for the two sides of the profit calculation. Payroll cost
 *  comes from finalized payroll records; "other expenses" must then leave out
 *  the rows mirrored from them, or the same money is deducted twice. */
export const FINALIZED_PAYROLL = { status: "PAID" } as const;
export const OPERATING_EXPENSE = { payrollRecordId: null } as const;

/** Decimal-typed columns as they come off a Prisma record. */
export interface PayrollAmounts {
  status: string;
  grossPay: unknown; bonus: unknown; commission: unknown; allowance: unknown;
  netPay: unknown; tax: unknown; insurance: unknown; retirement: unknown; otherDeductions: unknown;
  employerLiability: unknown; otherEmployerCosts: unknown; payrollExpense: unknown;
  employerPaidAmount: unknown;
}

export type EmployerPaymentStatus = "NOT_DUE" | "UNPAID" | "PARTIAL" | "PAID";

/**
 * The persisted figures in the terms the payroll table uses.
 *
 * Reads stored columns instead of recalculating, so history stays stable and
 * no arithmetic happens on Decimal objects (see persistedTotals). Nothing is
 * owed on a run until it is finalized, however it was entered.
 */
export function payrollFigures(r: PayrollAmounts) {
  const totalPay = cents(Number(r.grossPay) + Number(r.bonus) + Number(r.commission) + Number(r.allowance));
  const totalExpenses = Number(r.payrollExpense);
  const employerDue = r.status === "PAID" ? cents(totalExpenses - totalPay) : 0;
  const employerPaid = Number(r.employerPaidAmount);
  const employerBalance = Math.max(0, cents(employerDue - employerPaid));
  const employerPaymentStatus: EmployerPaymentStatus =
    employerDue <= 0 ? "NOT_DUE"
    : employerBalance === 0 ? "PAID"
    : employerPaid > 0 ? "PARTIAL"
    : "UNPAID";
  return {
    totalPay,
    taxWithheld: Number(r.tax),
    otherDeductions: cents(Number(r.insurance) + Number(r.retirement) + Number(r.otherDeductions)),
    netPay: Number(r.netPay),
    employerLiability: Number(r.employerLiability),
    otherEmployerCosts: Number(r.otherEmployerCosts),
    totalExpenses,
    employerDue,
    employerBalance,
    employerPaymentStatus,
  };
}

export interface PayrollReportRecord extends PayrollAmounts {
  payrollDate: Date;
  employeeId: string;
  employee: { name: string };
}

export interface PayrollReportRow {
  key: string;
  label: string;
  records: number;
  totalPay: number;
  taxWithheld: number;
  otherDeductions: number;
  netPay: number;
  employerLiability: number;
  otherEmployerCosts: number;
  totalExpenses: number;
  employerBalance: number;
}

const MONEY_FIELDS = [
  "totalPay", "taxWithheld", "otherDeductions", "netPay",
  "employerLiability", "otherEmployerCosts", "totalExpenses", "employerBalance",
] as const;

/** Totals per calendar month (newest first) or per employee (A to Z). */
export function groupPayrollReport(records: PayrollReportRecord[], groupBy: "month" | "employee"): PayrollReportRow[] {
  const rows = new Map<string, PayrollReportRow>();
  for (const r of records) {
    const key = groupBy === "month" ? r.payrollDate.toISOString().slice(0, 7) : r.employeeId;
    const row = rows.get(key) ?? {
      key, label: groupBy === "month" ? key : r.employee.name, records: 0, totalPay: 0, taxWithheld: 0,
      otherDeductions: 0, netPay: 0, employerLiability: 0, otherEmployerCosts: 0, totalExpenses: 0, employerBalance: 0,
    };
    const figures = payrollFigures(r);
    row.records++;
    for (const field of MONEY_FIELDS) row[field] = cents(row[field] + figures[field]);
    rows.set(key, row);
  }
  return [...rows.values()].sort((a, b) =>
    groupBy === "month" ? b.key.localeCompare(a.key) : a.label.localeCompare(b.label));
}
