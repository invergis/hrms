"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetchClient } from "@/lib/api-client-browser";

export interface PayrollListItem {
  id: string;
  payrollCode: string;
  employeeId: string;
  employee: { id: string; name: string; initials: string };
  department: string;
  periodStart: string;
  periodEnd: string;
  payrollDate: string;
  method: string;
  status: string;
  gross: number;
  net: number;
  expense: number;
  totalPay: number;
  taxWithheld: number;
  otherDeductions: number;
  netPay: number;
  employerLiability: number;
  otherEmployerCosts: number;
  totalExpenses: number;
  employerBalance: number;
  employerPaymentStatus: "NOT_DUE" | "UNPAID" | "PARTIAL" | "PAID";
  checkNumber?: string | null;
  bankRef?: string | null;
}

export interface PayrollListResult {
  items: PayrollListItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface PayrollSummary {
  totalPay: number;
  totalTaxWithheld: number;
  totalNet: number;
  totalEmployerLiability: number;
  totalExpense: number;
  employerLiabilityUnpaid: number;
  uniqueEmployees: number;
  pending: number;
  completed: number;
}

export interface PayrollListParams {
  search?: string;
  department?: string;
  employeeId?: string;
  status?: string;
  method?: string;
  periodStart?: string;
  periodEnd?: string;
  checkDate?: string;
  sort?: "newest" | "oldest" | "grossHigh" | "netHigh";
  page?: number;
  pageSize?: number;
}

function buildQuery(params: PayrollListParams) {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== "") q.set(k, String(v));
  });
  const qs = q.toString();
  return qs ? `?${qs}` : "";
}

/** Payroll changes reach Expenses, the dashboard and employee profitability. */
function invalidatePayrollViews(qc: ReturnType<typeof useQueryClient>) {
  for (const queryKey of [["payroll"], ["expenses"], ["dashboard"], ["employees"]]) {
    qc.invalidateQueries({ queryKey });
  }
}

export function usePayrollList(params: PayrollListParams) {
  return useQuery({
    queryKey: ["payroll", params],
    queryFn: () => apiFetchClient.get<PayrollListResult>(`/api/payroll${buildQuery(params)}`),
  });
}

export function usePayrollSummary() {
  return useQuery({
    queryKey: ["payroll", "summary"],
    queryFn: () => apiFetchClient.get<PayrollSummary>(`/api/payroll/summary`),
  });
}

export function useCreatePayroll() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => apiFetchClient.post("/api/payroll", data),
    onSuccess: () => invalidatePayrollViews(qc),
  });
}

export function useUpdatePayroll(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => apiFetchClient.put(`/api/payroll/${id}`, data),
    onSuccess: () => invalidatePayrollViews(qc),
  });
}

export function useDuplicatePayroll() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetchClient.post(`/api/payroll/${id}/duplicate`),
    onSuccess: () => invalidatePayrollViews(qc),
  });
}

export function useDeletePayroll() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetchClient.delete(`/api/payroll/${id}`),
    onSuccess: () => invalidatePayrollViews(qc),
  });
}

export interface PayPeriod {
  key: string;
  periodStart: string;
  periodEnd: string;
  count: number;
  pending: number;
}

/** Only periods that actually have records, so the filter never comes back empty. */
export function usePayPeriods() {
  return useQuery({
    queryKey: ["payroll", "periods"],
    queryFn: () => apiFetchClient.get<PayPeriod[]>("/api/payroll/periods"),
  });
}

export function useApprovePayroll() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (ids: string[]) =>
      apiFetchClient.post<{ approved: number; skipped: number; totalNet: number; skippedCodes: string[] }>(
        "/api/payroll/approve", { ids },
      ),
    onSuccess: () => invalidatePayrollViews(qc),
  });
}

export function usePayEmployerLiability() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (target: { ids?: string[]; periodStart?: string; periodEnd?: string }) =>
      apiFetchClient.post<{ paid: number; totalPaid: number }>("/api/payroll/employer-liability/pay", target),
    onSuccess: () => invalidatePayrollViews(qc),
  });
}

export interface PayrollReportRow {
  key: string;
  label: string;
  records: number;
  totalPay: number;
  taxWithheld: number;
  otherDeductions: number;
  netPay: number;
  employerLiability: number;
  otherEmployerCosts: number;
  totalExpenses: number;
  employerBalance: number;
}

export function usePayrollReport(groupBy: "month" | "employee") {
  return useQuery({
    queryKey: ["payroll", "report", groupBy],
    queryFn: () => apiFetchClient.get<{ groupBy: string; rows: PayrollReportRow[] }>(`/api/payroll/report?groupBy=${groupBy}`),
  });
}
