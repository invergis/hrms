"use client";

import { useQuery } from "@tanstack/react-query";
import { apiFetchClient } from "@/lib/api-client-browser";

export interface DashboardSummary {
  employeeCount: number | null;
  activeEmployeeCount: number | null;
  payrollCost: number | null;
  employerLiabilityOwed: number | null;
  expenseCost: number | null;
  revenueTotal: number | null;
  w2Revenue: number | null;
  c2cRevenue: number | null;
  c2cCost: number | null; // passed through to C2C consultants' employers
  c2cMargin: number | null;
  profitTotal: number | null;
  companyCashSurplus: number | null;
  companyPaymentsReceived: number | null;
  companyExpenses: number | null;
  marginPercent: number | null;
  invoiceTotal: number | null;
  invoiceCount: number | null;
  paymentsReceived: number | null;
  outstanding: number | null;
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

export interface ChecklistItem {
  key: string;
  label: string;
  done: boolean;
  detail: string;
  href: string;
}

export interface OperationsChecklist {
  month: string;
  label: string;
  completed: number;
  total: number;
  items: ChecklistItem[];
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

export function useOperationsChecklist() {
  return useQuery({
    queryKey: ["dashboard", "operations-checklist"],
    queryFn: () => apiFetchClient.get<OperationsChecklist>("/api/dashboard/operations-checklist"),
  });
}
