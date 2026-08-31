"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetchClient } from "@/lib/api-client-browser";

// C2C's own Client directory — deliberately separate from the Bench
// Sales/Recruitment Vendor/Client tables (see hooks/use-bench-partners.ts).
export interface C2CVendor {
  id: string;
  vendorCode: string;
  name: string;
  contactName?: string | null;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  status: "ACTIVE" | "INACTIVE" | "BLACKLISTED";
  notes?: string | null;
}

export interface C2CVendorListResult {
  items: C2CVendor[];
  total: number;
  page: number;
  pageSize: number;
}

export interface C2CVendorListParams {
  search?: string;
  status?: string;
  page?: number;
  pageSize?: number;
}

function q(params: C2CVendorListParams) {
  const s = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== "") s.set(k, String(v)); });
  const qs = s.toString();
  return qs ? `?${qs}` : "";
}

const invalidate = (qc: ReturnType<typeof useQueryClient>) => qc.invalidateQueries({ queryKey: ["c2c", "vendors"] });

export function useC2CVendors(params: C2CVendorListParams = {}) {
  return useQuery({
    queryKey: ["c2c", "vendors", params],
    queryFn: () => apiFetchClient.get<C2CVendorListResult>(`/api/c2c/vendors${q(params)}`),
  });
}

export function useC2CVendor(id: string | undefined) {
  return useQuery({
    queryKey: ["c2c", "vendors", id],
    queryFn: () => apiFetchClient.get<C2CVendor>(`/api/c2c/vendors/${id}`),
    enabled: !!id,
  });
}

export function useCreateC2CVendor() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => apiFetchClient.post<C2CVendor>("/api/c2c/vendors", data),
    onSuccess: () => invalidate(qc),
  });
}

export function useUpdateC2CVendor(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => apiFetchClient.put<C2CVendor>(`/api/c2c/vendors/${id}`, data),
    onSuccess: () => invalidate(qc),
  });
}

export function useDeleteC2CVendor() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetchClient.delete(`/api/c2c/vendors/${id}`),
    onSuccess: () => invalidate(qc),
  });
}
