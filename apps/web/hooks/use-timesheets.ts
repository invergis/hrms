"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetchClient } from "@/lib/api-client-browser";

export type TimesheetStatus = "DRAFT" | "SUBMITTED" | "APPROVED" | "INVOICED";

export interface TimesheetEmployee {
  id: string; name: string; initials: string; employeeCode: string; hourlyRate?: string | number | null; vendorRate?: string | number | null;
}
export interface TimesheetVendor {
  id: string; name: string; vendorCode: string;
}

export interface TimesheetEntry {
  id: string; workDate: string; hours: string | number; notes?: string | null;
}

export interface Timesheet {
  id: string; employeeId: string; vendorId: string;
  employee: TimesheetEmployee; vendor: TimesheetVendor;
  periodStart: string; periodEnd: string; label: string;
  totalHours: string | number; notes?: string | null;
  status: TimesheetStatus; source: "MANUAL" | "IMPORTED";
  submittedAt?: string | null; approvedAt?: string | null;
  entries: TimesheetEntry[];
}

type Paged<T> = { items: T[]; total: number; page: number; pageSize: number };

export interface DuplicateTimesheetError extends Error {
  existingTimesheetId?: string;
}

function q(params: Record<string, unknown>) {
  const s = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== "" && v !== false) s.set(k, String(v)); });
  const qs = s.toString();
  return qs ? `?${qs}` : "";
}

const invalidate = (qc: ReturnType<typeof useQueryClient>) => qc.invalidateQueries({ queryKey: ["employees", "timesheets"] });

export function useTimesheets(params: Record<string, unknown>) {
  return useQuery({
    queryKey: ["employees", "timesheets", params],
    queryFn: () => apiFetchClient.get<Paged<Timesheet>>(`/api/employees/timesheets${q(params)}`),
  });
}

export function useTimesheet(id?: string) {
  return useQuery({
    queryKey: ["employees", "timesheets", id],
    queryFn: () => apiFetchClient.get<Timesheet>(`/api/employees/timesheets/${id}`),
    enabled: !!id,
  });
}

export function useCreateTimesheet() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => apiFetchClient.post<Timesheet>("/api/employees/timesheets", data),
    onSuccess: () => invalidate(qc),
  });
}

export function useUpdateTimesheet(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => apiFetchClient.put<Timesheet>(`/api/employees/timesheets/${id}`, data),
    onSuccess: () => invalidate(qc),
  });
}

export function useDeleteTimesheet() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetchClient.delete(`/api/employees/timesheets/${id}`),
    onSuccess: () => invalidate(qc),
  });
}

export function useSubmitTimesheet() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetchClient.post<Timesheet>(`/api/employees/timesheets/${id}/submit`),
    onSuccess: () => invalidate(qc),
  });
}

export function useApproveTimesheet() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetchClient.post<Timesheet>(`/api/employees/timesheets/${id}/approve`),
    onSuccess: () => invalidate(qc),
  });
}

export function useRejectTimesheet() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) =>
      apiFetchClient.post<Timesheet>(`/api/employees/timesheets/${id}/reject`, { reason }),
    onSuccess: () => invalidate(qc),
  });
}

export function useAddTimesheetEntry(timesheetId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => apiFetchClient.post<Timesheet>(`/api/employees/timesheets/${timesheetId}/entries`, data),
    onSuccess: () => invalidate(qc),
  });
}

export function useUpdateTimesheetEntry(timesheetId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ entryId, ...data }: { entryId: string } & Record<string, unknown>) =>
      apiFetchClient.put<Timesheet>(`/api/employees/timesheets/${timesheetId}/entries/${entryId}`, data),
    onSuccess: () => invalidate(qc),
  });
}

export function useDeleteTimesheetEntry(timesheetId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (entryId: string) => apiFetchClient.delete<Timesheet>(`/api/employees/timesheets/${timesheetId}/entries/${entryId}`),
    onSuccess: () => invalidate(qc),
  });
}

export interface ImportResult {
  createdTimesheets: number; updatedTimesheets: number;
  errors: { rowNumber: number; message: string }[];
  conflicts: string[];
}

/** Uploads via FormData rather than the JSON client, straight to the proxy
 *  so the multipart body isn't re-encoded — same pattern as payroll import. */
export function useImportTimesheets() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (file: File) => {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/proxy/api/employees/timesheets/import", { method: "POST", body: form });
      if (res.status === 401) {
        window.location.href = "/login?expired=1";
        throw new Error("Your session expired.");
      }
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.message ?? "The file could not be imported.");
      }
      return res.json() as Promise<ImportResult>;
    },
    onSuccess: () => invalidate(qc),
  });
}
