// Receivables view of vendor invoices: what each invoice's follow-up status
// is, the headline figures, and the list filters. Pure functions over the
// invoice rows the API returns, so they can be tested without the page.

export interface ReceivableInvoice {
  id: string;
  invoiceNumber: string;
  vendorName: string;
  issueDate: string; // "2026-10-07"
  dueDate: string;
  totalAmount: number;
  amountReceived: number;
  outstandingAmount: number;
  status: "DRAFT" | "SENT" | "PARTIALLY_PAID" | "PAID" | "OVERDUE";
  sentAt: string | null;
  paidAt: string | null;
  reminderCount: number;
  lastReminderAt: string | null;
  promiseDate: string | null;
}

/** Days within this many of the due date count as "due soon". */
export const DUE_SOON_DAYS = 7;
/** Overdue by more than this needs attention. */
export const ATTENTION_DAYS = 30;

const DAY = 86_400_000;
const utc = (d: string) => Date.parse(`${d.slice(0, 10)}T00:00:00Z`);
export const todayIso = (now = new Date()) => now.toISOString().slice(0, 10);
/** Whole days from `a` to `b` (positive when b is later). */
export const daysBetween = (a: string, b: string) => Math.round((utc(b) - utc(a)) / DAY);

export type FollowUpKind = "draft" | "paid" | "overdue" | "due-today" | "due-soon" | "partial" | "sent";

export interface FollowUp {
  kind: FollowUpKind;
  label: string;
  /** Days past due, for overdue invoices. */
  daysOverdue: number;
  /** Days until due, for invoices not yet due. */
  daysUntilDue: number;
}

/** The status a finance user acts on. Overdue wins over partly paid, since
 *  it's the one that needs chasing; partial payment shows as an indicator. */
export function followUp(inv: ReceivableInvoice, today = todayIso()): FollowUp {
  const until = daysBetween(today, inv.dueDate);
  const base = { daysOverdue: Math.max(0, -until), daysUntilDue: Math.max(0, until) };
  if (inv.status === "DRAFT") return { ...base, kind: "draft", label: "Draft" };
  if (inv.status === "PAID" || inv.outstandingAmount <= 0) return { ...base, kind: "paid", label: "Paid" };
  if (until < 0) return { ...base, kind: "overdue", label: `Overdue · ${-until} day${until === -1 ? "" : "s"}` };
  if (until === 0) return { ...base, kind: "due-today", label: "Due today" };
  if (until <= DUE_SOON_DAYS) return { ...base, kind: "due-soon", label: `Due in ${until} day${until === 1 ? "" : "s"}` };
  if (inv.amountReceived > 0) return { ...base, kind: "partial", label: "Partially paid" };
  return { ...base, kind: "sent", label: "Sent" };
}

/** Sent and still owed. */
export const isOpen = (inv: ReceivableInvoice) => inv.status !== "DRAFT" && inv.outstandingAmount > 0;

export interface ReceivablesSummary {
  outstanding: { amount: number; count: number; vendors: number };
  overdue: { amount: number; count: number; attentionCount: number; share: number };
  dueThisWeek: { amount: number; count: number };
  due30: { amount: number; count: number };
  /** Average days from issue to paid in full, over invoices paid in the last
   *  90 days, and the 90 days before that for comparison. */
  daysToPay: { average: number | null; previous: number | null; count: number };
  drafts: { amount: number; count: number };
}

export function summarize(invoices: ReceivableInvoice[], today = todayIso()): ReceivablesSummary {
  const open = invoices.filter(isOpen);
  const sum = (list: ReceivableInvoice[]) => round2(list.reduce((s, i) => s + i.outstandingAmount, 0));
  const overdue = open.filter((i) => daysBetween(today, i.dueDate) < 0);
  const dueWithin = (days: number) => open.filter((i) => { const d = daysBetween(today, i.dueDate); return d >= 0 && d <= days; });
  const thisWeek = dueWithin(DUE_SOON_DAYS);
  const in30 = dueWithin(30);

  const paidDays = (from: number, to: number) => invoices
    .filter((i) => i.status === "PAID" && i.paidAt)
    .filter((i) => { const ago = daysBetween(i.paidAt!, today); return ago >= from && ago < to; })
    .map((i) => Math.max(0, daysBetween(i.issueDate, i.paidAt!)));
  const avg = (xs: number[]) => (xs.length ? Math.round(xs.reduce((s, x) => s + x, 0) / xs.length) : null);
  const recent = paidDays(0, 90);
  const drafts = invoices.filter((i) => i.status === "DRAFT");
  const outstandingAmount = sum(open);

  return {
    outstanding: { amount: outstandingAmount, count: open.length, vendors: new Set(open.map((i) => vendorKey(i.vendorName))).size },
    overdue: {
      amount: sum(overdue), count: overdue.length,
      attentionCount: overdue.filter((i) => daysBetween(i.dueDate, today) > ATTENTION_DAYS).length,
      share: outstandingAmount ? sum(overdue) / outstandingAmount : 0,
    },
    dueThisWeek: { amount: sum(thisWeek), count: thisWeek.length },
    due30: { amount: sum(in30), count: in30.length },
    daysToPay: { average: avg(recent), previous: avg(paidDays(90, 180)), count: recent.length },
    drafts: { amount: round2(drafts.reduce((s, i) => s + i.totalAmount, 0)), count: drafts.length },
  };
}

/** Overdue by more than ATTENTION_DAYS, oldest first. */
export const needsAttention = <T extends ReceivableInvoice>(invoices: T[], today = todayIso()): T[] =>
  invoices
    .filter((i) => isOpen(i) && daysBetween(i.dueDate, today) > ATTENTION_DAYS)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

