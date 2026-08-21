"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetchClient } from "@/lib/api-client-browser";

// Generic helpers — each settings tab is a simple GET/PUT pair.
function useSettingsSection<T>(section: string) {
  return useQuery({
    queryKey: ["settings", section],
    queryFn: () => apiFetchClient.get<T>(`/api/settings/${section}`),
  });
}

function useUpdateSettingsSection(section: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => apiFetchClient.put(`/api/settings/${section}`, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["settings", section] }),
  });
}

export const useCompanySettings = () => useSettingsSection<any>("company");
export const useUpdateCompanySettings = () => useUpdateSettingsSection("company");

export const usePayrollSettings = () => useSettingsSection<any>("payroll");
export const useUpdatePayrollSettings = () => useUpdateSettingsSection("payroll");

export const useExpenseSettings = () => useSettingsSection<any>("expenses");
export const useUpdateExpenseSettings = () => useUpdateSettingsSection("expenses");

export const useRevenueSettings = () => useSettingsSection<any>("revenue");
export const useUpdateRevenueSettings = () => useUpdateSettingsSection("revenue");

export const useEmailSettings = () => useSettingsSection<any>("email");
export const useUpdateEmailSettings = () => useUpdateSettingsSection("email");

export const useSmsSettings = () => useSettingsSection<any>("sms");
export const useUpdateSmsSettings = () => useUpdateSettingsSection("sms");

export const useSecuritySettings = () => useSettingsSection<any>("security");
export const useUpdateSecuritySettings = () => useUpdateSettingsSection("security");

// ---- Notifications ----
export interface NotificationSetting {
  id: string; key: string; label: string; description?: string | null; enabled: boolean;
}

export function useNotifications() {
  return useQuery({
    queryKey: ["settings", "notifications"],
    queryFn: () => apiFetchClient.get<NotificationSetting[]>("/api/settings/notifications"),
  });
}

export function useToggleNotification() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ key, enabled }: { key: string; enabled: boolean }) =>
      apiFetchClient.put(`/api/settings/notifications/${key}`, { enabled }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["settings", "notifications"] }),
  });
}

// ---- Roles & permissions ----
export interface RoleWithPermissions {
  id: string;
  name: string;
  description?: string | null;
  permissions: { id: string; module: string; canView: boolean; canEdit: boolean; canDelete: boolean }[];
  _count: { users: number };
}

export function useRoles() {
  return useQuery({
    queryKey: ["settings", "roles"],
    queryFn: () => apiFetchClient.get<RoleWithPermissions[]>("/api/settings/roles"),
  });
}

export function useCreateRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { name: string; description?: string }) => apiFetchClient.post("/api/settings/roles", data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["settings", "roles"] }),
  });
}

export function useDeleteRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetchClient.delete(`/api/settings/roles/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["settings", "roles"] }),
  });
}

export function useUpdateRolePermissions() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ roleId, permissions }: { roleId: string; permissions: any[] }) =>
      apiFetchClient.put(`/api/settings/roles/${roleId}/permissions`, { permissions }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["settings", "roles"] }),
  });
}

// ---- User accounts ----
export interface UserAccount {
  id: string;
  name: string;
  email: string;
  isActive: boolean;
  lastLoginAt?: string | null;
  createdAt: string;
  role: { id: string; name: string };
  employee?: { id: string; name: string } | null;
}

export interface UserAccountListParams {
  search?: string;
  roleId?: string;
  status?: string;
  page?: number;
  pageSize?: number;
}

function buildUserQuery(params: UserAccountListParams) {
  const q = new URLSearchParams();
  if (params.search) q.set("search", params.search);
  if (params.roleId) q.set("roleId", params.roleId);
  if (params.status) q.set("status", params.status);
  q.set("page", String(params.page ?? 1));
  q.set("pageSize", String(params.pageSize ?? 20));
  return q.toString();
}

export function useUserAccounts(params: UserAccountListParams) {
  return useQuery({
    queryKey: ["settings", "users", params],
    queryFn: () => apiFetchClient.get<{ items: UserAccount[]; total: number; page: number; pageSize: number }>(
      `/api/settings/users?${buildUserQuery(params)}`,
    ),
  });
}

export function useCreateUserAccount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { name: string; email: string; password: string; roleId: string; employeeId?: string }) =>
      apiFetchClient.post("/api/settings/users", data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["settings", "users"] }),
  });
}

export function useChangeUserRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, roleId }: { id: string; roleId: string }) =>
      apiFetchClient.put(`/api/settings/users/${id}/role`, { roleId }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["settings", "users"] }),
  });
}

export function useSetUserActive() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      apiFetchClient.post(`/api/settings/users/${id}/status`, { isActive }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["settings", "users"] }),
  });
}

export function useResetUserPassword() {
  return useMutation({
    mutationFn: ({ id, password }: { id: string; password: string }) =>
      apiFetchClient.post(`/api/settings/users/${id}/reset-password`, { password }),
  });
}

export function useLinkUserEmployee() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, employeeId }: { id: string; employeeId: string | null }) =>
      apiFetchClient.put(`/api/settings/users/${id}/employee-link`, { employeeId }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["settings", "users"] }),
  });
}

// ---- Backups ----
export function useBackups() {
  return useQuery({
    queryKey: ["settings", "backups"],
    queryFn: () => apiFetchClient.get<any[]>("/api/settings/backups"),
  });
}

export function useCreateBackup() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => apiFetchClient.post("/api/settings/backups"),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["settings", "backups"] }),
  });
}

// ---- Logs ----
export function useSystemLogs(level: string, page: number) {
  return useQuery({
    queryKey: ["settings", "system-logs", level, page],
    queryFn: () => apiFetchClient.get<{ items: any[]; total: number }>(`/api/settings/system-logs?level=${level}&page=${page}`),
  });
}

export function useAuditLogs(module: string, page: number) {
  return useQuery({
    queryKey: ["settings", "audit-logs", module, page],
    queryFn: () => apiFetchClient.get<{ items: any[]; total: number }>(`/api/settings/audit-logs?module=${module}&page=${page}`),
  });
}
