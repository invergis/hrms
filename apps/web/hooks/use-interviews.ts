"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetchClient } from "@/lib/api-client-browser";

export type InterviewResult = "PENDING" | "SELECTED" | "REJECTED" | "HOLD" | "NEXT_ROUND";
export type InterviewType = "PHONE" | "VIDEO" | "IN_PERSON" | "TECHNICAL" | "HR" | "CLIENT";

export interface Interview {
  id: string; interviewCode: string;
  consultant: { id: string; firstName: string; lastName: string; initials: string; primarySkill?: string | null };
  client?: { id: string; name: string } | null;
  clientName?: string | null;
  vendor?: { id: string; name: string } | null;
  vendorName?: string | null;
  requirement?: { id: string; title: string } | null;
  submission?: { id: string; submissionCode: string } | null;
  round: number; interviewType: InterviewType; timeZone: string;
  scheduledAt: string; durationMins: number;
  interviewerName?: string | null; meetingLink?: string | null;
  feedback?: string | null; result: InterviewResult;
  recruiterNotes?: string | null; nextRoundDate?: string | null;
}

export interface InterviewSummary {
  total: number; today: number; thisWeek: number; upcoming: number;
  completed: number; selected: number; rejected: number; nextRound: number; pending: number;
  conversionRate: number;
}

function q(params: Record<string, unknown>) {
  const s = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== "" && v !== false) s.set(k, String(v)); });
  const qs = s.toString();
  return qs ? `?${qs}` : "";
}

const invalidate = (qc: ReturnType<typeof useQueryClient>) => {
  qc.invalidateQueries({ queryKey: ["interviews"] });
  qc.invalidateQueries({ queryKey: ["submissions"] }); // results advance submissions
  qc.invalidateQueries({ queryKey: ["consultants"] });
};

export function useInterviews(params: Record<string, unknown>) {
  return useQuery({
    queryKey: ["interviews", params],
    queryFn: () => apiFetchClient.get<{ items: Interview[]; total: number; page: number; pageSize: number }>(
      `/api/bench-sales/interviews${q(params)}`,
    ),
  });
}

export function useInterviewSummary() {
  return useQuery({
    queryKey: ["interviews", "summary"],
    queryFn: () => apiFetchClient.get<InterviewSummary>("/api/bench-sales/interviews/summary"),
  });
}

export function useInterviewCalendar(year: number, month: number) {
  return useQuery({
    queryKey: ["interviews", "calendar", year, month],
    queryFn: () => apiFetchClient.get<{ year: number; month: number; byDay: Record<string, Interview[]>; total: number }>(
      `/api/bench-sales/interviews/calendar?year=${year}&month=${month}`,
    ),
  });
}

export function useCreateInterview() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => apiFetchClient.post("/api/bench-sales/interviews", data),
    onSuccess: () => invalidate(qc),
  });
}

export function useUpdateInterview(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => apiFetchClient.put(`/api/bench-sales/interviews/${id}`, data),
    onSuccess: () => invalidate(qc),
  });
}

export function useRecordInterviewResult() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string; result: string; feedback?: string; recruiterNotes?: string; nextRoundDate?: string }) =>
      apiFetchClient.post(`/api/bench-sales/interviews/${id}/result`, body),
    onSuccess: () => invalidate(qc),
  });
}

export function useDeleteInterview() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetchClient.delete(`/api/bench-sales/interviews/${id}`),
    onSuccess: () => invalidate(qc),
  });
}
