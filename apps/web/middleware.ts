import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { auth } from "./lib/auth";

// Protects every route except the public auth pages, and centralizes the
// "not logged in -> /login" redirect that used to live inline in the old
// app's index.html script (checking currentUser in localStorage).
const PUBLIC_PATHS = ["/login", "/forgot-password", "/reset-password"];

export default auth((req: NextRequest & { auth: unknown }) => {
  const isPublic = PUBLIC_PATHS.some((p) => req.nextUrl.pathname.startsWith(p));
  if (!req.auth && !isPublic) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("callbackUrl", req.nextUrl.pathname);
    return NextResponse.redirect(loginUrl);
  }
  if (req.auth && isPublic) {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }
  return NextResponse.next();
});

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
