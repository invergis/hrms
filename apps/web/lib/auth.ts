import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { loginSchema } from "@invergis/shared";

// Reasons a sign-in fails other than a wrong password, passed to the login
// page as `code` so it can say what actually happened. Without these, a locked
// account or an unreachable API both read as "Invalid email or password",
// even when the password is right.
class AccountLocked extends CredentialsSignin { code = "account_locked"; }
class ServiceUnavailable extends CredentialsSignin { code = "service_unavailable"; }

// Auth.js delegates the actual credential check to the NestJS API (single
// source of truth for auth logic, MFA, and lockout — shared by any future
// non-Next.js client too). This just wraps the resulting JWT pair in a
// Next.js session cookie.
export const { handlers, signIn, signOut, auth } = NextAuth({
  trustHost: true,
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) return null;

        let res: Response;
        try {
          res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(parsed.data),
          });
        } catch {
          throw new ServiceUnavailable();
        }
        // 403 is the API's lockout after repeated failed logins.
        if (res.status === 403) throw new AccountLocked();
        if (res.status >= 500) throw new ServiceUnavailable();
        if (!res.ok) return null;
        const data = await res.json();

        if (data.requiresMfa) {
          // Signals the login form to show the MFA step; no session is created yet.
          throw new Error(`MFA_REQUIRED:${data.mfaToken}`);
        }

        return {
          id: "pending", // replaced by JWT callback below, decoded from the access token
          email: parsed.data.email,
          accessToken: data.accessToken,
          refreshToken: data.refreshToken,
          accessTokenExpires: Date.now() + 14 * 60 * 1000, // JWT_ACCESS_TTL is 15m; refresh a minute early
        } as any;
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        return { ...token, ...user };
      }
      // Still valid — nothing to do.
      if (Date.now() < (token as any).accessTokenExpires) {
        return token;
      }
      // Expired — use the refresh token to get a new pair.
      return refreshAccessToken(token);
    },
    async session({ session, token }) {
      (session as any).accessToken = (token as any).accessToken;
      (session as any).refreshToken = (token as any).refreshToken;
      (session as any).error = (token as any).error;
      // Build session.user explicitly rather than mutating it — Auth.js only
      // populates it when the authorize() result matches its expected shape,
      // and ours carries custom token fields, so it can arrive undefined.
      const email = (token as any).email ?? session.user?.email ?? null;
      session.user = { ...(session.user ?? {}), email, id: (token as any).sub ?? "" } as typeof session.user;
      return session;
    },
  },
});

async function refreshAccessToken(token: any) {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: token.refreshToken }),
    });
    if (!res.ok) throw new Error("Refresh failed");
    const refreshed = await res.json();
    return {
      ...token,
      accessToken: refreshed.accessToken,
      refreshToken: refreshed.refreshToken ?? token.refreshToken,
      accessTokenExpires: Date.now() + 14 * 60 * 1000,
      error: undefined,
    };
  } catch {
    // Refresh failed (e.g. refresh token also expired/revoked) — mark the
    // session as errored so pages can detect this and force a fresh login,
    // rather than silently keeping a session that will never work again.
    return { ...token, error: "RefreshAccessTokenError" };
  }
}
