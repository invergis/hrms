-- Payroll Total Expenses, employer liability tracking, and payroll rows in Expenses.

-- CreateEnum / AlterEnum
ALTER TYPE "ExpenseApprovalStatus" ADD VALUE 'VOIDED';
CREATE TYPE "PayrollExpenseComponent" AS ENUM ('EMPLOYEE_COMPENSATION', 'EMPLOYER_LIABILITY', 'OTHER_EMPLOYER_COST');

-- AlterTable
ALTER TABLE "payroll_records"
  ADD COLUMN "otherEmployerCosts" DECIMAL(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN "employerPaidAmount" DECIMAL(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN "employerPaidAt" TIMESTAMP(3);

ALTER TABLE "expense_records"
  ADD COLUMN "payrollRecordId" TEXT,
  ADD COLUMN "payrollComponent" "PayrollExpenseComponent";

-- CreateIndex
CREATE UNIQUE INDEX "expense_records_payrollRecordId_payrollComponent_key"
  ON "expense_records"("payrollRecordId", "payrollComponent");

-- AddForeignKey
ALTER TABLE "expense_records" ADD CONSTRAINT "expense_records_payrollRecordId_fkey"
  FOREIGN KEY ("payrollRecordId") REFERENCES "payroll_records"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Total Expenses used to leave out bonus, commission and allowance, though net
-- pay included them. Add them so every row follows
-- Total Expenses = Total Pay + Employer Liability + Other Employer Costs.
UPDATE "payroll_records"
SET "payrollExpense" = "payrollExpense" + "bonus" + "commission" + "allowance"
WHERE "bonus" + "commission" + "allowance" <> 0;

-- Imported rows keep the file's total, which could differ from gross + liability
-- (the import only warned). Anything above the formula becomes other employer
-- costs. A total below it, or a rounding cent, cannot be explained that way, so
-- those rows take the formula value.
UPDATE "payroll_records"
SET "otherEmployerCosts" = "payrollExpense" - ("grossPay" + "bonus" + "commission" + "allowance" + "employerLiability")
WHERE "payrollExpense" - ("grossPay" + "bonus" + "commission" + "allowance" + "employerLiability") > 0.02;

UPDATE "payroll_records"
SET "payrollExpense" = "grossPay" + "bonus" + "commission" + "allowance" + "employerLiability" + "otherEmployerCosts"
WHERE "payrollExpense" <> "grossPay" + "bonus" + "commission" + "allowance" + "employerLiability" + "otherEmployerCosts";

-- Mirror payroll that is already finalized into Expenses. Employer amounts stay
-- APPROVED (owed): nothing records whether they have been remitted.
INSERT INTO "expense_records" (
  "id", "expenseCode", "companyId", "employeeId", "department", "category", "vendor", "amount",
  "description", "approvalStatus", "paymentMethod", "expenseDate",
  "payrollRecordId", "payrollComponent", "updatedAt"
)
SELECT
  'prx' || md5(p."id" || line.component),
  p."payrollCode" || line.suffix,
  e."companyId", p."employeeId", p."department", line.category, 'Payroll', line.amount,
  'Pay period ' || to_char(p."periodStart", 'YYYY-MM-DD') || ' to ' || to_char(p."periodEnd", 'YYYY-MM-DD'),
  line.status::"ExpenseApprovalStatus", p."method", p."payrollDate",
  p."id", line.component::"PayrollExpenseComponent", CURRENT_TIMESTAMP
FROM "payroll_records" p
JOIN "employees" e ON e."id" = p."employeeId"
CROSS JOIN LATERAL (VALUES
  ('EMPLOYEE_COMPENSATION', '-EC', 'Payroll – Employee Compensation', p."grossPay" + p."bonus" + p."commission" + p."allowance", 'PAID'),
  ('EMPLOYER_LIABILITY', '-ER', 'Employer Payroll Liability', p."employerLiability", 'APPROVED'),
  ('OTHER_EMPLOYER_COST', '-OC', 'Other Employer Payroll Costs', p."otherEmployerCosts", 'APPROVED')
) AS line(component, suffix, category, amount, status)
WHERE p."status" = 'PAID' AND line.amount <> 0;
