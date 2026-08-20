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
}

export interface PayrollListResult {
  items: PayrollListItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface PayrollSummary {
  totalGross: number;
  totalNet: number;
  totalExpense: number;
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

export function usePayrollRecord(id: string | undefined) {
  return useQuery({
    queryKey: ["payroll", id],
    queryFn: () => apiFetchClient.get(`/api/payroll/${id}`),
    enabled: !!id,
  });
}

export function useCreatePayroll() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => apiFetchClient.post("/api/payroll", data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["payroll"] }),
  });
}

export function useUpdatePayroll(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => apiFetchClient.put(`/api/payroll/${id}`, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["payroll"] }),
  });
}

export function useDuplicatePayroll() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetchClient.post(`/api/payroll/${id}/duplicate`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["payroll"] }),
  });
}

export function useDeletePayroll() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetchClient.delete(`/api/payroll/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["payroll"] }),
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
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["payroll"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}
