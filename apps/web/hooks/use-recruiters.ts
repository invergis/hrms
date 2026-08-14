"use client";

import { useQuery } from "@tanstack/react-query";
import { apiFetchClient } from "@/lib/api-client-browser";

export interface Recruiter {
  id: string;
  name: string;
  email: string;
  role: string;
}

/**
 * People assignable as a recruiter — users holding a recruiter role, not the
 * employee directory. Shared by Recruitment and Bench Sales.
 */
export function useRecruiters() {
  return useQuery({
    queryKey: ["recruiters"],
    queryFn: () => apiFetchClient.get<Recruiter[]>("/api/recruiters"),
    staleTime: 5 * 60_000,
  });
}
