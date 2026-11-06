"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetchClient } from "@/lib/api-client-browser";

// Vendor invoices raised from approved monthly timesheets.

export type VendorInvoiceStatus = "DRAFT" | "SENT" | "PARTIALLY_PAID" | "PAID" | "OVERDUE";

export interface VendorInvoiceRow {
  id: string;
  invoiceNumber: string;
  vendorName: string;
  periodStart: string;
  periodEnd: string;
  periodLabel: string;
  issueDate: string;
  dueDate: string;
  subtotal: number;
  taxAmount: number;
  discount: number;
  totalAmount: number;
  amountReceived: number;
  outstandingAmount: number;
  status: VendorInvoiceStatus;
  sentAt: string | null;
  paidAt: string | null;
  notes: string | null;
  lineCount: number;
  /** Payment reminders logged so far, and when the last one went out. */
  reminderCount: number;
  lastReminderAt: string | null;
  /** The date the vendor promised to pay, if noted. */
  promiseDate: string | null;
}

export interface VendorInvoiceLine {
  id: string;
  timesheetId: string;
  person: { type: "W2" | "C2C"; id: string; code: string; name: string };
  periodWorked: string;
  regularHours: number;
  overtimeHours: number;
  hours: number;
  rate: number;
  lineAmount: number;
  revenueCode: string | null;
}

export interface VendorInvoicePayment {
  id: string;
  amount: number;
  paymentDate: string;
  reference: string | null;
  method: string;
  notes: string | null;
}

export interface VendorInvoiceDetail extends Omit<VendorInvoiceRow, "lineCount"> {
  lines: VendorInvoiceLine[];
  payments: VendorInvoicePayment[];
  company: { name: string; address: string | null; email: string | null; phone: string | null; website: string | null } | null;
}

export interface VendorSummaryRow {
  vendorName: string;
  invoices: number; // all, drafts included
  invoicesSent: number;
  drafts: number;
  draftAmount: number;
  billed: number;
  received: number;
  outstanding: number;
  overdue: number;
  overdueAmount: number;
  lastIssued: string | null;
}

export interface VendorSummary {
  totals: {
    billed: number; received: number; outstanding: number; overdueAmount: number; overdueCount: number;
    invoices: number; invoicesSent: number; drafts: number; draftAmount: number;
  };
  vendors: VendorSummaryRow[];
}

export interface VendorDetail {
  vendorName: string;
  totals: { invoicesSent: number; drafts: number; billed: number; received: number; outstanding: number; overdueAmount: number };
  invoices: VendorInvoiceRow[];
  people: { type: "W2" | "C2C"; id: string; name: string; invoices: number; hours: number; billed: number; received: number }[];
}

export interface InvoiceFilters {
  status?: "" | VendorInvoiceStatus;
  search?: string;
  month?: string;
  period?: string; // month worked, "2026-10"
  vendor?: string;
}

const qs = (params: Record<string, string | undefined>) => {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) q.set(k, v);
  const s = q.toString();
  return s ? `?${s}` : "";
};

const KEY = ["vendor-invoices"] as const;

export function useVendorInvoices(filters: InvoiceFilters) {
  return useQuery({
    queryKey: [...KEY, "list", filters],
    queryFn: () => apiFetchClient.get<VendorInvoiceRow[]>(`/api/vendor-invoices${qs({ ...filters })}`),
  });
}

export function useVendorSummary() {
  return useQuery({
    queryKey: [...KEY, "summary"],
    queryFn: () => apiFetchClient.get<VendorSummary>(`/api/vendor-invoices/summary`),
  });
}

// Each invoice counts in the month its work was done. A person's amounts are
// their share of each invoice, split by line amount.
export interface MonthFigures {
  month: string; // "2026-09"
  raised: number;
  sent: number;
  paid: number;
  overdue: number;
  paymentsRecorded: number;
  invoiced: number;
  received: number;
  outstanding: number;
}

