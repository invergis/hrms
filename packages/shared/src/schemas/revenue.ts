import { z } from "zod";

// Mirrors #revenueForm validation: client/invoice number/date required, rate must be positive.
export const revenueSchema = z.object({
  employeeId: z.string().min(1, "Select an employee."),
  department: z.string().min(1),
  client: z.string().min(1, "Client is required."),
  project: z.string().optional(),
  invoiceNumber: z.string().min(1, "Invoice number is required."),
  invoiceDate: z.string().min(1, "Invoice date is required."),
  dueDate: z.string().optional(),
  hoursWorked: z.coerce.number().nonnegative("Hours worked cannot be negative."),
  billingRate: z.coerce.number().positive("Billing rate must be a positive number."),
  currency: z.string().default("USD"),
  paymentStatus: z.enum(["PENDING", "PARTIALLY_PAID", "PAID", "OVERDUE", "CANCELLED"]),
  receivedDate: z.string().optional(),
  amountReceived: z.coerce.number().nonnegative(),
  paymentMethod: z.enum(["BANK_TRANSFER", "CHECK", "CASH", "CREDIT_CARD", "COMPANY_CARD", "ONLINE_PAYMENT", "CHEQUE"]),
  taxAmount: z.coerce.number().nonnegative(),
  discount: z.coerce.number().nonnegative(),
  description: z.string().optional(),
  notes: z.string().optional(),
});
export type RevenueInput = z.infer<typeof revenueSchema>;

// revenueAmount = hours*rate; netRevenue = revenueAmount - discount - tax;
// outstandingAmount = max(0, revenueAmount - amountReceived). (from computeRevenueTotals())
export function computeRevenueTotals(v: { hoursWorked: number; billingRate: number; discount: number; taxAmount: number; amountReceived: number }) {
  const revenueAmount = v.hoursWorked * v.billingRate;
  const netRevenue = revenueAmount - v.discount - v.taxAmount;
  const outstandingAmount = Math.max(0, revenueAmount - v.amountReceived);
  return { revenueAmount, netRevenue, outstandingAmount };
}
