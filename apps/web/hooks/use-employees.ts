"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetchClient } from "@/lib/api-client-browser";
import type { EmployeeInput, EmployeeDeleteInput } from "@invergis/shared";

export type EmploymentType = "FULL_TIME" | "PART_TIME" | "CONTRACT" | "INTERN";
export type WorkMode = "ONSITE" | "HYBRID" | "REMOTE" | "ANY";

export interface EmployeeListItem {
  id: string;
  employeeCode: string;
  name: string;
  initials: string;
  title?: string | null;
  email?: string | null;
  workLocation?: string | null;
  workMode?: WorkMode | null;
  department: string;
  status: "ACTIVE" | "INACTIVE";
  employment: string;
  startDate: string;
  deleted: "NONE" | "SOFT" | "PERMANENT";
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

export type EmployeeSort = "name" | "title" | "department" | "startDate" | "profit";

export interface EmployeeListParams {
  search?: string;
  department?: string;
  employment?: string;
  /** ACTIVE, INACTIVE, or DELETED for removed employees only. */
  status?: string;
  includeDeleted?: boolean;
  sortBy?: EmployeeSort;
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

export interface EmployeeSummary {
  total: number; active: number; inactive: number; deleted: number;
  onVisa: number; topVisaType: string | null; topVisaCount: number;
  departments: { name: string; count: number }[];
}

export interface EmployeeDocument {
  id: string; docType: string; fileName: string; s3Key: string;
  sizeBytes?: number | null; status: "PENDING" | "VERIFIED" | "REJECTED"; createdAt: string;
}

export interface EmployeeActivity {
  id: string; action: string; details?: string | null;
  actorName?: string | null; createdAt: string;
}

export interface EmployeeDetail {
  id: string;
  employeeCode: string;
  name: string;
  initials: string;
  title?: string | null;
  department: string;
  employment: EmploymentType;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  workLocation?: string | null;
  workMode?: WorkMode | null;
  startDate: string;
  dob?: string | null;
  gender?: string | null;
  status: "ACTIVE" | "INACTIVE";
  annualSalary: number | string;
  visa?: string | null;
  emergencyContact?: string | null;
  hourlyRate?: number | string | null;
  vendorRate?: number | string | null;
  ssnMasked?: string | null;
  deleted?: "NONE" | "SOFT" | "PERMANENT";
  payrollCost: number;
  expenseCost: number;
  revenue: number;
  profit: number;
  invoiceTotal?: number;
  invoiceCount?: number;
  paymentsReceived?: number;
  outstanding?: number;
  cashSurplus?: number;
  trends?: {
    payroll?: number | null; revenue?: number | null; profit?: number | null;
    invoices?: number | null; payments?: number | null;
  };
}

export function useEmployeeDocuments(employeeId: string) {
  const qc = useQueryClient();
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["employees", employeeId, "documents"] });
    qc.invalidateQueries({ queryKey: ["employees", employeeId, "activity"] });
  };

  return {
    list: useQuery({
      queryKey: ["employees", employeeId, "documents"],
      queryFn: () => apiFetchClient.get<EmployeeDocument[]>(`/api/employees/${employeeId}/documents`),
      enabled: !!employeeId,
    }),
    add: useMutation({
      mutationFn: (doc: { docType: string; fileName: string; s3Key: string; sizeBytes?: number }) =>
        apiFetchClient.post(`/api/employees/${employeeId}/documents`, doc),
      onSuccess: refresh,
    }),
    setStatus: useMutation({
      mutationFn: ({ docId, status }: { docId: string; status: string }) =>
        apiFetchClient.put(`/api/employees/${employeeId}/documents/${docId}/status`, { status }),
      onSuccess: refresh,
    }),
    remove: useMutation({
      mutationFn: (docId: string) => apiFetchClient.delete(`/api/employees/${employeeId}/documents/${docId}`),
      onSuccess: refresh,
    }),
  };
}

export function useEmployeeActivity(employeeId: string) {
  return useQuery({
    queryKey: ["employees", employeeId, "activity"],
    queryFn: () => apiFetchClient.get<EmployeeActivity[]>(`/api/employees/${employeeId}/activity`),
    enabled: !!employeeId,
  });
}

export function useEmployeeSummary() {
  return useQuery({
    queryKey: ["employees", "summary"],
    queryFn: () => apiFetchClient.get<EmployeeSummary>("/api/employees/summary"),
  });
}

export function useEmployees(params: EmployeeListParams) {
  return useQuery({
    queryKey: ["employees", params],
    queryFn: () => apiFetchClient.get<EmployeeListResult>(`/api/employees${buildQuery(params)}`),
  });
}

export interface EmployeeCashSurplus {
  from?: string;
  to?: string;
  paymentsReceived: number;
  payrollCost: number;
  cashSurplus: number;
  /** Tax withheld + employee deductions + net pay on finalized payroll. */
  totalPay: number;
  /** Employer taxes and contributions on finalized payroll. */
  employerLiability: number;
}

/** Payments received minus payroll cost, plus that payroll's pay and employer
 *  liability. No dates means all time. */
export function useEmployeeCashSurplus(id: string, range: { from?: string; to?: string }, enabled = true) {
  const q = new URLSearchParams();
  if (range.from) q.set("from", range.from);
  if (range.to) q.set("to", range.to);
  return useQuery({
    queryKey: ["employees", id, "cash-surplus", range.from, range.to],
    queryFn: () => apiFetchClient.get<EmployeeCashSurplus>(`/api/employees/${id}/cash-surplus?${q.toString()}`),
    enabled,
  });
}

export function useEmployee(id: string | undefined) {
  return useQuery({
    queryKey: ["employees", id],
    queryFn: () => apiFetchClient.get<EmployeeDetail>(`/api/employees/${id}`),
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

/** A joining date decides which timesheet periods are locked, so timesheets refresh too. */
function invalidateEmployeeViews(qc: ReturnType<typeof useQueryClient>) {
  for (const queryKey of [["employees"], ["period-timesheets"]]) qc.invalidateQueries({ queryKey });
}

export function useCreateEmployee() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: EmployeeInput) => apiFetchClient.post("/api/employees", data),
    onSuccess: () => invalidateEmployeeViews(qc),
  });
}

export function useUpdateEmployee(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: EmployeeInput) => apiFetchClient.put(`/api/employees/${id}`, data),
    onSuccess: () => invalidateEmployeeViews(qc),
  });
}

export function useDeleteEmployee() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...data }: EmployeeDeleteInput & { id: string }) => apiFetchClient.post(`/api/employees/${id}/delete`, data),
    onSuccess: () => invalidateEmployeeViews(qc),
  });
}

export function useBulkDeleteEmployees() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ ids, ...data }: EmployeeDeleteInput & { ids: string[] }) => apiFetchClient.post(`/api/employees/bulk-delete`, { ids, ...data }),
    onSuccess: () => invalidateEmployeeViews(qc),
  });
}

export function useRestoreEmployee() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetchClient.post(`/api/employees/${id}/restore`),
    onSuccess: () => invalidateEmployeeViews(qc),
  });
}
