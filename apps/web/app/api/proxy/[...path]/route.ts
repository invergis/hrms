import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { auth } from "@/lib/auth";

// Same-origin proxy so client components can call apiFetchClient("/api/...")
// without ever holding the raw JWT in browser JS.
//
// getToken() reads the session cookie straight off the request, which avoids
// the sync-dynamic-apis warning auth() triggers under Next 15. The cookie name
// differs between Auth.js versions and between http/https, so we try the known
// variants before falling back to auth().
const COOKIE_NAMES = [
  "authjs.session-token",           // Auth.js v5, http
  "__Secure-authjs.session-token",  // Auth.js v5, https
  "next-auth.session-token",        // NextAuth v4, http
  "__Secure-next-auth.session-token", // NextAuth v4, https
];

async function resolveToken(req: NextRequest): Promise<Record<string, any> | null> {
  for (const cookieName of COOKIE_NAMES) {
    if (!req.cookies.get(cookieName)) continue;
    try {
      const token = await getToken({
        req,
        secret: process.env.AUTH_SECRET,
        cookieName,
        secureCookie: cookieName.startsWith("__Secure-"),
      });
      if (token) return token as Record<string, any>;
    } catch {
      // try the next candidate
    }
  }

  // Nothing matched — fall back to the supported API so auth still works even
  // if Auth.js changes its cookie naming again. Costs one warning per request.
  const session = await auth();
  return (session as Record<string, any> | null) ?? null;
}

async function proxy(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const token = await resolveToken(req);

  if (token?.error === "RefreshAccessTokenError") {
    return NextResponse.json({ message: "Session expired, please log in again." }, { status: 401 });
  }

  const accessToken = token?.accessToken;
  if (!accessToken) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const { path } = await params;
  const targetPath = path.join("/"); // already includes the leading "api" segment
  const url = `${process.env.NEXT_PUBLIC_API_URL}/${targetPath}${req.nextUrl.search}`;

  const incomingType = req.headers.get("content-type") ?? "";
  // File uploads arrive as multipart with a generated boundary. Reading them
  // as text and re-declaring the type corrupts the body, so pass the raw
  // stream through and let the caller's own Content-Type stand.
  const isMultipart = incomingType.startsWith("multipart/form-data");

  const headers: Record<string, string> = { Authorization: `Bearer ${accessToken}` };
  if (!isMultipart) headers["Content-Type"] = "application/json";
  else headers["Content-Type"] = incomingType; // keeps the boundary intact

  const hasBody = !["GET", "HEAD"].includes(req.method);

  const res = await fetch(url, {
    method: req.method,
    headers,
    body: hasBody
      ? (isMultipart ? Buffer.from(await req.arrayBuffer()) : await req.text())
      : undefined,
  });

  // Downloads and exports aren't JSON — mirror whatever the API returned
  // rather than mislabelling a spreadsheet as application/json.
  const responseType = res.headers.get("content-type") ?? "application/json";
  if (!responseType.includes("application/json")) {
    return new NextResponse(Buffer.from(await res.arrayBuffer()), {
      status: res.status,
      headers: {
        "Content-Type": responseType,
        ...(res.headers.get("content-disposition")
          ? { "Content-Disposition": res.headers.get("content-disposition")! }
          : {}),
      },
    });
  }

  const body = await res.text();
  return new NextResponse(body, { status: res.status, headers: { "Content-Type": "application/json" } });
}

export { proxy as GET, proxy as POST, proxy as PUT, proxy as DELETE, proxy as PATCH };
