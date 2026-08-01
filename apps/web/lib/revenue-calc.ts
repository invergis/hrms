export interface RevenueCalcInput {
  hoursWorked: number;
  billingRate: number;
  discount: number;
  taxAmount: number;
  amountReceived: number;
}

/**
 * Mirrors apps/api/src/revenue/revenue.calc.ts exactly — this is what
 * components/revenue-dialog.tsx uses for its live preview.
 */
export function computeRevenueTotals(v: RevenueCalcInput) {
  const revenueAmount = v.hoursWorked * v.billingRate;
  const netRevenue = revenueAmount - v.discount - v.taxAmount;
  const outstandingAmount = Math.max(0, revenueAmount - v.amountReceived);
  return { revenueAmount, netRevenue, outstandingAmount };
}
