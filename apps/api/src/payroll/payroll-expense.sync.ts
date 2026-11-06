// Mirrors finalized payroll into the Expenses module. Every write that can
// change a payroll record's money or status ends by calling
// syncPayrollExpenses inside the same transaction, so the two can't disagree.
//
// Rows are keyed on (payrollRecordId, payrollComponent), with a database
// unique constraint behind it, so re-running the sync only ever updates them.

import { ExpenseApprovalStatus, PayrollExpenseComponent, Prisma } from "@prisma/client";
import { cents, FINALIZED_PAYROLL, PAYROLL_EXPENSE_CATEGORIES, payrollFigures, PayrollAmounts } from "./payroll.calc";

type Tx = Prisma.TransactionClient;

export interface PayrollExpenseLine {
  component: PayrollExpenseComponent;
  category: string;
  codeSuffix: string;
  amount: number;
  approvalStatus: ExpenseApprovalStatus;
}

/**
 * The expense rows a finalized record should have. They add up to its Total
 * Expenses by construction: the last line is the remainder.
 *
 * Employee compensation is paid when the run is, so it starts PAID. Employer
 * amounts are owed to third parties and stay APPROVED until they are remitted.
 */
export function payrollExpenseLines(record: PayrollAmounts): PayrollExpenseLine[] {
  const f = payrollFigures(record);
  const employerStatus: ExpenseApprovalStatus = f.employerPaymentStatus === "PAID" ? "PAID" : "APPROVED";
  const lines: Omit<PayrollExpenseLine, "category">[] = [
    { component: "EMPLOYEE_COMPENSATION", codeSuffix: "-EC", amount: f.totalPay, approvalStatus: "PAID" },
    { component: "EMPLOYER_LIABILITY", codeSuffix: "-ER", amount: f.employerLiability, approvalStatus: employerStatus },
    {
      component: "OTHER_EMPLOYER_COST", codeSuffix: "-OC",
      amount: cents(f.totalExpenses - f.totalPay - f.employerLiability), approvalStatus: employerStatus,
    },
  ];
  return lines
    .filter((line) => line.amount !== 0)
    .map((line) => ({ ...line, category: PAYROLL_EXPENSE_CATEGORIES[line.component] }));
}

/**
 * Brings a payroll record's expense rows in line with it. Records that aren't
 * finalized should have none, so rows from a cancelled or reopened run are
 * voided rather than deleted, and come back if it is finalized again.
 */
export async function syncPayrollExpenses(tx: Tx, payrollRecordId: string) {
  const record = await tx.payrollRecord.findUniqueOrThrow({
    where: { id: payrollRecordId },
    include: { employee: { select: { companyId: true } } },
  });
  const lines = record.status === FINALIZED_PAYROLL.status ? payrollExpenseLines(record) : [];

  for (const line of lines) {
    const fields = {
      expenseCode: `${record.payrollCode}${line.codeSuffix}`,
      employeeId: record.employeeId,
      department: record.department,
      category: line.category,
      vendor: "Payroll",
      amount: line.amount,
      description: `Pay period ${record.periodStart.toISOString().slice(0, 10)} to ${record.periodEnd.toISOString().slice(0, 10)}`,
      approvalStatus: line.approvalStatus,
      paymentMethod: record.method,
      expenseDate: record.payrollDate,
    };
    await tx.expenseRecord.upsert({
      where: { payrollRecordId_payrollComponent: { payrollRecordId, payrollComponent: line.component } },
      create: { ...fields, companyId: record.employee.companyId, payrollRecordId, payrollComponent: line.component },
      update: fields,
    });
  }

  await tx.expenseRecord.updateMany({
    where: {
      payrollRecordId,
      payrollComponent: { notIn: lines.map((l) => l.component) },
      approvalStatus: { not: "VOIDED" },
    },
    data: { approvalStatus: "VOIDED" },
  });
}
