"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetchClient } from "@/lib/api-client-browser";
import type { C2CTimesheetConsultant } from "./use-c2c-timesheets";

export interface C2CPaymentVendor {
  id: string; name: string; vendorCode: string; contactName?: string | null; email?: string | null;
}

export interface C2CPaymentLineItem {
  id: string; consultantId: string; timesheetId: string;
  hoursWorked: string | number; rate: string | number; subtotal: string | number;
  consultant: C2CTimesheetConsultant;
}

export type C2CPaymentStatus = "DRAFT" | "SENT" | "PAID";

export interface C2CPaymentPeriod {
  start: string; end: string; label: string;
}

function toPeriod(periodStart: string, periodEnd: string): C2CPaymentPeriod {
  const label = new Date(periodStart).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
  return { start: periodStart, end: periodEnd, label };
}

export interface C2CPayment {
  id: string; vendorId: string; paymentNumber: string; paymentDate: string;
  periodStart: string; periodEnd: string;
  totalAmount: string | number; status: C2CPaymentStatus;
  sentDate?: string | null; paidDate?: string | null; notes?: string | null;
  vendor: C2CPaymentVendor;
  lineItems: C2CPaymentLineItem[];
}

export interface C2CConsultantPaymentHistoryRow {
  paymentId: string; paymentNumber: string; paymentDate: string;
  periodStart: string; periodEnd: string;
  status: C2CPaymentStatus; vendor: C2CPaymentVendor;
  hoursWorked: string | number; rate: string | number; subtotal: string | number;
}

type Paged<T> = { items: T[]; total: number; page: number; pageSize: number };

function q(params: Record<string, unknown>) {
  const s = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== "" && v !== false) s.set(k, String(v)); });
  const qs = s.toString();
  return qs ? `?${qs}` : "";
}

const invalidate = (qc: ReturnType<typeof useQueryClient>) => qc.invalidateQueries({ queryKey: ["c2c", "payments"] });

export function useC2CPayments(params: Record<string, unknown>) {
  return useQuery({
    queryKey: ["c2c", "payments", params],
    queryFn: () => apiFetchClient.get<Paged<C2CPayment>>(`/api/c2c/payments${q(params)}`),
  });
}

export function useC2CPayment(id?: string) {
  return useQuery({
    queryKey: ["c2c", "payments", id],
    queryFn: () => apiFetchClient.get<C2CPayment>(`/api/c2c/payments/${id}`),
    enabled: !!id,
  });
}

export function useC2CPaymentHistoryByConsultant(consultantId?: string) {
  return useQuery({
    queryKey: ["c2c", "payments", "consultant", consultantId],
    queryFn: () => apiFetchClient.get<C2CConsultantPaymentHistoryRow[]>(`/api/c2c/payments/consultant/${consultantId}`),
    enabled: !!consultantId,
  });
}

export function useGenerateC2CPayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { vendorId: string; periodStart: string }) => apiFetchClient.post<C2CPayment>("/api/c2c/payments/generate", data),
    onSuccess: () => invalidate(qc),
  });
}

export function useUpdateC2CPayment(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => apiFetchClient.put<C2CPayment>(`/api/c2c/payments/${id}`, data),
    onSuccess: () => invalidate(qc),
  });
}

export function useDeleteC2CPayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetchClient.delete(`/api/c2c/payments/${id}`),
    onSuccess: () => invalidate(qc),
  });
}

export { toPeriod };
