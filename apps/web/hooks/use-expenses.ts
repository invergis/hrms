"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetchClient } from "@/lib/api-client-browser";

export interface ExpenseListItem {
  id: string;
  expenseCode: string;
  employeeId: string | null;
  employee: { id: string; name: string; initials: string } | null;
  department: string;
  category: string;
  vendor: string;
  amount: string | number;
  currency: string;
  approvalStatus: string;
  paymentMethod: string;
  expenseDate: string;
  project?: string | null;
  client?: string | null;
  description?: string | null;
  notes?: string | null;
  payrollRecordId?: string | null;
  payrollRecord?: { id: string; payrollCode: string; status: string } | null;
}

export interface ExpenseSummary {
  totalAmount: number;
  recordCount: number;
  pendingCount: number;
  pendingAmount: number;
  approvedCount: number;
  paidAmount: number;
  payrollCompensation: number;
  employerLiability: number;
  otherEmployerCosts: number;
  operatingExpenses: number;
  employerLiabilityUnpaid: number;
}

function buildQuery(params: Record<string, unknown>) {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== "") q.set(k, String(v)); });
  const qs = q.toString();
  return qs ? `?${qs}` : "";
}

export function useExpenses(params: Record<string, unknown>) {
  return useQuery({
    queryKey: ["expenses", params],
    queryFn: () => apiFetchClient.get<{ items: ExpenseListItem[]; total: number; page: number; pageSize: number }>(`/api/expenses${buildQuery(params)}`),
  });
}

export function useExpenseSummary() {
  return useQuery({
    queryKey: ["expenses", "summary"],
    queryFn: () => apiFetchClient.get<ExpenseSummary>(`/api/expenses/summary`),
  });
}

export function useCreateExpense() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => apiFetchClient.post("/api/expenses", data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["expenses"] }),
  });
}

export function useUpdateExpense(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => apiFetchClient.put(`/api/expenses/${id}`, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["expenses"] }),
  });
}

export function useSetExpenseApproval() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, approvalStatus }: { id: string; approvalStatus: string }) =>
      apiFetchClient.post(`/api/expenses/${id}/approval`, { approvalStatus }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["expenses"] }),
  });
}

export function useDeleteExpense() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetchClient.delete(`/api/expenses/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["expenses"] }),
  });
}
