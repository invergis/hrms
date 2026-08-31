"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetchClient } from "@/lib/api-client-browser";
import type { C2CConsultantInput } from "@invergis/shared";

export type C2CStatus = "ACTIVE" | "INACTIVE" | "COMPLETED";

export interface C2CPartnerRef {
  id: string;
  name: string;
}

export interface C2CConsultantListItem {
  id: string;
  consultantCode: string;
  name: string;
  initials: string;
  email?: string | null;
  phone?: string | null;
  employerVendorId: string;
  employerVendor: C2CPartnerRef;
  clientId: string;
  client: C2CPartnerRef;
  project?: string | null;
  startDate: string;
  endDate?: string | null;
  billingRate: string | number;
  payRate: string | number;
  paymentTerms?: string | null;
  status: C2CStatus;
  notes?: string | null;
  totalHours: number;
  revenue: number;
  cost: number;
  profit: number;
  margin: number;
}

export interface C2CConsultantListResult {
  items: C2CConsultantListItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface C2CConsultantListParams {
  search?: string;
  employerVendorId?: string;
  clientId?: string;
  project?: string;
  status?: string;
  sortBy?: "name" | "startDate" | "profit";
  sortDir?: "asc" | "desc";
  page?: number;
  pageSize?: number;
}

function buildQuery(params: C2CConsultantListParams) {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== "") q.set(k, String(v)); });
  const qs = q.toString();
  return qs ? `?${qs}` : "";
}

const invalidate = (qc: ReturnType<typeof useQueryClient>) => qc.invalidateQueries({ queryKey: ["c2c", "consultants"] });

export function useC2CConsultants(params: C2CConsultantListParams) {
  return useQuery({
    queryKey: ["c2c", "consultants", params],
    queryFn: () => apiFetchClient.get<C2CConsultantListResult>(`/api/c2c/consultants${buildQuery(params)}`),
  });
}

export function useC2CConsultant(id: string | undefined) {
  return useQuery({
    queryKey: ["c2c", "consultants", id],
    queryFn: () => apiFetchClient.get<C2CConsultantListItem>(`/api/c2c/consultants/${id}`),
    enabled: !!id,
  });
}

export function useC2CConsultantFacets() {
  return useQuery({
    queryKey: ["c2c", "consultants", "facets"],
    queryFn: () => apiFetchClient.get<{ projects: string[] }>("/api/c2c/consultants/facets"),
  });
}

export function useCreateC2CConsultant() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: C2CConsultantInput) => apiFetchClient.post("/api/c2c/consultants", data),
    onSuccess: () => invalidate(qc),
  });
}

export function useUpdateC2CConsultant(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: C2CConsultantInput) => apiFetchClient.put(`/api/c2c/consultants/${id}`, data),
    onSuccess: () => invalidate(qc),
  });
}

export function useDeleteC2CConsultant() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetchClient.delete(`/api/c2c/consultants/${id}`),
    onSuccess: () => invalidate(qc),
  });
}
