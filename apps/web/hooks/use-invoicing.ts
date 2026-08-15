"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetchClient } from "@/lib/api-client-browser";

export interface InvoicingEmployee {
  id: string; name: string; initials: string; employeeCode: string;
  hourlyRate?: string | number | null; status: string;
}
export interface InvoicingVendor {
  id: string; name: string; vendorCode: string; billingCycle: string;
  contactName?: string | null; email?: string | null;
}

export interface VendorAssignment {
  id: string; employeeId: string; vendorId: string;
  startDate: string; endDate: string | null; notes?: string | null;
  employee: InvoicingEmployee; vendor: InvoicingVendor;
}

export interface WorkHourEntry {
  id: string; employeeId: string; vendorId: string; workDate: string;
  hours: string | number; source: "MANUAL" | "IMPORTED"; notes?: string | null;
  invoiceLineItemId: string | null;
  employee: InvoicingEmployee; vendor: InvoicingVendor;
}

export interface InvoiceLineItem {
  id: string; employeeId: string; hoursWorked: string | number; rate: string | number; subtotal: string | number;
  employee: InvoicingEmployee;
}

export type InvoiceStatus = "DRAFT" | "SENT" | "PAID" | "OVERDUE";

export interface Invoice {
  id: string; vendorId: string; invoiceNumber: string; invoiceDate: string;
  billingPeriodStart: string; billingPeriodEnd: string; billingPeriodLabel: string;
  totalAmount: string | number; status: InvoiceStatus;
  sentDate?: string | null; paidDate?: string | null; notes?: string | null;
  vendor: InvoicingVendor; lineItems: InvoiceLineItem[];
}

export interface EmployeeDashboardRow {
  employee: InvoicingEmployee;
  currentVendors: InvoicingVendor[];
  hoursThisMonth: number;
  lastInvoice: { id: string; invoiceNumber: string; invoiceDate: string; status: InvoiceStatus; billingPeriodLabel: string } | null;
}

export interface VendorDashboardRow extends InvoicingVendor {
  activeAssignments: number;
  lastInvoice: { id: string; invoiceNumber: string; invoiceDate: string; status: InvoiceStatus; billingPeriodLabel: string; totalAmount: string | number } | null;
}

export interface EmployeeInvoiceHistoryRow {
  invoiceId: string; invoiceNumber: string; invoiceDate: string; billingPeriodLabel: string;
  status: InvoiceStatus; vendor: InvoicingVendor;
  hoursWorked: string | number; rate: string | number; subtotal: string | number;
}

function q(params: Record<string, unknown>) {
  const s = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== "" && v !== false) s.set(k, String(v)); });
  const qs = s.toString();
  return qs ? `?${qs}` : "";
}

type Paged<T> = { items: T[]; total: number; page: number; pageSize: number };

const invalidate = (qc: ReturnType<typeof useQueryClient>) => qc.invalidateQueries({ queryKey: ["invoicing"] });

// ---------------------------------------------------------------- Dashboards

export function useEmployeesDashboard() {
  return useQuery({
    queryKey: ["invoicing", "employees-dashboard"],
    queryFn: () => apiFetchClient.get<EmployeeDashboardRow[]>("/api/invoicing/employees-dashboard"),
  });
}

export function useVendorsDashboard() {
  return useQuery({
    queryKey: ["invoicing", "vendors-dashboard"],
    queryFn: () => apiFetchClient.get<VendorDashboardRow[]>("/api/invoicing/vendors-dashboard"),
  });
}

// ---------------------------------------------------------- Vendor assignments

export function useVendorAssignments(params: Record<string, unknown>) {
  return useQuery({
    queryKey: ["invoicing", "assignments", params],
    queryFn: () => apiFetchClient.get<VendorAssignment[]>(`/api/invoicing/assignments${q(params)}`),
  });
}

