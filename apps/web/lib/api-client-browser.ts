"use client";

import { useSession } from "next-auth/react";

// Client-component counterpart to lib/api-client.ts (which is server-only,
// since it calls the server-only `auth()` helper). Reads the access token
// from the Auth.js session already available on the client.
export async function apiFetchClient<T>(path: string): Promise<T> {
  const res = await fetch(`/api/proxy${path}`);
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  return res.json();
}
