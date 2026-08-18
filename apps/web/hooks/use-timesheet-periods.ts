"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetchClient } from "@/lib/api-client-browser";
import type { Invoice } from "./use-invoices";

export type TimesheetPeriodStatus = "OPEN" | "CLOSED";

export interface TimesheetPeriod {
  id: string;
  periodStart: string;
  periodEnd: string;
  label: string;
  status: TimesheetPeriodStatus;
  closedAt?: string | null;
}

export interface CurrentPeriod extends TimesheetPeriod {
  stats: { totalHours: number; employeeCount: number; vendorCount: number };
}

export interface PeriodHistoryRow extends TimesheetPeriod {
  invoiceCount: number;
  invoiceTotal: number;
}

export interface CloseResult {
  period: TimesheetPeriod;
  invoices: Invoice[];
  nextPeriod: TimesheetPeriod;
}

function invalidate(qc: ReturnType<typeof useQueryClient>) {
  qc.invalidateQueries({ queryKey: ["employees", "timesheets"] });
  qc.invalidateQueries({ queryKey: ["employees", "invoices"] });
}

export function useCurrentPeriod() {
  return useQuery({
    queryKey: ["employees", "timesheets", "periods", "current"],
    queryFn: () => apiFetchClient.get<CurrentPeriod>("/api/employees/timesheets/periods/current"),
  });
}

export function usePeriods() {
  return useQuery({
    queryKey: ["employees", "timesheets", "periods"],
    queryFn: () => apiFetchClient.get<PeriodHistoryRow[]>("/api/employees/timesheets/periods"),
  });
}

export function useClosePeriod() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetchClient.post<CloseResult>(`/api/employees/timesheets/periods/${id}/close`),
    onSuccess: () => invalidate(qc),
  });
}
