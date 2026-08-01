export interface RevenueCalcInput {
  hoursWorked: number;
  billingRate: number;
  discount: number;
  taxAmount: number;
  amountReceived: number;
}

export interface RevenueCalcResult {
  revenueAmount: number;
  netRevenue: number;
  outstandingAmount: number;
}

/**
 * revenueAmount = hoursWorked * billingRate
 * netRevenue    = revenueAmount - discount - taxAmount
 * outstanding   = max(0, revenueAmount - amountReceived)
 *
 * Single source of truth for revenue math — used by the API
 * (revenue.service.ts) and mirrored by the web form's live preview
 * (packages/shared/src/schemas/revenue.ts). Keep both in sync if this changes.
 */
export function computeRevenueTotals(v: RevenueCalcInput): RevenueCalcResult {
  const revenueAmount = v.hoursWorked * v.billingRate;
  const netRevenue = revenueAmount - v.discount - v.taxAmount;
  const outstandingAmount = Math.max(0, revenueAmount - v.amountReceived);
  return { revenueAmount, netRevenue, outstandingAmount };
}
