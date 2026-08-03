"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetchClient } from "@/lib/api-client-browser";

export type MarketingStatus = "ACTIVE" | "HOLD" | "MARKETING" | "SUBMITTED" | "INTERVIEW" | "OFFERED" | "PLACED" | "INACTIVE";

export interface Consultant {
  id: string;
  consultantCode: string;
  firstName: string; lastName: string; fullName: string; initials: string;
  email?: string | null; mobile?: string | null; city?: string | null; state?: string | null;
  visaType?: string | null; visaExpiry?: string | null; visaDaysRemaining?: number | null;
  primarySkill?: string | null; secondarySkills: string[]; technologyStack: string[];
  totalExperience?: string | number | null; usExperience?: string | number | null;
  benchSince?: string | null; benchDays?: number | null;
  availableFrom?: string | null; isAvailable?: boolean;
  marketingStatus: MarketingStatus;
  billRate?: string | number | null; payRate?: string | number | null; margin?: string | number | null;
  recruiter?: { id: string; name: string } | null;
  accountManager?: { id: string; name: string } | null;
  currentClient?: { id: string; name: string } | null;
  currentVendor?: { id: string; name: string } | null;
  currentEmployer?: string | null;
  isArchived: boolean;
  updatedAt: string;
  _count?: { submissions: number; interviews: number };
}

export interface ConsultantSummary {
  total: number; activeBench: number; marketing: number; availableToday: number; placed: number;
  benchAging: Record<"0-30" | "31-60" | "61-90" | "90+", number>;
  byVisa: { label: string; count: number }[];
  byTechnology: { label: string; count: number }[];
  byLocation: { label: string; count: number }[];
  byExperience: { label: string; count: number }[];
  visaExpiring30: number; visaExpiring60: number;
}

function q(params: Record<string, unknown>) {
  const s = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== "" && v !== false) s.set(k, String(v)); });
  const qs = s.toString();
  return qs ? `?${qs}` : "";
}

export function useConsultants(params: Record<string, unknown>) {
  return useQuery({
    queryKey: ["consultants", params],
    queryFn: () => apiFetchClient.get<{ items: Consultant[]; total: number; page: number; pageSize: number }>(
      `/api/bench-sales/consultants${q(params)}`,
    ),
  });
}

export function useConsultantSummary() {
  return useQuery({
    queryKey: ["consultants", "summary"],
    queryFn: () => apiFetchClient.get<ConsultantSummary>("/api/bench-sales/consultants/summary"),
  });
}

export function useConsultantFacets() {
  return useQuery({
    queryKey: ["consultants", "facets"],
    queryFn: () => apiFetchClient.get<{ visaTypes: string[]; skills: string[]; locations: string[] }>(
      "/api/bench-sales/consultants/facets",
    ),
  });
}

export function useConsultant(id: string | undefined) {
  return useQuery({
    queryKey: ["consultants", id],
    queryFn: () => apiFetchClient.get<any>(`/api/bench-sales/consultants/${id}`),
    enabled: !!id,
  });
}

function invalidate(qc: ReturnType<typeof useQueryClient>) {
  qc.invalidateQueries({ queryKey: ["consultants"] });
}

export function useCreateConsultant() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => apiFetchClient.post("/api/bench-sales/consultants", data),
    onSuccess: () => invalidate(qc),
  });
}

export function useUpdateConsultant(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => apiFetchClient.put(`/api/bench-sales/consultants/${id}`, data),
    onSuccess: () => invalidate(qc),
  });
}

export function useSetConsultantStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, marketingStatus, note }: { id: string; marketingStatus: string; note?: string }) =>
      apiFetchClient.post(`/api/bench-sales/consultants/${id}/status`, { marketingStatus, note }),
    onSuccess: () => invalidate(qc),
  });
}

export function useArchiveConsultant() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, archived }: { id: string; archived: boolean }) =>
      apiFetchClient.post(`/api/bench-sales/consultants/${id}/archive`, { archived }),
    onSuccess: () => invalidate(qc),
  });
}

export function useDeleteConsultant() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetchClient.delete(`/api/bench-sales/consultants/${id}`),
    onSuccess: () => invalidate(qc),
  });
}

export function useBulkImportConsultants() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (consultants: Record<string, unknown>[]) =>
      apiFetchClient.post<{ importedCount: number; failedCount: number; failed: { row: number; reason: string }[] }>(
        "/api/bench-sales/consultants/bulk-import",
        { consultants },
      ),
    onSuccess: () => invalidate(qc),
  });
}

export function useConsultantDocuments(consultantId: string) {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: ["consultants", consultantId] });
  return {
    add: useMutation({
      mutationFn: (doc: { docType: string; fileName: string; s3Key: string; sizeBytes?: number }) =>
        apiFetchClient.post(`/api/bench-sales/consultants/${consultantId}/documents`, doc),
      onSuccess: refresh,
    }),
    remove: useMutation({
      mutationFn: (docId: string) => apiFetchClient.delete(`/api/bench-sales/consultants/${consultantId}/documents/${docId}`),
      onSuccess: refresh,
    }),
  };
}
