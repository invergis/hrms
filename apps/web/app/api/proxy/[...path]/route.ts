import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";

// Same-origin proxy so client components can call apiFetchClient("/api/...")
// without ever holding the raw JWT in browser JS — the access token is
// attached here, server-side, from the Auth.js session cookie.
async function proxy(req: NextRequest, { params }: { params: { path: string[] } }) {
  const session = await auth();
  const accessToken = (session as any)?.accessToken;
  if (!accessToken) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const targetPath = params.path.join("/");
  const url = `${process.env.NEXT_PUBLIC_API_URL}/api/${targetPath}${req.nextUrl.search}`;

  const res = await fetch(url, {
    method: req.method,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: ["GET", "HEAD"].includes(req.method) ? undefined : await req.text(),
  });

  const body = await res.text();
  return new NextResponse(body, { status: res.status, headers: { "Content-Type": "application/json" } });
}

export { proxy as GET, proxy as POST, proxy as PUT, proxy as DELETE, proxy as PATCH };
