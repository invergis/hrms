"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetchClient } from "@/lib/api-client-browser";

export interface ImportIssue {
  level: "error" | "warning";
  field: string;
  message: string;
}

export interface ImportItem {
  id: string;
  rowNumber: number;
  rawName: string;
  rawDepartment: string | null;
  rawPaymentDetails: string | null;
  employeeId: string | null;
  employee?: { id: string; name: string; employeeCode: string; department: string; status: string } | null;
  matchMethod: string | null;
  matchConfidence: string | null;
  checkDate: string;
  periodStart: string;
  periodEnd: string;
  hours: string | number;
  grossPay: string | number;
  tax: string | number;
  deductions: string | number;
  netPay: string | number;
  employerLiability: string | number;
  totalExpense: string | number;
  status: "VALID" | "WARNING" | "ERROR" | "SKIPPED" | "IMPORTED";
  issues: ImportIssue[];
  wasEdited: boolean;
}

export interface PayrollImport {
  id: string;
  fileName: string;
  fileSizeBytes: number;
  payFrequency: string;
  periodStart: string;
  periodEnd: string;
  checkDate: string;
  totalRows: number;
  validRows: number;
  warningRows: number;
  errorRows: number;
  totalGross: string | number;
  totalTax: string | number;
  totalDeductions: string | number;
  totalNet: string | number;
  totalEmployerLiability: string | number;
  totalExpense: string | number;
  status: "PARSING" | "REVIEW" | "COMMITTED" | "CANCELLED" | "FAILED";
  uploadedByName: string | null;
  committedAt: string | null;
  createdAt: string;
  items: ImportItem[];
  parseWarnings?: string[];
}

export function useImportHistory(page = 1, pageSize = 20) {
  return useQuery({
    queryKey: ["payroll-imports", page, pageSize],
    queryFn: () => apiFetchClient.get<{ items: PayrollImport[]; total: number }>(
      `/api/payroll/imports?page=${page}&pageSize=${pageSize}`,
    ),
  });
}

export function useImport(id: string | undefined) {
  return useQuery({
    queryKey: ["payroll-imports", id],
    queryFn: () => apiFetchClient.get<PayrollImport>(`/api/payroll/imports/${id}`),
    enabled: !!id,
  });
}

export function useMatchableEmployees() {
  return useQuery({
    queryKey: ["payroll-imports", "employees"],
    queryFn: () => apiFetchClient.get<{ id: string; name: string; employeeCode: string; department: string; status: string }[]>(
      "/api/payroll/imports/employees",
    ),
    staleTime: 5 * 60_000,
  });
}

/**
 * Uploads via FormData rather than the JSON client, and goes straight to the
 * proxy so the multipart body isn't re-encoded.
 */
export function useUploadPayrollFile() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (file: File) => {
      const form = new FormData();
      form.append("file", file);

      const res = await fetch("/api/proxy/api/payroll/imports", { method: "POST", body: form });

      if (res.status === 401) {
        window.location.href = "/login?expired=1";
        throw new Error("Your session expired.");
      }
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.message ?? "The file could not be imported.");
      }
      return res.json() as Promise<PayrollImport>;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["payroll-imports"] }),
  });
}

export function useUpdateImportItem(importId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ itemId, ...patch }: { itemId: string } & Record<string, unknown>) =>
      apiFetchClient.put(`/api/payroll/imports/${importId}/items/${itemId}`, patch),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["payroll-imports", importId] }),
  });
}

export function useCommitImport(importId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => apiFetchClient.post<{ created: number }>(`/api/payroll/imports/${importId}/commit`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["payroll-imports"] });
      qc.invalidateQueries({ queryKey: ["payroll"] });
    },
  });
}

export function useCancelImport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetchClient.delete(`/api/payroll/imports/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["payroll-imports"] }),
  });
}
