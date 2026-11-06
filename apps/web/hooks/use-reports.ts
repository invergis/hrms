"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetchClient } from "@/lib/api-client-browser";

export interface ReportListItem {
  id: string;
  reportCode: string;
  name: string;
  type: string;
  status: string;
  generatedAt: string;
  generatedBy: { id: string; name: string };
  dateFrom?: string | null;
  dateTo?: string | null;
  department?: string | null;
  groupBy?: string | null;
}

export interface ReportPreview {
  totals: {
    totalRevenue: number;
    totalCost: number;
    totalProfit: number;
    payrollCost: number;
    employerLiability: number;
    employerLiabilityUnpaid: number;
    expenseCost: number;
    margin: number;
    employeeCount: number;
    payrollCount: number;
    expenseCount: number;
    revenueCount: number;
    c2cPaymentCount: number;
    c2cPaymentTotal: number;
  };
  grouped: { key: string; revenue: number; cost: number; profit: number }[];
  records: { employees: any[]; payroll: any[]; expenses: any[]; revenue: any[]; c2cPayments: any[] };
}

function buildQuery(params: Record<string, unknown>) {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== "") q.set(k, String(v)); });
  const qs = q.toString();
  return qs ? `?${qs}` : "";
}

export function useReports(params: Record<string, unknown>) {
  return useQuery({
    queryKey: ["reports", params],
    queryFn: () => apiFetchClient.get<{ items: ReportListItem[]; total: number; page: number; pageSize: number }>(`/api/reports${buildQuery(params)}`),
  });
}

export function useReportTypes() {
  return useQuery({
    queryKey: ["reports", "types"],
    queryFn: () => apiFetchClient.get<string[]>(`/api/reports/types`),
  });
}

export function useReportPreview() {
  return useMutation({
    mutationFn: (filters: Record<string, unknown>) => apiFetchClient.post<ReportPreview>("/api/reports/preview", filters),
  });
}

export function useCreateReport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => apiFetchClient.post("/api/reports", data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["reports"] }),
  });
}

export function useDeleteReport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetchClient.delete(`/api/reports/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["reports"] }),
  });
}

export function useExportReport() {
  return useMutation({
    mutationFn: (id: string) => apiFetchClient.get<{ filename: string; csv: string }>(`/api/reports/${id}/export`),
    onSuccess: (data) => {
      // Trigger a browser download of the returned CSV.
      const blob = new Blob([data.csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = data.filename;
      link.click();
      URL.revokeObjectURL(url);
    },
  });
}
