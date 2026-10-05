// Monthly operations checklist for the Profitability dashboard.
//
// Every item is derived from existing timesheet, payroll, invoice and expense records —
// nothing is stored or ticked by hand — so it can never drift out of sync
// with the records themselves.

export interface ChecklistPayrollRow {
  employeeId: string;
  hours: number;
  status: string;
}

/** The current half-month period's timesheet coverage. */
export interface ChecklistTimesheets {
  periodLabel: string; // "Oct 1–15, 2026"
  activePeople: number; // active W2 employees + active C2C consultants
  received: number; // of those, how many have a submitted or approved timesheet
  drafts: number; // of the rest, how many have one saved but not submitted
}

/** Vendor invoicing: this month's approved timesheets, and overdue invoices. */
export interface ChecklistInvoices {
  approvedTimesheets: number; // approved timesheets for periods in the month
  invoiced: number; // of those, how many are on a sent invoice
  inDraft: number; // of the rest, how many are on a draft invoice
  overdueCount: number; // invoices past due, company-wide
  overdueAmount: number;
}

export interface ChecklistExpenseRow {
  approvalStatus: string;
}

export interface ChecklistItem {
  key: string;
  label: string;
  done: boolean;
  detail: string;
  href: string;
}

export interface OperationsChecklist {
  month: string; // "2026-10"
  label: string; // "October 2026"
  completed: number;
  total: number;
  items: ChecklistItem[];
}

/** First and last instant of the UTC calendar month containing `now`. Dates
 *  are stored as UTC midnight, matching monthlyPerformance()'s bucketing. */
export function monthBounds(now: Date) {
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1) - 1);
  return { start, end };
}

const money = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/**
 * Builds the checklist from this month's rows. A section passed as null is
 * one the caller can't view, and its items are omitted entirely.
 *
 * - timesheets: coverage of the current half-month period
 * - payroll: records whose pay period overlaps the month
 * - invoices: vendor invoicing of the month's approved timesheets
 * - expenses: records with an expense date in the month
 */
export function buildChecklist(
  now: Date,
  data: {
    timesheets: ChecklistTimesheets | null;
    payroll: ChecklistPayrollRow[] | null;
    invoices: ChecklistInvoices | null;
    expenses: ChecklistExpenseRow[] | null;
  },
): OperationsChecklist {
  const items: ChecklistItem[] = [];

  if (data.timesheets) {
    const t = data.timesheets;
    const outstanding = t.activePeople - t.received;
    items.push({
      key: "timesheets", label: "Timesheets received", href: "/timesheets",
      // Every active person must have one in for the current period; with
      // nobody active there's nothing to wait for.
      done: outstanding <= 0,
      detail: t.activePeople === 0 ? `No active people · ${t.periodLabel}`
        : outstanding <= 0 ? `All ${t.activePeople} received · ${t.periodLabel}`
        : `${t.received} of ${t.activePeople} received` + (t.drafts > 0 ? ` (${t.drafts} in draft)` : "") + ` · ${t.periodLabel}`,
    });
  }

  if (data.payroll) {
    const rows = data.payroll;
    const pending = rows.filter((r) => r.status === "PENDING" || r.status === "DRAFT").length;

    items.push({
      key: "payrollRun", label: "Payroll run", href: "/payroll",
      done: rows.length > 0,
      detail: rows.length > 0 ? plural(rows.length, "record") : "No payroll yet this month",
    });
    items.push({
      key: "payrollApproved", label: "Payroll approved", href: "/payroll",
      // Outstanding, not vacuously done, when nothing has been run: an empty
      // month shouldn't read as "approved" on day 1.
      done: rows.length > 0 && pending === 0,
      detail: rows.length === 0 ? "No payroll yet this month"
        : pending > 0 ? `${pending} of ${rows.length} still pending`
        : `All ${rows.length} approved`,
    });
  }

  if (data.invoices) {
    const v = data.invoices;
    const uninvoiced = v.approvedTimesheets - v.invoiced;

    items.push({
      key: "invoicesSent", label: "Invoices sent", href: "/timesheets?view=list&status=APPROVED&billing=unbilled",
      // Every approved timesheet for the month is on a sent invoice. With
      // nothing approved yet there's nothing to bill, which isn't "done".
      done: v.approvedTimesheets > 0 && uninvoiced <= 0,
      detail: v.approvedTimesheets === 0 ? "No approved timesheets yet this month"
        : uninvoiced <= 0 ? `All ${plural(v.approvedTimesheets, "approved timesheet")} invoiced`
        : `${uninvoiced} of ${v.approvedTimesheets} approved not invoiced` + (v.inDraft > 0 ? ` (${v.inDraft} on draft invoices)` : ""),
    });
    items.push({
      key: "paymentsReceived", label: "Payments received", href: "/vendor-invoices?status=OVERDUE",
      done: v.overdueCount === 0,
      detail: v.overdueCount === 0 ? "No invoices overdue"
        : `${plural(v.overdueCount, "invoice")} overdue · ${money(v.overdueAmount)}`,
    });
  }

  if (data.expenses) {
    const rows = data.expenses;
    const pending = rows.filter((r) => r.approvalStatus === "PENDING").length;

    items.push({
      key: "expensesApproved", label: "Expenses approved", href: "/expenses",
      // Unlike payroll, a month with no expenses has nothing outstanding.
      done: pending === 0,
      detail: rows.length === 0 ? "No expenses this month"
        : pending > 0 ? `${pending} of ${rows.length} still pending`
        : `All ${rows.length} approved`,
    });
  }

  const { start } = monthBounds(now);
  return {
    month: start.toISOString().slice(0, 7),
    label: start.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" }),
    completed: items.filter((i) => i.done).length,
    total: items.length,
    items,
  };
}