export function useCreateVendorAssignment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => apiFetchClient.post<VendorAssignment>("/api/invoicing/assignments", data),
    onSuccess: () => invalidate(qc),
  });
}

export function useEndVendorAssignment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, endDate }: { id: string; endDate: string }) =>
      apiFetchClient.post<VendorAssignment>(`/api/invoicing/assignments/${id}/end`, { endDate }),
    onSuccess: () => invalidate(qc),
  });
}

export function useDeleteVendorAssignment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetchClient.delete(`/api/invoicing/assignments/${id}`),
    onSuccess: () => invalidate(qc),
  });
}

// -------------------------------------------------------------- Work hours

export function useWorkHourEntries(params: Record<string, unknown>) {
  return useQuery({
    queryKey: ["invoicing", "work-hours", params],
    queryFn: () => apiFetchClient.get<Paged<WorkHourEntry>>(`/api/invoicing/work-hours${q(params)}`),
  });
}

export function useCreateWorkHourEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => apiFetchClient.post<WorkHourEntry>("/api/invoicing/work-hours", data),
    onSuccess: () => invalidate(qc),
  });
}

export function useUpdateWorkHourEntry(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => apiFetchClient.put<WorkHourEntry>(`/api/invoicing/work-hours/${id}`, data),
    onSuccess: () => invalidate(qc),
  });
}

export function useDeleteWorkHourEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetchClient.delete(`/api/invoicing/work-hours/${id}`),
    onSuccess: () => invalidate(qc),
  });
}

export interface ImportResult { createdCount: number; errors: { rowNumber: number; message: string }[]; }

/** Uploads via FormData rather than the JSON client, straight to the proxy
 *  so the multipart body isn't re-encoded — same pattern as payroll import. */
export function useImportWorkHours() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (file: File) => {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/proxy/api/invoicing/work-hours/import", { method: "POST", body: form });
      if (res.status === 401) {
        window.location.href = "/login?expired=1";
        throw new Error("Your session expired.");
      }
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.message ?? "The file could not be imported.");
      }
      return res.json() as Promise<ImportResult>;
    },
    onSuccess: () => invalidate(qc),
  });
}

// ---------------------------------------------------------------- Invoices

export function useInvoices(params: Record<string, unknown>) {
  return useQuery({
    queryKey: ["invoicing", "invoices", params],
    queryFn: () => apiFetchClient.get<Paged<Invoice>>(`/api/invoicing/invoices${q(params)}`),
  });
}

export function useInvoice(id?: string) {
  return useQuery({
    queryKey: ["invoicing", "invoices", id],
    queryFn: () => apiFetchClient.get<Invoice>(`/api/invoicing/invoices/${id}`),
    enabled: !!id,
  });
}

export function useInvoiceHistoryByEmployee(employeeId?: string) {
  return useQuery({
    queryKey: ["invoicing", "invoices", "employee", employeeId],
    queryFn: () => apiFetchClient.get<EmployeeInvoiceHistoryRow[]>(`/api/invoicing/invoices/employee/${employeeId}`),
    enabled: !!employeeId,
  });
}

export function useInvoiceHistoryByVendor(vendorId?: string) {
  return useQuery({
    queryKey: ["invoicing", "invoices", "vendor", vendorId],
    queryFn: () => apiFetchClient.get<Invoice[]>(`/api/invoicing/invoices/vendor/${vendorId}`),
    enabled: !!vendorId,
  });
}

export function useGenerateInvoice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => apiFetchClient.post<Invoice>("/api/invoicing/invoices/generate", data),
    onSuccess: () => invalidate(qc),
  });
}

export function useUpdateInvoice(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => apiFetchClient.put<Invoice>(`/api/invoicing/invoices/${id}`, data),
    onSuccess: () => invalidate(qc),
  });
}

export function useDeleteInvoice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetchClient.delete(`/api/invoicing/invoices/${id}`),
    onSuccess: () => invalidate(qc),
  });
}
