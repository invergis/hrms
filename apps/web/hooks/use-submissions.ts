"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetchClient } from "@/lib/api-client-browser";

export type SubmissionStatus =
  | "DRAFT" | "SUBMITTED" | "VENDOR_REVIEW" | "UNDER_REVIEW" | "SHORTLISTED" | "CLIENT_REVIEW"
  | "INTERVIEW_SCHEDULED" | "INTERVIEW_COMPLETED" | "SELECTED" | "OFFER_RECEIVED"
  | "OFFER_ACCEPTED" | "PLACED" | "ON_HOLD" | "REJECTED" | "CLOSED";

export interface Submission {
  id: string; submissionCode: string; submissionDate: string;
  consultant: { id: string; firstName: string; lastName: string; initials: string; primarySkill?: string | null; visaType?: string | null };
  client?: { id: string; name: string } | null;
  clientName?: string | null;
  vendor?: { id: string; name: string } | null;
  vendorName?: string | null;
  primeVendor?: { id: string; name: string } | null;
  requirement?: { id: string; requirementCode: string; title: string } | null;
  requirementTitle?: string | null;
  recruiter?: { id: string; name: string } | null;
  submittedRate?: string | number | null; billRate?: string | number | null;
  payRate?: string | number | null; margin?: string | number | null;
  submissionEmail?: string | null; notes?: string | null;
  followUpDate?: string | null; status: SubmissionStatus;
  _count?: { interviews: number };
}

export interface SubmissionSummary {
  total: number; today: number; thisWeek: number; thisMonth: number;
  active: number; placed: number; rejected: number; followUpsDue: number;
  placementRate: number;
  byStatus: { status: SubmissionStatus; count: number }[];
}

function q(params: Record<string, unknown>) {
  const s = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== "" && v !== false) s.set(k, String(v)); });
  const qs = s.toString();
  return qs ? `?${qs}` : "";
}

const invalidate = (qc: ReturnType<typeof useQueryClient>) => {
  qc.invalidateQueries({ queryKey: ["submissions"] });
  qc.invalidateQueries({ queryKey: ["consultants"] }); // status may have synced
};

export function useSubmissions(params: Record<string, unknown>) {
  return useQuery({
    queryKey: ["submissions", params],
    queryFn: () => apiFetchClient.get<{ items: Submission[]; total: number; page: number; pageSize: number }>(
      `/api/bench-sales/submissions${q(params)}`,
    ),
  });
}

export function useSubmissionSummary() {
  return useQuery({
    queryKey: ["submissions", "summary"],
    queryFn: () => apiFetchClient.get<SubmissionSummary>("/api/bench-sales/submissions/summary"),
  });
}

export function useSubmissionStatuses() {
  return useQuery({
    queryKey: ["submissions", "statuses"],
    queryFn: () => apiFetchClient.get<SubmissionStatus[]>("/api/bench-sales/submissions/statuses"),
    staleTime: Infinity,
  });
}

export function useSubmission(id: string | undefined) {
  return useQuery({
    queryKey: ["submissions", id],
    queryFn: () => apiFetchClient.get<any>(`/api/bench-sales/submissions/${id}`),
    enabled: !!id,
  });
}

export function useCreateSubmission() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => apiFetchClient.post("/api/bench-sales/submissions", data),
    onSuccess: () => invalidate(qc),
  });
}

export function useUpdateSubmission(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => apiFetchClient.put(`/api/bench-sales/submissions/${id}`, data),
    onSuccess: () => invalidate(qc),
  });
}

export function useMoveSubmission() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, toStatus, note }: { id: string; toStatus: string; note?: string }) =>
      apiFetchClient.post(`/api/bench-sales/submissions/${id}/move`, { toStatus, note }),
    onSuccess: () => invalidate(qc),
  });
}

export function useDeleteSubmission() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetchClient.delete(`/api/bench-sales/submissions/${id}`),
    onSuccess: () => invalidate(qc),
  });
}
