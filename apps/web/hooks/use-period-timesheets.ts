"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetchClient } from "@/lib/api-client-browser";

// Monthly timesheets (the Timesheets module).

export type PersonType = "W2" | "C2C";
export type TimesheetStatus = "DRAFT" | "SUBMITTED" | "APPROVED" | "REJECTED";

export interface Totals {
  regularHours: number;
  overtimeHours: number;
  ptoHours: number;
  holidayHours: number;
  totalHours: number;
  billableHours: number;
  billableAmount: number;
  payCost: number;
  margin: number;
}

export interface Person {
  type: PersonType;
  id: string;
  name: string;
  initials: string;
  code: string;
  joinDate?: string | null; // live from the person's record; locks periods before it
}

export interface Period {
  periodStart: string;
  periodEnd: string;
  label: string;
}

export interface PeriodTimesheet {
  id: string;
  person: Person;
  employerName: string | null;
  periodStart: string;
  periodEnd: string;
  period: Period;
  vendorName: string;
  regularHours: number;
  overtimeHours: number;
  ptoHours: number;
  holidayHours: number;
  billRate: number;
  payRate: number;
  status: TimesheetStatus;
  submittedAt: string | null;
  approvedAt: string | null;
  rejectionReason: string | null;
  notes: string | null;
  /** The vendor invoice this timesheet is billed on, once invoiced. */
  invoice: { id: string; invoiceNumber: string; status: string } | null;
  totals: Totals;
}

export interface GridCell { periodStart: string; timesheets: PeriodTimesheet[]; totals: Totals }
export interface GridRow { person: Person; cells: GridCell[]; totals: Totals; active: boolean }
export interface TimesheetGrid {
  month: string;
  label: string;
  periods: Period[];
  rows: GridRow[];
  totals: Totals;
  missing: { periodStart: string; count: number }[];
}

export interface TimesheetPerson extends Person {
  defaultBillRate: number;
  defaultPayRate: number;
  defaultVendor: string;
  employerName: string | null;
  joinDate: string | null; // "2026-10-15"; no timesheets for months before it
}

export interface PersonMonth {
  month: string;
  label: string;
  totals: Totals;
  timesheets: PeriodTimesheet[];
}

export interface TimesheetFilters {
  month?: string;
  personType?: "" | PersonType;
  search?: string;
  vendor?: string;
  status?: "" | TimesheetStatus;
  billing?: "" | "billed" | "unbilled";
}

const qs = (params: Record<string, string | undefined>) => {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) q.set(k, v);
  const s = q.toString();
  return s ? `?${s}` : "";
};

const KEY = ["period-timesheets"] as const;

export function useTimesheetGrid(filters: TimesheetFilters) {
  return useQuery({
    queryKey: [...KEY, "grid", filters],
    queryFn: () => apiFetchClient.get<TimesheetGrid>(`/api/timesheets/grid${qs({ ...filters })}`),
  });
}

export function useTimesheetList(filters: TimesheetFilters, enabled = true) {
  return useQuery({
    queryKey: [...KEY, "list", filters],
    queryFn: () => apiFetchClient.get<{ items: PeriodTimesheet[]; totals: Totals }>(`/api/timesheets${qs({ ...filters })}`),
    enabled,
  });
}

export function useTimesheetPeople() {
  return useQuery({
    queryKey: [...KEY, "people"],
    queryFn: () => apiFetchClient.get<TimesheetPerson[]>(`/api/timesheets/people`),
  });
}

export function useTimesheetVendors() {
  return useQuery({
    queryKey: [...KEY, "vendors"],
    queryFn: () => apiFetchClient.get<string[]>(`/api/timesheets/vendors`),
  });
}

/** Read-only monthly history for an employee or C2C consultant profile. */
export function usePersonTimesheets(type: PersonType, id: string | undefined) {
  return useQuery({
    queryKey: [...KEY, "person", type, id],
    queryFn: () => apiFetchClient.get<PersonMonth[]>(`/api/timesheets/person/${type}/${id}`),
    enabled: !!id,
  });
}

function useInvalidating<TVars>(fn: (vars: TVars) => Promise<unknown>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEY });
      // The dashboard checklist reads timesheet coverage, and approving or
      // rejecting adds to or removes from draft invoices and their revenue.
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      qc.invalidateQueries({ queryKey: ["vendor-invoices"] });
      qc.invalidateQueries({ queryKey: ["revenue"] });
    },
  });
}

export const useCreatePeriodTimesheet = () =>
  useInvalidating((data: Record<string, unknown>) => apiFetchClient.post<PeriodTimesheet>("/api/timesheets", data));

export const useUpdatePeriodTimesheet = () =>
  useInvalidating(({ id, data }: { id: string; data: Record<string, unknown> }) =>
    apiFetchClient.put<PeriodTimesheet>(`/api/timesheets/${id}`, data));

export const useDeletePeriodTimesheet = () =>
  useInvalidating((id: string) => apiFetchClient.delete(`/api/timesheets/${id}`));

export const useSubmitPeriodTimesheets = () =>
  useInvalidating((ids: string[]) =>
    apiFetchClient.post<{ submitted: number; skipped: number; skippedNames: string[] }>("/api/timesheets/submit", { ids }));

export const useApprovePeriodTimesheets = () =>
  useInvalidating((ids: string[]) =>
    apiFetchClient.post<{
      approved: number; skipped: number; skippedNames: string[];
      /** Draft invoices the approved timesheets were put on. */
      invoices: { id: string; invoiceNumber: string; vendorName: string; isNew: boolean }[];
    }>("/api/timesheets/approve", { ids }));

export const useRejectPeriodTimesheet = () =>
  useInvalidating(({ id, reason }: { id: string; reason: string }) =>
    apiFetchClient.post(`/api/timesheets/${id}/reject`, { reason }));
