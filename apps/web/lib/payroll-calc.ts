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

/**
 * Mirrors apps/api/src/payroll/payroll.calc.ts exactly — this is what
 * components/payroll-dialog.tsx uses for its live preview. If you change
 * the formula, change it in both places and update both test suites.
 */
export function calcPayroll(v: PayrollCalcInput) {
  const gross = v.hours * v.rate + v.overtimeHours * v.rate * 1.5;
  const net = gross + v.bonus + v.commission + v.allowance - v.tax - v.insurance - v.retirement - v.otherDeductions;
  const expense = gross + v.employerLiability;
  return { gross, net, expense };
}
