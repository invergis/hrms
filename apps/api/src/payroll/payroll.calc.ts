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
}

export interface PayrollCalcResult {
  gross: number;
  net: number;
  expense: number;
}

/**
 * gross = hours*rate + overtime*rate*1.5
 * net   = gross + bonus + commission + allowance - tax - insurance - retirement - otherDeductions
 * expense = gross + employerLiability
 *
 * This is the single source of truth for payroll math — used by the API
 * (payroll.service.ts) and mirrored by the web form's live preview
 * (packages/shared/src/schemas/payroll.ts). Keep both in sync if this changes.
 */
export function calcPayroll(v: PayrollCalcInput): PayrollCalcResult {
  const gross = v.hours * v.rate + v.overtimeHours * v.rate * 1.5;
  const net = gross + v.bonus + v.commission + v.allowance - v.tax - v.insurance - v.retirement - v.otherDeductions;
  const expense = gross + v.employerLiability;
  return { gross, net, expense };
}
