import { z } from "zod";

// Mirrors #payrollForm validation: period end >= start, no negative values.
export const payrollSchema = z
  .object({
    employeeId: z.string().min(1, "Select an employee."),
    department: z.string().min(1),
    periodStart: z.string().min(1, "Pay period start is required."),
    periodEnd: z.string().min(1, "Pay period end is required."),
    payrollDate: z.string().min(1, "Payroll date is required."),
    hours: z.coerce.number().nonnegative(),
    overtimeHours: z.coerce.number().nonnegative(),
    rate: z.coerce.number().nonnegative(),
    bonus: z.coerce.number().nonnegative(),
    commission: z.coerce.number().nonnegative(),
    allowance: z.coerce.number().nonnegative(),
    tax: z.coerce.number().nonnegative(),
    insurance: z.coerce.number().nonnegative(),
    retirement: z.coerce.number().nonnegative(),
    otherDeductions: z.coerce.number().nonnegative(),
    employerLiability: z.coerce.number().nonnegative(),
    method: z.enum(["BANK_TRANSFER", "CHECK", "CASH", "CREDIT_CARD", "COMPANY_CARD", "ONLINE_PAYMENT", "CHEQUE"]),
    checkNumber: z.string().optional(),
    bankRef: z.string().optional(),
    status: z.enum(["DRAFT", "PENDING", "PAID", "CANCELLED"]),
    notes: z.string().optional(),
  })
  .refine((data) => data.periodEnd >= data.periodStart, {
    message: "Pay period end must be after the start date.",
    path: ["periodEnd"],
  });
export type PayrollInput = z.infer<typeof payrollSchema>;

// gross = hours*rate + overtime*rate*1.5; net = gross + bonus + commission + allowance
// - tax - insurance - retirement - otherDeductions; expense = gross + employerLiability.
// (identical to calcPayroll() in the original app — kept as the single source of truth)
export function calcPayroll(v: {
  hours: number; overtimeHours: number; rate: number; bonus: number; commission: number;
  allowance: number; tax: number; insurance: number; retirement: number; otherDeductions: number;
  employerLiability: number;
}) {
  const gross = v.hours * v.rate + v.overtimeHours * v.rate * 1.5;
  const net = gross + v.bonus + v.commission + v.allowance - v.tax - v.insurance - v.retirement - v.otherDeductions;
  const expense = gross + v.employerLiability;
  return { gross, net, expense };
}
