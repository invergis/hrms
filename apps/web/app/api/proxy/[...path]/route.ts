cat > "apps/web/app/api/proxy/[...path]/route.ts" << 'EOF'
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";

async function proxy(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const session = await auth();
  if ((session as any)?.error === "RefreshAccessTokenError") {
    return NextResponse.json({ message: "Session expired, please log in again." }, { status: 401 });
  }
  const accessToken = (session as any)?.accessToken;
  if (!accessToken) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const { path } = await params;
  const targetPath = path.join("/");
  const url = `${process.env.NEXT_PUBLIC_API_URL}/${targetPath}${req.nextUrl.search}`;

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