export interface MonthlyPerson {
  type: "W2" | "C2C";
  id: string;
  name: string;
  code: string;
  months: MonthFigures[];
  totals: Omit<MonthFigures, "month">;
}

export interface MonthlyReport {
  year: string;
  months: MonthFigures[];
  totals: Omit<MonthFigures, "month">;
  people: MonthlyPerson[];
}

export function useVendorInvoicesMonthly(year: string) {
  return useQuery({
    queryKey: [...KEY, "monthly", year],
    queryFn: () => apiFetchClient.get<MonthlyReport>(`/api/vendor-invoices/monthly?year=${encodeURIComponent(year)}`),
  });
}

export function useVendorDetail(name: string) {
  return useQuery({
    queryKey: [...KEY, "vendor", name],
    queryFn: () => apiFetchClient.get<VendorDetail>(`/api/vendor-invoices/vendor${qs({ name })}`),
    enabled: !!name,
  });
}

export function useVendorInvoice(id: string) {
  return useQuery({
    queryKey: [...KEY, "detail", id],
    queryFn: () => apiFetchClient.get<VendorInvoiceDetail>(`/api/vendor-invoices/${id}`),
    enabled: !!id,
  });
}

/** Invoices feed timesheets (billed state), revenue and the dashboard, so
 *  every invoice change refreshes all of them. */
function useInvalidating<TVars, TResult>(fn: (vars: TVars) => Promise<TResult>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      for (const key of [KEY, ["period-timesheets"], ["revenue"], ["dashboard"], ["employees"]]) qc.invalidateQueries({ queryKey: key });
    },
  });
}

export interface CreateInvoicesResult {
  created: { id: string; invoiceNumber: string; vendorName: string; totalAmount: number; lines: number }[];
  skipped: number;
  skippedNames: string[];
}

export const useCreateVendorInvoices = () =>
  useInvalidating((data: { timesheetIds: string[]; issueDate?: string; termsDays?: number; notes?: string }) =>
    apiFetchClient.post<CreateInvoicesResult>("/api/vendor-invoices", data));

export const useUpdateVendorInvoice = (id: string) =>
  useInvalidating((data: Record<string, unknown>) => apiFetchClient.put<VendorInvoiceDetail>(`/api/vendor-invoices/${id}`, data));

export const useSendVendorInvoice = (id: string) =>
  useInvalidating(() => apiFetchClient.post<VendorInvoiceDetail>(`/api/vendor-invoices/${id}/send`, {}));

export const useRecordVendorPayment = (id: string) =>
  useInvalidating((data: Record<string, unknown>) =>
    apiFetchClient.post<VendorInvoiceDetail>(`/api/vendor-invoices/${id}/payments`, data));

export const useDeleteVendorPayment = (id: string) =>
  useInvalidating((paymentId: string) => apiFetchClient.delete(`/api/vendor-invoices/${id}/payments/${paymentId}`));

export const useDeleteVendorInvoice = () =>
  useInvalidating((id: string) => apiFetchClient.delete(`/api/vendor-invoices/${id}`));

export interface RemindResult {
  reminded: { id: string; invoiceNumber: string; vendorName: string; outstandingAmount: number; dueDate: string; email: string | null }[];
  skipped: number;
}

/** Logs a reminder on each sent, unpaid invoice; the email is drafted in the
 *  user's mail app from the result. */
export const useRemindVendorInvoices = () =>
  useInvalidating((ids: string[]) => apiFetchClient.post<RemindResult>("/api/vendor-invoices/remind", { ids }));

/** Pays off the full balance of each selected sent invoice. */
export const useMarkVendorInvoicesPaid = () =>
  useInvalidating((data: { ids: string[]; paymentDate: string; method?: string; reference?: string }) =>
    apiFetchClient.post<{ paid: number; skipped: number }>("/api/vendor-invoices/mark-paid", data));