// ---------------------------------------------------------------- filters

export type QuickFilter = "all" | "open" | "overdue" | "draft" | "paid";

export interface ReceivableFilters {
  quick: QuickFilter;
  status: "" | FollowUpKind;
  vendor: string;
  /** Issue date range, inclusive. */
  from: string;
  to: string;
  /** Balance-due range. */
  minAmount: string;
  maxAmount: string;
}

export const EMPTY_FILTERS: ReceivableFilters = { quick: "all", status: "", vendor: "", from: "", to: "", minAmount: "", maxAmount: "" };

export const isFiltered = (f: ReceivableFilters) =>
  f.quick !== "all" || !!(f.status || f.vendor || f.from || f.to || f.minAmount || f.maxAmount);

export function applyFilters<T extends ReceivableInvoice>(invoices: T[], f: ReceivableFilters, today = todayIso()): T[] {
  const min = f.minAmount === "" ? null : Number(f.minAmount);
  const max = f.maxAmount === "" ? null : Number(f.maxAmount);
  return invoices.filter((i) => {
    const kind = followUp(i, today).kind;
    if (f.quick === "open" && !isOpen(i)) return false;
    if (f.quick === "overdue" && kind !== "overdue") return false;
    if (f.quick === "draft" && kind !== "draft") return false;
    if (f.quick === "paid" && kind !== "paid") return false;
    if (f.status && kind !== f.status) return false;
    if (f.vendor && vendorKey(i.vendorName) !== vendorKey(f.vendor)) return false;
    if (f.from && i.issueDate < f.from) return false;
    if (f.to && i.issueDate > f.to) return false;
    const balance = i.status === "DRAFT" ? i.totalAmount : i.outstandingAmount;
    if (min !== null && balance < min) return false;
    if (max !== null && balance > max) return false;
    return true;
  });
}

export type SortKey = "due-asc" | "due-desc" | "issue-desc" | "issue-asc" | "balance-desc" | "amount-desc" | "overdue-desc" | "vendor-asc" | "number-desc";

export const SORTS: { value: SortKey; label: string }[] = [
  { value: "overdue-desc", label: "Most overdue" },
  { value: "due-asc", label: "Due date, soonest" },
  { value: "due-desc", label: "Due date, latest" },
  { value: "issue-desc", label: "Issue date, newest" },
  { value: "issue-asc", label: "Issue date, oldest" },
  { value: "balance-desc", label: "Balance due, highest" },
  { value: "amount-desc", label: "Amount, highest" },
  { value: "vendor-asc", label: "Vendor A–Z" },
  { value: "number-desc", label: "Invoice number" },
];

/** Open invoices before settled ones for the date and overdue sorts, so the
 *  money still owed is always at the top. */
export function sortInvoices<T extends ReceivableInvoice>(invoices: T[], key: SortKey): T[] {
  const settledLast = (a: ReceivableInvoice, b: ReceivableInvoice) => Number(!isOpen(a)) - Number(!isOpen(b));
  const cmp: Record<SortKey, (a: ReceivableInvoice, b: ReceivableInvoice) => number> = {
    "overdue-desc": (a, b) => settledLast(a, b) || a.dueDate.localeCompare(b.dueDate),
    "due-asc": (a, b) => settledLast(a, b) || a.dueDate.localeCompare(b.dueDate),
    "due-desc": (a, b) => b.dueDate.localeCompare(a.dueDate),
    "issue-desc": (a, b) => b.issueDate.localeCompare(a.issueDate) || b.invoiceNumber.localeCompare(a.invoiceNumber),
    "issue-asc": (a, b) => a.issueDate.localeCompare(b.issueDate),
    "balance-desc": (a, b) => b.outstandingAmount - a.outstandingAmount,
    "amount-desc": (a, b) => b.totalAmount - a.totalAmount,
    "vendor-asc": (a, b) => a.vendorName.localeCompare(b.vendorName),
    "number-desc": (a, b) => b.invoiceNumber.localeCompare(a.invoiceNumber, undefined, { numeric: true }),
  };
  return [...invoices].sort(cmp[key]);
}

// ---------------------------------------------------------------- reminders

const fmtMoney = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);
const fmtDate = (d: string) =>
  new Date(`${d.slice(0, 10)}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

/** A mailto: link for one vendor's reminder, listing each unpaid invoice. */
export function reminderMailto(
  vendorName: string, email: string | null,
  invoices: { invoiceNumber: string; outstandingAmount: number; dueDate: string }[],
  companyName = "",
) {
  const total = invoices.reduce((s, i) => s + i.outstandingAmount, 0);
  const subject = invoices.length === 1
    ? `Payment reminder: invoice ${invoices[0].invoiceNumber}`
    : `Payment reminder: ${invoices.length} invoices`;
  const body = [
    `Hello ${vendorName} team,`,
    "",
    `This is a friendly reminder that the following invoice${invoices.length === 1 ? " is" : "s are"} awaiting payment:`,
    "",
    ...invoices.map((i) => `• ${i.invoiceNumber} — ${fmtMoney(i.outstandingAmount)} due ${fmtDate(i.dueDate)}`),
    "",
    `Total due: ${fmtMoney(total)}`,
    "",
    "If payment is already on its way, please reply with the expected date. Thank you!",
    ...(companyName ? ["", companyName] : []),
  ].join("\n");
  return `mailto:${email ? encodeURIComponent(email) : ""}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export const vendorKey = (v: string) => v.trim().replace(/\s+/g, " ").toLowerCase();
const round2 = (n: number) => Math.round(n * 100) / 100;
