"use client";

import { useQuery } from "@tanstack/react-query";
import { apiFetchClient } from "@/lib/api-client-browser";

export interface Permission {
  module: string;
  canView: boolean;
  canEdit: boolean;
  canDelete: boolean;
}

export interface CurrentUser {
  id: string;
  email: string;
  name: string;
  role: string;
  permissions: Permission[];
}

/**
 * The signed-in user's role and permissions.
 *
 * Resolved server-side per request, so a role change takes effect without
 * re-login. Cached briefly to avoid refetching on every navigation.
 */
export function useCurrentUser() {
  return useQuery({
    queryKey: ["auth", "me"],
    queryFn: () => apiFetchClient.get<CurrentUser>("/api/auth/me"),
    staleTime: 60_000,
    retry: false,
  });
}

/** Convenience wrapper for checking a single module permission. */
export function useCan() {
  const { data, isLoading } = useCurrentUser();

  const can = (module: string, action: "view" | "edit" | "delete" = "view") => {
    // While loading, assume allowed — hiding the whole sidebar for a moment on
    // every page load is worse than briefly showing a link that then hides.
    if (isLoading || !data) return true;
    const perm = data.permissions.find((p) => p.module === module);
    if (!perm) return false;
    return action === "view" ? perm.canView : action === "edit" ? perm.canEdit : perm.canDelete;
  };

  return { can, isLoading, user: data };
}
