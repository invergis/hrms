"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetchClient } from "@/lib/api-client-browser";

export interface RevenueListItem {
  id: string;
  revenueCode: string;
  employeeId: string | null;
  employee: { id: string; name: string; initials: string } | null;
  consultantId: string | null;
  consultant: { id: string; name: string; initials: string } | null;
  /** Set when the record was raised by a vendor invoice, which then owns it. */
  vendorInvoiceLine: { invoice: { id: string; invoiceNumber: string } } | null;
  department: string;
  client: string;
  project?: string | null;
  invoiceNumber: string;
  invoiceDate: string;
  dueDate?: string | null;
  hoursWorked: string | number;
  billingRate: string | number;
  currency: string;
  paymentStatus: string;
  receivedDate?: string | null;
  amountReceived: string | number;
  paymentMethod: string;
  taxAmount: string | number;
  discount: string | number;
  revenueAmount: string | number;
  netRevenue: string | number;
  outstandingAmount: string | number;
  description?: string | null;
  notes?: string | null;
}

export interface RevenueSummary {
  totalRevenue: number;
  w2Revenue: number;
  c2cRevenue: number;
  netRevenue: number;
  received: number;
  w2Received: number;
  c2cReceived: number;
  outstanding: number;
  invoiceCount: number;
  overdueCount: number;
  overdueAmount: number;
}

/** These figures feed the dashboard and each employee's financial summary. */
function invalidateMoneyViews(qc: ReturnType<typeof useQueryClient>) {
  for (const queryKey of [["revenue"], ["dashboard"], ["employees"]]) qc.invalidateQueries({ queryKey });
}

function buildQuery(params: Record<string, unknown>) {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== "") q.set(k, String(v)); });
  const qs = q.toString();
  return qs ? `?${qs}` : "";
}

export function useRevenueList(params: Record<string, unknown>) {
  return useQuery({
    queryKey: ["revenue", params],
    queryFn: () => apiFetchClient.get<{ items: RevenueListItem[]; total: number; page: number; pageSize: number }>(`/api/revenue${buildQuery(params)}`),
  });
}

export function useRevenueSummary() {
  return useQuery({
    queryKey: ["revenue", "summary"],
    queryFn: () => apiFetchClient.get<RevenueSummary>(`/api/revenue/summary`),
  });
}

export function useRevenueClients() {
  return useQuery({
    queryKey: ["revenue", "clients"],
    queryFn: () => apiFetchClient.get<string[]>(`/api/revenue/clients`),
  });
}

export function useCreateRevenue() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => apiFetchClient.post("/api/revenue", data),
    onSuccess: () => invalidateMoneyViews(qc),
  });
}

export function useUpdateRevenue(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => apiFetchClient.put(`/api/revenue/${id}`, data),
    onSuccess: () => invalidateMoneyViews(qc),
  });
}

export function useDeleteRevenue() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetchClient.delete(`/api/revenue/${id}`),
    onSuccess: () => invalidateMoneyViews(qc),
  });
}
