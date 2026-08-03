"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetchClient } from "@/lib/api-client-browser";

export interface Requirement {
  id: string;
  requirementCode: string;
  title: string;
  client?: { id: string; name: string } | null;
  vendor?: { id: string; name: string } | null;
  recruiter?: { id: string; name: string } | null;
  endClient?: string | null;
  primarySkill?: string | null; // shown as "Technology"
  skills: string[];
  location?: string | null;
  workMode?: string | null;
  duration?: string | null;
  employmentType: string;
  priority: string;
  positions: number;
  experienceYears?: string | number | null;
  maxBillRate?: string | number | null;
  visaRestrictions: string[];
  description?: string | null;
  receivedDate: string;
  closingDate?: string | null;
  status: string;
  _count: { submissions: number; candidates: number };
}

export const REQUIREMENT_STATUSES = ["OPEN", "SUBMITTED", "ON_HOLD", "FILLED", "CLOSED", "CANCELLED"];
export const REQUIREMENT_PRIORITIES = ["LOW", "MEDIUM", "HIGH", "URGENT"];
export const EMPLOYMENT_TYPES = [
  { value: "FULL_TIME", label: "Full-time" },
  { value: "PART_TIME", label: "Part-time" },
  { value: "CONTRACT", label: "Contract" },
  { value: "INTERN", label: "Intern" },
];

function q(params: Record<string, unknown>) {
  const s = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== "" && v !== false) s.set(k, String(v)); });
  const qs = s.toString();
  return qs ? `?${qs}` : "";
}

const invalidate = (qc: ReturnType<typeof useQueryClient>) => {
  qc.invalidateQueries({ queryKey: ["requirements"] });
  qc.invalidateQueries({ queryKey: ["recruitment"] });
  qc.invalidateQueries({ queryKey: ["bench-sales"] });
};

export function useRequirementList(params: Record<string, unknown>) {
  return useQuery({
    queryKey: ["requirements", params],
    queryFn: () => apiFetchClient.get<{ items: Requirement[]; total: number; page: number; pageSize: number }>(
      `/api/bench-sales/requirements${q(params)}`,
    ),
  });
}

export function useRequirementFacets() {
  return useQuery({
    queryKey: ["requirements", "facets"],
    queryFn: () => apiFetchClient.get<{ technologies: string[] }>("/api/bench-sales/requirements/facets"),
  });
}

export function useCreateRequirement() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => apiFetchClient.post("/api/bench-sales/requirements", data),
    onSuccess: () => invalidate(qc),
  });
}

export function useUpdateRequirement(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => apiFetchClient.put(`/api/bench-sales/requirements/${id}`, data),
    onSuccess: () => invalidate(qc),
  });
}

export function useDeleteRequirement() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetchClient.delete(`/api/bench-sales/requirements/${id}`),
    onSuccess: () => invalidate(qc),
  });
}
