import { z } from "zod";

// Mirrors #expenseForm validation: vendor/date/category required, amount must be positive.
export const expenseSchema = z.object({
  employeeId: z.string().min(1, "Select an employee."),
  department: z.string().min(1),
  category: z.string().min(1, "Category is required."),
  vendor: z.string().min(1, "Vendor is required."),
  amount: z.coerce.number().positive("Amount must be a positive number."),
  currency: z.string().default("USD"),
  description: z.string().optional(),
  approvalStatus: z.enum(["PENDING", "APPROVED", "REJECTED", "PAID"]),
  paymentMethod: z.enum(["BANK_TRANSFER", "CHECK", "CASH", "CREDIT_CARD", "COMPANY_CARD", "ONLINE_PAYMENT", "CHEQUE"]),
  project: z.string().optional(),
  client: z.string().optional(),
  notes: z.string().optional(),
  expenseDate: z.string().min(1, "Expense date is required."),
});
export type ExpenseInput = z.infer<typeof expenseSchema>;

export const EXPENSE_CATEGORIES = [
  "Equipment", "Travel", "Training", "Recruitment", "Visa", "Insurance", "Medical",
  "Office Supplies", "Software", "Hardware", "Laptop", "Phone", "Bonus", "Meals",
  "Transportation", "Accommodation", "Certification", "Utilities", "Miscellaneous",
] as const;

// Reserved for rows mirrored from finalized payroll: not offered, or accepted,
// on manual expenses. Keyed by the PayrollExpenseComponent they belong to.
export const PAYROLL_EXPENSE_CATEGORIES = {
  EMPLOYEE_COMPENSATION: "Payroll – Employee Compensation",
  EMPLOYER_LIABILITY: "Employer Payroll Liability",
  OTHER_EMPLOYER_COST: "Other Employer Payroll Costs",
} as const;
