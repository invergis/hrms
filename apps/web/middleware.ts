import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { auth } from "./lib/auth";

// Protects every route except the public auth pages, and centralizes the
// "not logged in -> /login" redirect that used to live inline in the old
// app's index.html script (checking currentUser in localStorage).
const PUBLIC_PATHS = ["/login", "/forgot-password", "/reset-password"];

export default auth((req: NextRequest & { auth: unknown }) => {
  const isPublic = PUBLIC_PATHS.some((p) => req.nextUrl.pathname.startsWith(p));

  // A session whose refresh failed still exists, but every API call it makes
  // will 401. Treating it as unauthenticated here is what stops the user
  // sitting on a page watching silent failures — and, critically, stops
  // /login bouncing them straight back to a broken /dashboard.
  const refreshFailed = (req.auth as { error?: string } | null)?.error === "RefreshAccessTokenError";
  const isAuthenticated = !!req.auth && !refreshFailed;

  if (!isAuthenticated && !isPublic) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("callbackUrl", req.nextUrl.pathname);
    if (refreshFailed) loginUrl.searchParams.set("expired", "1");
    return NextResponse.redirect(loginUrl);
  }

  if (isAuthenticated && isPublic) {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }

  return NextResponse.next();
});

export const config = {
  // Paths with a file extension (logo.png etc.) are static assets, not pages.
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
