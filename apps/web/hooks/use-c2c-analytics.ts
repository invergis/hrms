"use client";

import { useQuery } from "@tanstack/react-query";
import { apiFetchClient } from "@/lib/api-client-browser";

export interface C2CDashboard {
  totalConsultants: number;
  activeConsultants: number;
  clientRevenue: number;
  c2cCost: number;
  grossProfit: number;
  receivedPayment: number;
  sentPayment: number;
  pendingPayment: number;
}

export interface C2CDashboardFilters {
  clientId?: string;
  employerVendorId?: string;
  project?: string;
  status?: string;
  dateFrom?: string;
  dateTo?: string;
}

function q(params: C2CDashboardFilters) {
  const s = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== "") s.set(k, String(v)); });
  const qs = s.toString();
  return qs ? `?${qs}` : "";
}

export function useC2CDashboard(filters: C2CDashboardFilters) {
  return useQuery({
    queryKey: ["c2c", "dashboard", filters],
    queryFn: () => apiFetchClient.get<C2CDashboard>(`/api/c2c/dashboard${q(filters)}`),
  });
}
