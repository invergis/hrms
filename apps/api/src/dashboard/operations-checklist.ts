// Monthly operations checklist for the Profitability dashboard.
//
// Every item is derived from existing payroll, revenue and expense records —
// nothing is stored or ticked by hand — so it can never drift out of sync
// with the records themselves.

export interface ChecklistPayrollRow {
  employeeId: string;
  hours: number;
  status: string;
}

export interface ChecklistRevenueRow {
  amountReceived: number;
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

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/**
 * Builds the checklist from this month's rows. A section passed as null is
 * one the caller can't view, and its items are omitted entirely.
 *
 * - payroll: records whose pay period overlaps the month
 * - revenue: records with an invoice date in the month
 * - expenses: records with an expense date in the month
 */
export function buildChecklist(
  now: Date,
  data: {
    payroll: ChecklistPayrollRow[] | null;
    revenue: ChecklistRevenueRow[] | null;
    expenses: ChecklistExpenseRow[] | null;
  },
): OperationsChecklist {
  const items: ChecklistItem[] = [];

  if (data.payroll) {
    const rows = data.payroll;
    const withHours = new Set(rows.filter((r) => r.hours > 0).map((r) => r.employeeId)).size;
    const pending = rows.filter((r) => r.status === "PENDING" || r.status === "DRAFT").length;

    items.push({
      key: "timesheets", label: "Timesheets received", href: "/payroll",
      done: withHours > 0,
      detail: withHours > 0 ? `${plural(withHours, "employee")} with hours` : "No hours recorded yet",
    });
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

  if (data.revenue) {
    const rows = data.revenue;
    const paid = rows.filter((r) => r.amountReceived > 0).length;

    items.push({
      key: "invoicesSent", label: "Invoices sent", href: "/revenue",
      done: rows.length > 0,
      detail: rows.length > 0 ? plural(rows.length, "invoice") : "No invoices yet this month",
    });
    items.push({
      key: "paymentsReceived", label: "Payments received", href: "/revenue",
      done: paid > 0,
      detail: rows.length === 0 ? "No invoices yet this month" : `${paid} of ${plural(rows.length, "invoice")} paid`,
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
