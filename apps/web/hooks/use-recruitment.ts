"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetchClient } from "@/lib/api-client-browser";

export type CandidateStage = "APPLIED" | "SCREENING" | "INTERVIEW" | "OFFER" | "HIRED" | "REJECTED";

export interface JobPosting {
  id: string;
  jobCode: string;
  title: string;
  department: string;
  location?: string | null;
  employment: string;
  openings: number;
  salaryMin?: string | number | null;
  salaryMax?: string | number | null;
  status: string;
  postedDate: string;
  closingDate?: string | null;
  hiringManager?: { id: string; name: string } | null;
  _count: { candidates: number };
  hiredCount: number;
}

export interface Candidate {
  id: string;
  candidateCode: string;
  name: string;
  initials: string;
  email?: string | null;
  phone?: string | null;
  location?: string | null;
  source?: string | null;
  currentTitle?: string | null;
  currentEmployer?: string | null;
  yearsExperience?: string | number | null;
  expectedSalary?: string | number | null;
  noticePeriod?: string | null;
  linkedinUrl?: string | null;
  notes?: string | null;
  rating?: number | null;
  stage: CandidateStage;
  rejectedReason?: string | null;
  appliedDate: string;
  jobPostingId: string;
  jobPosting?: { id: string; title: string; jobCode?: string; department?: string };
  hiredEmployeeId?: string | null;
}

function buildQuery(params: Record<string, unknown>) {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== "") q.set(k, String(v)); });
  const qs = q.toString();
  return qs ? `?${qs}` : "";
}

export function useRecruitmentMeta() {
  return useQuery({
    queryKey: ["recruitment", "meta"],
    queryFn: () => apiFetchClient.get<{ stages: CandidateStage[]; sources: string[] }>("/api/recruitment/meta"),
  });
}

export function useRecruitmentSummary() {
  return useQuery({
    queryKey: ["recruitment", "summary"],
    queryFn: () => apiFetchClient.get<{
      totalJobs: number; openJobs: number; totalOpenings: number;
      totalCandidates: number; inPipeline: number; hired: number;
    }>("/api/recruitment/summary"),
  });
}

// ---- Jobs ----
export function useJobs(params: Record<string, unknown>) {
  return useQuery({
    queryKey: ["recruitment", "jobs", params],
    queryFn: () => apiFetchClient.get<{ items: JobPosting[]; total: number }>(`/api/recruitment/jobs${buildQuery(params)}`),
  });
}

export function useCreateJob() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => apiFetchClient.post("/api/recruitment/jobs", data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["recruitment"] }),
  });
}

export function useUpdateJob(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => apiFetchClient.put(`/api/recruitment/jobs/${id}`, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["recruitment"] }),
  });
}

export function useDeleteJob() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetchClient.delete(`/api/recruitment/jobs/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["recruitment"] }),
  });
}

// ---- Candidates ----
export function useCandidates(params: Record<string, unknown>) {
  return useQuery({
    queryKey: ["recruitment", "candidates", params],
    queryFn: () => apiFetchClient.get<{ items: Candidate[]; total: number }>(`/api/recruitment/candidates${buildQuery(params)}`),
  });
}

export function usePipeline(jobPostingId?: string) {
  return useQuery({
    queryKey: ["recruitment", "pipeline", jobPostingId],
    queryFn: () => apiFetchClient.get<{ stage: CandidateStage; candidates: Candidate[]; count: number }[]>(
      `/api/recruitment/pipeline${jobPostingId ? `?jobPostingId=${jobPostingId}` : ""}`,
    ),
  });
}

export function useCreateCandidate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => apiFetchClient.post("/api/recruitment/candidates", data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["recruitment"] }),
  });
}

export function useUpdateCandidate(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => apiFetchClient.put(`/api/recruitment/candidates/${id}`, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["recruitment"] }),
  });
}

export function useMoveStage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...data }: { id: string; toStage: CandidateStage; note?: string; rejectedReason?: string }) =>
      apiFetchClient.post(`/api/recruitment/candidates/${id}/move`, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["recruitment"] }),
  });
}

export function useHireCandidate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...data }: { id: string; employeeCode: string; startDate: string; annualSalary: number; title?: string }) =>
      apiFetchClient.post(`/api/recruitment/candidates/${id}/hire`, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["recruitment"] });
      qc.invalidateQueries({ queryKey: ["employees"] }); // the new hire appears in the employee directory
    },
  });
}

export function useDeleteCandidate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetchClient.delete(`/api/recruitment/candidates/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["recruitment"] }),
  });
}

