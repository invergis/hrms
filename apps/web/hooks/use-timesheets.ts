"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetchClient } from "@/lib/api-client-browser";

export interface TimesheetEmployee {
  id: string; name: string; initials: string; employeeCode: string;
}
export interface TimesheetVendor {
  id: string; name: string; vendorCode: string;
}

export interface TimesheetEntryPeriod {
  id: string; label: string; periodStart: string; periodEnd: string; status: "OPEN" | "CLOSED";
}

export interface TimesheetEntry {
  id: string; employeeId: string; vendorId: string; workDate: string;
  hours: string | number; source: "MANUAL" | "IMPORTED"; notes?: string | null;
  invoiceLineItemId: string | null;
  employee: TimesheetEmployee; vendor: TimesheetVendor; period: TimesheetEntryPeriod;
}

type Paged<T> = { items: T[]; total: number; page: number; pageSize: number };

function q(params: Record<string, unknown>) {
  const s = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== "" && v !== false) s.set(k, String(v)); });
  const qs = s.toString();
  return qs ? `?${qs}` : "";
}

const invalidate = (qc: ReturnType<typeof useQueryClient>) => qc.invalidateQueries({ queryKey: ["employees", "timesheets"] });

export function useTimesheetEntries(params: Record<string, unknown>) {
  return useQuery({
    queryKey: ["employees", "timesheets", params],
    queryFn: () => apiFetchClient.get<Paged<TimesheetEntry>>(`/api/employees/timesheets${q(params)}`),
  });
}

export function useCreateTimesheetEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => apiFetchClient.post<TimesheetEntry>("/api/employees/timesheets", data),
    onSuccess: () => invalidate(qc),
  });
}

export function useUpdateTimesheetEntry(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => apiFetchClient.put<TimesheetEntry>(`/api/employees/timesheets/${id}`, data),
    onSuccess: () => invalidate(qc),
  });
}

export function useDeleteTimesheetEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetchClient.delete(`/api/employees/timesheets/${id}`),
    onSuccess: () => invalidate(qc),
  });
}

export interface ImportResult { createdCount: number; errors: { rowNumber: number; message: string }[]; }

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
