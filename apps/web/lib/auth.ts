import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { loginSchema } from "@invergis/shared";

// Auth.js delegates the actual credential check to the NestJS API (single
// source of truth for auth logic, MFA, and lockout — shared by any future
// non-Next.js client too). This just wraps the resulting JWT pair in a
// Next.js session cookie.
export const { handlers, signIn, signOut, auth } = NextAuth({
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

        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(parsed.data),
        });
        if (!res.ok) return null;
        const data = await res.json();

        if (data.requiresMfa) {
          // Signals the login form to show the MFA step; no session is created yet.
          throw new Error(`MFA_REQUIRED:${data.mfaToken}`);
        }

        return {
          id: "pending", // replaced by JWT callback below, decoded from the access token
          accessToken: data.accessToken,
          refreshToken: data.refreshToken,
        } as any;
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        Object.assign(token, user);
      }
      return token;
    },
    async session({ session, token }) {
      (session as any).accessToken = token.accessToken;
      (session as any).refreshToken = token.refreshToken;
      return session;
    },
  },
});
