"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetchClient } from "@/lib/api-client-browser";

export interface Vendor {
  id: string; vendorCode: string; name: string;
  contactName?: string | null; email?: string | null; phone?: string | null; website?: string | null;
  address?: string | null; city?: string | null; state?: string | null; country?: string | null;
  taxId?: string | null; paymentTerms?: string | null;
  isPrimeVendor: boolean; status: string; notes?: string | null;
  _count: { submissions: number; requirements: number };
}

export interface Client {
  id: string; clientCode: string; name: string; industry?: string | null;
  contactName?: string | null; email?: string | null; phone?: string | null; website?: string | null;
  address?: string | null; city?: string | null; state?: string | null; country?: string | null;
  status: string; notes?: string | null;
  _count: { submissions: number; requirements: number };
}

export interface Requirement {
  id: string; requirementCode: string; title: string;
  client?: { id: string; name: string } | null;
  vendor?: { id: string; name: string } | null;
  location?: string | null; workMode?: string | null; duration?: string | null;
  positions: number; primarySkill?: string | null; skills: string[];
  experienceYears?: string | number | null; maxBillRate?: string | number | null;
  visaRestrictions: string[]; description?: string | null;
  receivedDate: string; closingDate?: string | null; status: string;
  _count: { submissions: number };
}

function q(params: Record<string, unknown>) {
  const s = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== "") s.set(k, String(v)); });
  const qs = s.toString();
  return qs ? `?${qs}` : "";
}

type Paged<T> = { items: T[]; total: number; page: number; pageSize: number };

/** Generic CRUD hook factory — vendors, clients, and requirements share the
 *  same endpoint shape, so this avoids three near-identical blocks. */
function crud<T>(resource: "vendors" | "clients" | "requirements") {
  return {
    useList: (params: Record<string, unknown>) =>
      useQuery({
        queryKey: ["bench-sales", resource, params],
        queryFn: () => apiFetchClient.get<Paged<T>>(`/api/bench-sales/${resource}${q(params)}`),
      }),
    useCreate: () => {
      const qc = useQueryClient();
      return useMutation({
        mutationFn: (data: Record<string, unknown>) => apiFetchClient.post(`/api/bench-sales/${resource}`, data),
        onSuccess: () => qc.invalidateQueries({ queryKey: ["bench-sales"] }),
      });
    },
    useUpdate: (id: string) => {
      const qc = useQueryClient();
      return useMutation({
        mutationFn: (data: Record<string, unknown>) => apiFetchClient.put(`/api/bench-sales/${resource}/${id}`, data),
        onSuccess: () => qc.invalidateQueries({ queryKey: ["bench-sales"] }),
      });
    },
    useDelete: () => {
      const qc = useQueryClient();
      return useMutation({
        mutationFn: (id: string) => apiFetchClient.delete(`/api/bench-sales/${resource}/${id}`),
        onSuccess: () => qc.invalidateQueries({ queryKey: ["bench-sales"] }),
      });
    },
  };
}

const vendorsApi = crud<Vendor>("vendors");
const clientsApi = crud<Client>("clients");
const requirementsApi = crud<Requirement>("requirements");

export const useVendors = vendorsApi.useList;
export const useCreateVendor = vendorsApi.useCreate;
export const useUpdateVendor = vendorsApi.useUpdate;
export const useDeleteVendor = vendorsApi.useDelete;

export const useClients = clientsApi.useList;
export const useCreateClient = clientsApi.useCreate;
export const useUpdateClient = clientsApi.useUpdate;
export const useDeleteClient = clientsApi.useDelete;

export const useRequirements = requirementsApi.useList;
export const useCreateRequirement = requirementsApi.useCreate;
export const useUpdateRequirement = requirementsApi.useUpdate;
export const useDeleteRequirement = requirementsApi.useDelete;
