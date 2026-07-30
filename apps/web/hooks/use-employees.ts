"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetchClient } from "@/lib/api-client-browser";
import type { EmployeeInput, EmployeeDeleteInput } from "@invergis/shared";

export interface EmployeeListItem {
  id: string;
  employeeCode: string;
  name: string;
  initials: string;
  department: string;
  status: "ACTIVE" | "INACTIVE";
  employment: string;
  startDate: string;
  deleted: "NONE" | "SOFT" | "PERMANENT";
  photoS3Key: string | null;
  payrollCost: number;
  expenseCost: number;
  revenue: number;
  profit: number;
  margin: number;
}

export interface EmployeeListResult {
  items: EmployeeListItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface EmployeeListParams {
  search?: string;
  department?: string;
  status?: string;
  includeDeleted?: boolean;
  sortBy?: "name" | "department" | "startDate" | "profit";
  sortDir?: "asc" | "desc";
  page?: number;
  pageSize?: number;
}

function buildQuery(params: EmployeeListParams) {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== "") q.set(k, String(v));
  });
  const qs = q.toString();
  return qs ? `?${qs}` : "";
}

export function useEmployees(params: EmployeeListParams) {
  return useQuery({
    queryKey: ["employees", params],
    queryFn: () => apiFetchClient.get<EmployeeListResult>(`/api/employees${buildQuery(params)}`),
  });
}

export function useEmployee(id: string | undefined) {
  return useQuery({
    queryKey: ["employees", id],
    queryFn: () => apiFetchClient.get(`/api/employees/${id}`),
    enabled: !!id,
  });
}

export function useRelatedCounts(id: string | undefined) {
  return useQuery({
    queryKey: ["employees", id, "related-counts"],
    queryFn: () => apiFetchClient.get<{ payroll: number; expenses: number; revenue: number; reports: number; hasRelated: boolean }>(
      `/api/employees/${id}/related-counts`,
    ),
    enabled: !!id,
  });
}

export function useCreateEmployee() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: EmployeeInput) => apiFetchClient.post("/api/employees", data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["employees"] }),
  });
}

export function useUpdateEmployee(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: EmployeeInput) => apiFetchClient.put(`/api/employees/${id}`, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["employees"] }),
  });
}

export function useDeleteEmployee() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...data }: EmployeeDeleteInput & { id: string }) => apiFetchClient.post(`/api/employees/${id}/delete`, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["employees"] }),
  });
}

export function useBulkDeleteEmployees() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ ids, ...data }: EmployeeDeleteInput & { ids: string[] }) => apiFetchClient.post(`/api/employees/bulk-delete`, { ids, ...data }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["employees"] }),
  });
}

export function useRestoreEmployee() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetchClient.post(`/api/employees/${id}/restore`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["employees"] }),
  });
}

export function useUploadPhoto(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (file: File) => {
      const { uploadUrl, key } = await apiFetchClient.post<{ uploadUrl: string; key: string }>(`/api/employees/${id}/photo-presign`, {
        contentType: file.type,
      });
      await fetch(uploadUrl, { method: "PUT", body: file, headers: { "Content-Type": file.type } });
      return apiFetchClient.put(`/api/employees/${id}/photo`, { photoS3Key: key });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["employees"] });
      qc.invalidateQueries({ queryKey: ["employees", id] });
    },
  });
}
