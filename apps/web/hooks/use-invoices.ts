"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetchClient } from "@/lib/api-client-browser";
import type { TimesheetEmployee, TimesheetVendor } from "./use-timesheets";

export interface InvoiceLineItem {
  id: string; employeeId: string; timesheetId: string;
  hoursWorked: string | number; rate: string | number; subtotal: string | number;
  employee: TimesheetEmployee;
}

export type InvoiceStatus = "DRAFT" | "SENT" | "PAID" | "OVERDUE";

export interface InvoicePeriod {
  start: string; end: string; label: string;
}

function toPeriod(periodStart: string, periodEnd: string): InvoicePeriod {
  const label = new Date(periodStart).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
  return { start: periodStart, end: periodEnd, label };
}

export interface Invoice {
  id: string; vendorId: string; invoiceNumber: string; invoiceDate: string;
  periodStart: string; periodEnd: string;
  totalAmount: string | number; status: InvoiceStatus;
  sentDate?: string | null; paidDate?: string | null; notes?: string | null;
  vendor: TimesheetVendor & { contactName?: string | null; email?: string | null };
  lineItems: InvoiceLineItem[];
}

export interface EmployeeInvoiceHistoryRow {
  invoiceId: string; invoiceNumber: string; invoiceDate: string;
  periodStart: string; periodEnd: string;
  status: InvoiceStatus; vendor: TimesheetVendor;
  hoursWorked: string | number; rate: string | number; subtotal: string | number;
}

type Paged<T> = { items: T[]; total: number; page: number; pageSize: number };

function q(params: Record<string, unknown>) {
  const s = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== "" && v !== false) s.set(k, String(v)); });
  const qs = s.toString();
  return qs ? `?${qs}` : "";
}

const invalidate = (qc: ReturnType<typeof useQueryClient>) => {
  qc.invalidateQueries({ queryKey: ["employees", "invoices"] });
  qc.invalidateQueries({ queryKey: ["employees", "timesheets"] });
};

export function useInvoices(params: Record<string, unknown>) {
  return useQuery({
    queryKey: ["employees", "invoices", params],
    queryFn: () => apiFetchClient.get<Paged<Invoice>>(`/api/employees/invoices${q(params)}`),
  });
}

export function useInvoice(id?: string) {
  return useQuery({
    queryKey: ["employees", "invoices", id],
    queryFn: () => apiFetchClient.get<Invoice>(`/api/employees/invoices/${id}`),
    enabled: !!id,
  });
}

export function useInvoiceHistoryByEmployee(employeeId?: string) {
  return useQuery({
    queryKey: ["employees", "invoices", "employee", employeeId],
    queryFn: () => apiFetchClient.get<EmployeeInvoiceHistoryRow[]>(`/api/employees/invoices/employee/${employeeId}`),
    enabled: !!employeeId,
  });
}

export function useGenerateInvoice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { vendorId: string; periodStart: string }) => apiFetchClient.post<Invoice>("/api/employees/invoices/generate", data),
    onSuccess: () => invalidate(qc),
  });
}

export function useUpdateInvoice(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => apiFetchClient.put<Invoice>(`/api/employees/invoices/${id}`, data),
    onSuccess: () => invalidate(qc),
  });
}

export function useDeleteInvoice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetchClient.delete(`/api/employees/invoices/${id}`),
    onSuccess: () => invalidate(qc),
  });
}

export { toPeriod };
