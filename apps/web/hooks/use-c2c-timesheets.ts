"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetchClient } from "@/lib/api-client-browser";

export type C2CTimesheetStatus = "DRAFT" | "SUBMITTED" | "APPROVED" | "INVOICED";

export interface C2CTimesheetConsultant {
  id: string; name: string; initials: string; consultantCode: string;
  billingRate?: string | number | null; payRate?: string | number | null;
  startDate?: string | null;
}
export interface C2CTimesheetClient {
  id: string; name: string; vendorCode: string;
}

export interface C2CTimesheetEntry {
  id: string; workDate: string; hours: string | number; notes?: string | null;
}

export interface C2CTimesheet {
  id: string; consultantId: string; clientId: string;
  consultant: C2CTimesheetConsultant; client: C2CTimesheetClient;
  periodStart: string; periodEnd: string; label: string;
  totalHours: string | number; notes?: string | null;
  status: C2CTimesheetStatus;
  submittedAt?: string | null; approvedAt?: string | null;
  entries: C2CTimesheetEntry[];
}

type Paged<T> = { items: T[]; total: number; page: number; pageSize: number };

export interface DuplicateC2CTimesheetError extends Error {
  existingTimesheetId?: string;
}

function q(params: Record<string, unknown>) {
  const s = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== "" && v !== false) s.set(k, String(v)); });
  const qs = s.toString();
  return qs ? `?${qs}` : "";
}

const invalidate = (qc: ReturnType<typeof useQueryClient>) => qc.invalidateQueries({ queryKey: ["c2c", "timesheets"] });

export function useC2CTimesheets(params: Record<string, unknown>) {
  return useQuery({
    queryKey: ["c2c", "timesheets", params],
    queryFn: () => apiFetchClient.get<Paged<C2CTimesheet>>(`/api/c2c/timesheets${q(params)}`),
  });
}

export function useC2CTimesheet(id?: string) {
  return useQuery({
    queryKey: ["c2c", "timesheets", id],
    queryFn: () => apiFetchClient.get<C2CTimesheet>(`/api/c2c/timesheets/${id}`),
    enabled: !!id,
  });
}

export function useCreateC2CTimesheet() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => apiFetchClient.post<C2CTimesheet>("/api/c2c/timesheets", data),
    onSuccess: () => invalidate(qc),
  });
}

export function useUpdateC2CTimesheet(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => apiFetchClient.put<C2CTimesheet>(`/api/c2c/timesheets/${id}`, data),
    onSuccess: () => invalidate(qc),
  });
}

export function useDeleteC2CTimesheet() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetchClient.delete(`/api/c2c/timesheets/${id}`),
    onSuccess: () => invalidate(qc),
  });
}

export function useSubmitC2CTimesheet() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetchClient.post<C2CTimesheet>(`/api/c2c/timesheets/${id}/submit`),
    onSuccess: () => invalidate(qc),
  });
}

export function useApproveC2CTimesheet() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetchClient.post<C2CTimesheet>(`/api/c2c/timesheets/${id}/approve`),
    onSuccess: () => invalidate(qc),
  });
}

export function useRejectC2CTimesheet() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) =>
      apiFetchClient.post<C2CTimesheet>(`/api/c2c/timesheets/${id}/reject`, { reason }),
    onSuccess: () => invalidate(qc),
  });
}

export function useAddC2CTimesheetEntry(timesheetId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => apiFetchClient.post<C2CTimesheet>(`/api/c2c/timesheets/${timesheetId}/entries`, data),
    onSuccess: () => invalidate(qc),
  });
}

export function useUpdateC2CTimesheetEntry(timesheetId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ entryId, ...data }: { entryId: string } & Record<string, unknown>) =>
      apiFetchClient.put<C2CTimesheet>(`/api/c2c/timesheets/${timesheetId}/entries/${entryId}`, data),
    onSuccess: () => invalidate(qc),
  });
}

export function useDeleteC2CTimesheetEntry(timesheetId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (entryId: string) => apiFetchClient.delete<C2CTimesheet>(`/api/c2c/timesheets/${timesheetId}/entries/${entryId}`),
    onSuccess: () => invalidate(qc),
  });
}
