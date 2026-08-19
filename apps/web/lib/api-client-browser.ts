"use client";

// Client-component API helper. Routes through /api/proxy/* (same-origin),
// which attaches the Auth.js-managed access token server-side — the browser
// never holds the raw JWT.

/**
 * Guards against a stampede of redirects: several queries usually fail at once
 * when a token expires, and each would otherwise try to navigate.
 */
let redirecting = false;

function handleExpiredSession() {
  if (redirecting) return;
  redirecting = true;
  // Middleware handles this on navigation, but a page that's already open
  // makes API calls without navigating — so a dead session would otherwise
  // just surface as "Unauthorized" in whatever dialog the user had open.
  const returnTo = encodeURIComponent(window.location.pathname);
  window.location.href = `/login?expired=1&callbackUrl=${returnTo}`;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api/proxy${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });

  if (res.status === 401) {
    handleExpiredSession();
    throw new Error("Your session expired. Redirecting to sign in…");
  }

  if (res.status === 403) {
    // Distinct from 401: the session is fine, the role simply lacks the
    // permission. Saying "unauthorized" here sends people to re-login, which
    // never helps.
    const body = await res.json().catch(() => ({}));
    throw new Error(body.message ?? "You don't have permission to do that. Ask an administrator to update your role.");
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    // Some endpoints (e.g. duplicate-timesheet 409s) attach extra fields
    // alongside `message` — preserve them on the thrown Error so callers can
    // react to more than just the message string.
    throw Object.assign(new Error(body.message ?? `Request failed: ${res.status}`), body);
  }

  const text = await res.text();
  return text ? JSON.parse(text) : (undefined as T);
}

export const apiFetchClient = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) => request<T>(path, { method: "POST", body: body ? JSON.stringify(body) : undefined }),
  put: <T>(path: string, body?: unknown) => request<T>(path, { method: "PUT", body: body ? JSON.stringify(body) : undefined }),
  delete: <T>(path: string) => request<T>(path, { method: "DELETE" }),
};
