"use client";

import { useQuery } from "@tanstack/react-query";
import { apiFetchClient } from "@/lib/api-client-browser";

export interface DashboardSummary {
  employeeCount: number;
  activeEmployeeCount: number;
  payrollCost: number;
  expenseCost: number;
  revenueTotal: number;
  profitTotal: number;
  marginPercent: number;
}

export interface MonthlyPerformance {
  month: string;
  payroll: number;
  revenue: number;
  profit: number;
}

export interface TopPerformer {
  id: string;
  name: string;
  initials: string;
  department: string;
  profit: number;
  margin: number;
  revenue: number;
}

export function useDashboardSummary() {
  return useQuery({
    queryKey: ["dashboard", "summary"],
    queryFn: () => apiFetchClient.get<DashboardSummary>("/api/dashboard/summary"),
  });
}

export function useMonthlyPerformance() {
  return useQuery({
    queryKey: ["dashboard", "monthly-performance"],
    queryFn: () => apiFetchClient.get<MonthlyPerformance[]>("/api/dashboard/monthly-performance"),
  });
}

export function useTopPerformers() {
  return useQuery({
    queryKey: ["dashboard", "top-performers"],
    queryFn: () => apiFetchClient.get<TopPerformer[]>("/api/dashboard/top-performers"),
  });
}
