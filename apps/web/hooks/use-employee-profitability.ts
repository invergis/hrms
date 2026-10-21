"use client";

import { useQuery } from "@tanstack/react-query";
import { apiFetchClient } from "@/lib/api-client-browser";

export interface EmployeeProfitRow {
  id: string;
  name: string;
  initials: string;
  department: string;
  payrollCost: number;
  expenseCost: number;
  revenue: number;
  profit: number;
  margin: number;
  invoiceTotal: number;
  paymentsReceived: number;
  status: "ACTIVE" | "INACTIVE";
}

/** Reuses the existing employees endpoint, which already returns per-employee
 *  payroll/expense/revenue/profit — no new API needed for the dashboard table. */
export function useEmployeeProfitability(params: { search?: string; department?: string; page?: number; pageSize?: number }) {
  const q = new URLSearchParams();
  Object.entries({ ...params, sortBy: "profit", sortDir: "desc" }).forEach(([k, v]) => {
    if (v !== undefined && v !== "") q.set(k, String(v));
  });
  return useQuery({
    queryKey: ["employees", "profitability", params],
    queryFn: () => apiFetchClient.get<{ items: EmployeeProfitRow[]; total: number }>(`/api/employees?${q.toString()}`),
  });
}
