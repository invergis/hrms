import { auth } from "./auth";

// Central fetch wrapper: attaches the Auth.js-managed access token to every
// call to the NestJS API, so feature code never handles tokens directly.
export async function apiFetch(path: string, init: RequestInit = {}) {
  const session = await auth();
  const accessToken = (session as any)?.accessToken;

  const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      ...init.headers,
    },
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.message ?? `Request failed: ${res.status}`);
  }
  return res.json();
}
