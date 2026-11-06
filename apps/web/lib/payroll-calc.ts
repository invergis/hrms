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

/**
 * Mirrors apps/api/src/payroll/payroll.calc.ts exactly — this is what
 * components/payroll-dialog.tsx uses for its live preview. If you change
 * the formula, change it in both places and update both test suites.
 */
export function calcPayroll(v: PayrollCalcInput) {
  const cents = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
  const gross = cents(v.hours * v.rate + v.overtimeHours * v.rate * 1.5);
  const totalPay = cents(gross + v.bonus + v.commission + v.allowance);
  const net = cents(totalPay - v.tax - v.insurance - v.retirement - v.otherDeductions);
  const expense = cents(totalPay + v.employerLiability + (v.otherEmployerCosts ?? 0));
  return { gross, totalPay, net, expense };
}
