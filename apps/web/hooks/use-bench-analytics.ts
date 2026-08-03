"use client";

import { useQuery } from "@tanstack/react-query";
import { apiFetchClient } from "@/lib/api-client-browser";

export interface BenchDashboard {
  consultantMetrics: {
    total: number; activeBench: number; marketing: number; availableToday: number; placed: number;
    byVisa: { label: string; count: number }[];
    byTechnology: { label: string; count: number }[];
    byLocation: { label: string; count: number }[];
    byExperience: { label: string; count: number }[];
    benchAging: Record<"0-30" | "31-60" | "61-90" | "90+", number>;
  };
  marketingMetrics: {
    daily: number; weekly: number; monthly: number; total: number;
    trend: { month: string; label: string; submissions: number; placements: number }[];
  };
  interviewMetrics: {
    scheduled: number; completed: number; offersReceived: number; offersAccepted: number;
    placements: number; rejections: number;
    offerAcceptanceRate: number | null; interviewConversionRate: number | null;
  };
  businessMetrics: {
    topVendors: { id: string; name: string; submissions: number; placements: number; interviews: number; placementRate: number }[];
    topClients: { id: string; name: string; submissions: number; placements: number; interviews: number; placementRate: number }[];
    topRecruiters: { id: string; name: string; submissions: number; placements: number; interviews: number; placementRate: number }[];
    topTechnologies: { label: string; submissions: number; placements: number }[];
  };
  funnel: { stage: string; count: number; conversionFromPrevious: number | null }[];
  timeToPlace: { averageDays: number | null; medianDays: number | null; sampleSize: number };
  visaAlerts: { expiring30: number; expiring60: number; expiring90: number; expired: number };
}

export interface ReportResult {
  type: string;
  columns: string[];
  rows: (string | number)[][];
  generatedAt: string;
}

export function useBenchDashboard() {
  return useQuery({
    queryKey: ["bench-analytics", "dashboard"],
    queryFn: () => apiFetchClient.get<BenchDashboard>("/api/bench-sales/dashboard"),
  });
}

export function useReportCatalog() {
  return useQuery({
    queryKey: ["bench-analytics", "catalog"],
    queryFn: () => apiFetchClient.get<{ group: string; items: { id: string; name: string }[] }[]>(
      "/api/bench-sales/reports/catalog",
    ),
    staleTime: Infinity,
  });
}

export function useRunReport(type: string, dateFrom?: string, dateTo?: string) {
  const q = new URLSearchParams({ type });
  if (dateFrom) q.set("dateFrom", dateFrom);
  if (dateTo) q.set("dateTo", dateTo);
  return useQuery({
    queryKey: ["bench-analytics", "report", type, dateFrom, dateTo],
    queryFn: () => apiFetchClient.get<ReportResult>(`/api/bench-sales/reports/run?${q.toString()}`),
    enabled: !!type,
  });
}