// ---- Candidate profile sub-records ----
export function useFacets() {
  return useQuery({
    queryKey: ["recruitment", "facets"],
    queryFn: () => apiFetchClient.get<{ skills: string[]; tags: string[] }>("/api/recruitment/facets"),
  });
}

export function useCandidate(id: string | undefined) {
  return useQuery({
    queryKey: ["recruitment", "candidate", id],
    queryFn: () => apiFetchClient.get<any>(`/api/recruitment/candidates/${id}`),
    enabled: !!id,
  });
}

function useSubRecord(kind: "education" | "experience" | "certifications", candidateId: string) {
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: ["recruitment", "candidate", candidateId] });
  return {
    add: useMutation({
      mutationFn: (data: Record<string, unknown>) => apiFetchClient.post(`/api/recruitment/candidates/${candidateId}/${kind}`, data),
      onSuccess: invalidate,
    }),
    remove: useMutation({
      mutationFn: (id: string) => apiFetchClient.delete(`/api/recruitment/candidates/${candidateId}/${kind}/${id}`),
      onSuccess: invalidate,
    }),
  };
}

export const useEducation = (candidateId: string) => useSubRecord("education", candidateId);
export const useExperience = (candidateId: string) => useSubRecord("experience", candidateId);
export const useCertifications = (candidateId: string) => useSubRecord("certifications", candidateId);

// ---- Recruiter tasks ----
export interface RecruiterTask {
  id: string;
  title: string;
  type: string;
  priority: string;
  status: string;
  dueDate?: string | null;
  notes?: string | null;
  candidate?: { id: string; name: string; initials: string } | null;
  assignee?: { id: string; name: string } | null;
  completedAt?: string | null;
}

export function useTasks(params: Record<string, unknown>) {
  return useQuery({
    queryKey: ["recruitment", "tasks", params],
    queryFn: () => apiFetchClient.get<{ items: RecruiterTask[]; total: number }>(`/api/recruitment/tasks${buildQuery(params)}`),
  });
}

export function useTaskSummary() {
  return useQuery({
    queryKey: ["recruitment", "tasks", "summary"],
    queryFn: () => apiFetchClient.get<{ open: number; overdue: number; dueToday: number; completed: number }>("/api/recruitment/tasks/summary"),
  });
}

export function useCreateTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => apiFetchClient.post("/api/recruitment/tasks", data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["recruitment", "tasks"] }),
  });
}

export function useCompleteTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetchClient.post(`/api/recruitment/tasks/${id}/complete`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["recruitment", "tasks"] }),
  });
}

export function useDeleteTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetchClient.delete(`/api/recruitment/tasks/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["recruitment", "tasks"] }),
  });
}

// ---- Analytics ----
export interface RecruitmentAnalytics {
  positions: { open: number; closed: number; onHold: number; draft: number; totalOpenings: number };
  candidatesByStage: { stage: string; count: number }[];
  funnel: { stage: string; count: number; conversionFromPrevious: number | null }[];
  timeToHire: { averageDays: number | null; medianDays: number | null; sampleSize: number };
  offerAcceptance: { offersMade: number; accepted: number; declined: number; acceptanceRate: number | null };
  sourcePerformance: { source: string; total: number; hired: number; inPipeline: number; hireRate: number }[];
  recruiterPerformance: { recruiterId: string; name: string; assigned: number; hired: number; inPipeline: number; hireRate: number }[];
  monthlyTrend: { month: string; label: string; applications: number; hires: number }[];
}

export function useRecruitmentAnalytics() {
  return useQuery({
    queryKey: ["recruitment", "analytics"],
    queryFn: () => apiFetchClient.get<RecruitmentAnalytics>("/api/recruitment/analytics"),
  });
}
