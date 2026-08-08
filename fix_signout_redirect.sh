bash fix_signout_redirect.sh
rm fix_signout_redirect.sh#!/bin/bash
set -e

cat > 'apps/web/lib/auth.ts' << 'INVERGIS_EOF'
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
INVERGIS_EOF

cat > 'apps/web/components/sidebar-nav.tsx' << 'INVERGIS_EOF'
"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { useState, useEffect } from "react";
import {
  IconDashboard, IconUsers, IconUser, IconBriefcase, IconWallet, IconReceipt,
  IconTrendingUp, IconChart, IconSettings, IconChevronDown, IconMenu, IconX,
} from "@/components/icons";
import { useCan } from "@/hooks/use-permissions";

type NavLeaf = { href: string; label: string };
type NavItem =
  | { href: string; label: string; icon: React.ReactNode; module: string }
  | { key: string; label: string; icon: React.ReactNode; module: string; children: NavLeaf[] };

const NAV: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: <IconDashboard />, module: "DASHBOARD" },
  { href: "/employees", label: "Employees", icon: <IconUser />, module: "EMPLOYEES" },
  {
    key: "recruitment",
    label: "Recruitment",
    module: "RECRUITMENT",
    icon: <IconUsers />,
    children: [
      { href: "/recruitment", label: "Dashboard" },
      { href: "/recruitment/requirements", label: "Requirements" },
      { href: "/recruitment/candidates", label: "Candidates" },
      { href: "/recruitment/pipeline", label: "Pipeline" },
      { href: "/recruitment/partners", label: "Vendors & Clients" },
      { href: "/recruitment/tasks", label: "Tasks" },
    ],
  },
  {
    key: "bench-sales",
    label: "Bench Sales",
    module: "BENCH_SALES",
    icon: <IconBriefcase />,
    children: [
      { href: "/bench-sales", label: "Dashboard" },
      { href: "/bench-sales/consultants", label: "Consultants" },
      { href: "/bench-sales/submissions", label: "Submissions" },
      { href: "/bench-sales/interviews", label: "Interviews" },
      { href: "/bench-sales/reports", label: "Reports" },
    ],
  },
  { href: "/payroll", label: "Payroll", icon: <IconWallet />, module: "PAYROLL" },
  { href: "/expenses", label: "Expenses", icon: <IconReceipt />, module: "EXPENSES" },
  { href: "/revenue", label: "Revenue", icon: <IconTrendingUp />, module: "REVENUE" },
  { href: "/reports", label: "Reports", icon: <IconChart />, module: "REPORTS" },
  { href: "/settings", label: "Settings", icon: <IconSettings />, module: "SETTINGS" },
];

// Group landing pages must match exactly, or every child route would also
// light up the parent link.
const EXACT_ONLY = ["/recruitment", "/bench-sales"];

export function SidebarNav({ userName, companyName }: { userName?: string | null; companyName?: string }) {
  const pathname = usePathname();
  const { can } = useCan();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    recruitment: pathname.startsWith("/recruitment"),
    "bench-sales": pathname.startsWith("/bench-sales"),
  });

  // Close the mobile drawer whenever the route changes, so tapping a link
  // doesn't leave the overlay covering the page you just navigated to.
  useEffect(() => { setMobileOpen(false); }, [pathname]);

  // Opening one group closes the other, keeping the nav short enough that
  // Settings stays reachable without scrolling.
  const openGroupExclusive = (key: string) =>
    setOpenGroups(() => ({
      recruitment: key === "recruitment",
      "bench-sales": key === "bench-sales",
    }));

  const isActive = (href: string) =>
    EXACT_ONLY.includes(href) ? pathname === href : pathname === href || pathname.startsWith(href + "/");

  const initials = (userName ?? "")
    .split(/[\s@.]/).filter(Boolean).slice(0, 2)
    .map((p) => p[0]?.toUpperCase()).join("") || "U";

  const nav = (
    <>
      {/* Header uses the same tone as the main content background, so the
          sidebar reads as continuous with the page rather than a white slab. */}
      <div className="bg-bg px-5 pb-3.5 pt-4">
        <Link href="/dashboard" className="block">
          <Image
            src="/logo.png"
            alt="Invergis Technologies"
            width={180}
            height={59}
            priority
            unoptimized
            className="h-auto w-full max-w-[164px]"
          />
        </Link>
        <div className="mt-2 text-[12px] font-semibold tracking-[.2px] text-muted">
          {companyName ?? "Invergis Workspace"}
        </div>
      </div>

      <nav className="grid gap-0.5 px-3.5 pb-3 pt-4">
        {NAV.filter((item) => can(item.module)).map((item) => {
          if (!("children" in item)) {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`sidebar-link ${active ? "sidebar-link-active" : "sidebar-link-idle"}`}
              >
                <span className="shrink-0 opacity-90">{item.icon}</span>
                {item.label}
              </Link>
            );
          }

          const groupActive = pathname.startsWith(`/${item.key}`);
          const isOpen = openGroups[item.key];

          return (
            <div key={item.key}>
              <button
                onClick={() => openGroupExclusive(item.key)}
                className={`sidebar-link w-full text-left ${
                  groupActive && !isOpen ? "sidebar-link-active" : "sidebar-link-idle"
                }`}
              >
                <span className="shrink-0 opacity-90">{item.icon}</span>
                <span className="flex-1">{item.label}</span>
                <IconChevronDown
                  size={15}
                  className={`shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`}
                />
              </button>

              {isOpen && (
                <div className="mt-0.5 grid gap-0.5 pb-1 pl-[30px]">
                  {item.children.map((child) => (
                    <Link
                      key={child.href}
                      href={child.href}
                      className={`sidebar-sublink ${
                        isActive(child.href)
                          ? "bg-white/15 font-semibold text-white"
                          : "text-sidebar-muted hover:bg-white/[.07] hover:text-white"
                      }`}
                    >
                      {child.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      <div className="mt-auto border-t border-white/10 px-3.5 py-4">
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-blue text-[12px] font-bold text-white">
            {initials}
          </span>
          <div className="min-w-0 flex-1">
            <strong className="block truncate text-[13px] font-semibold text-white" title={userName ?? undefined}>
              {userName ?? "Signed in"}
            </strong>
            <button
              onClick={async () => {
                // Auth.js builds callbackUrl against AUTH_URL, which is
                // localhost — wrong whenever the app is reached on another
                // host (Codespaces, a preview deploy, a real domain). Handle
                // the redirect ourselves so it stays on the current origin.
                await signOut({ redirect: false });
                window.location.href = "/login";
              }}
              className="cursor-pointer border-0 bg-transparent p-0 text-[12px] text-sidebar-muted transition-colors hover:text-white"
            >
              Sign out
            </button>
          </div>
        </div>
      </div>
    </>
  );

  return (
    <>
      {/* Mobile top bar — the sidebar itself is hidden below lg. */}
      <div className="sticky top-0 z-40 flex items-center gap-3 border-b border-line bg-white px-4 py-3 lg:hidden">
        <button onClick={() => setMobileOpen(true)} className="text-ink" aria-label="Open navigation">
          <IconMenu />
        </button>
        <Image src="/logo.png" alt="Invergis" width={120} height={39} unoptimized className="h-7 w-auto" />
      </div>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-[#0d2f4acc]" onClick={() => setMobileOpen(false)} />
          <aside className="sidebar-shell absolute left-0 top-0 flex h-full w-[270px] flex-col overflow-y-auto">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-3 z-10 text-white"
              aria-label="Close navigation"
            >
              <IconX />
            </button>
            {nav}
          </aside>
        </div>
      )}

      <aside className="sidebar-shell hidden h-screen w-[250px] shrink-0 flex-col overflow-y-auto lg:sticky lg:top-0 lg:flex">
        {nav}
      </aside>
    </>
  );
}
INVERGIS_EOF

cat > 'apps/web/app/(auth)/login/page.tsx' << 'INVERGIS_EOF'
"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { signIn } from "next-auth/react";
import { loginSchema, mfaVerifySchema, type LoginInput, type MfaVerifyInput } from "@invergis/shared";

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  // Only same-site paths are honoured — an absolute URL in the query string
  // would otherwise let a crafted link redirect users off-site after login.
  const rawCallback = searchParams.get("callbackUrl") ?? "/dashboard";
  const callbackUrl = rawCallback.startsWith("/") && !rawCallback.startsWith("//")
    ? rawCallback
    : "/dashboard";
  const wasExpired = searchParams.get("expired") === "1";

  const [mfaToken, setMfaToken] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const loginForm = useForm<LoginInput>({ resolver: zodResolver(loginSchema) });
  const mfaForm = useForm<MfaVerifyInput>({ resolver: zodResolver(mfaVerifySchema) });

  async function onLoginSubmit(values: LoginInput) {
    setServerError(null);
    const result = await signIn("credentials", { ...values, redirect: false });

    if (result?.error?.startsWith("MFA_REQUIRED:")) {
      setMfaToken(result.error.replace("MFA_REQUIRED:", ""));
      return;
    }
    if (result?.error) {
      setServerError("Invalid email or password.");
      return;
    }
    router.push(callbackUrl);
  }

  async function onMfaSubmit(values: MfaVerifyInput) {
    setServerError(null);
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/auth/mfa/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mfaToken, code: values.code }),
    });
    if (!res.ok) {
      setServerError("Invalid authentication code.");
      return;
    }
    router.push(callbackUrl);
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-bg px-4">
      <div className="w-full max-w-[400px]">
        <div className="mb-6 flex justify-center">
          {/* Plain img, not next/image — the optimizer adds nothing for a
              fixed-size static asset and has failed intermittently here. */}
          <img src="/logo.png" alt="Invergis Technologies" width={220} className="h-auto w-[220px]" />
        </div>

        <div className="panel p-8 shadow-[0_8px_36px_rgba(16,36,61,.08)]">
          <h1 className="mb-1 text-[20px] font-bold tracking-tight">
            {mfaToken ? "Two-factor authentication" : "Sign in"}
          </h1>
          <p className="subtitle mb-6">
            {mfaToken ? "Enter the 6-digit code from your authenticator app." : "Access your payroll workspace."}
          </p>

          {wasExpired && !serverError && (
            <div className="mb-4 rounded-lg bg-warn-bg px-3 py-2.5 text-[13px] font-semibold text-warn">
              Your session expired. Please sign in again.
            </div>
          )}

          {serverError && (
            <div className="mb-4 rounded-lg bg-bad-bg px-3 py-2.5 text-[13px] font-semibold text-bad">{serverError}</div>
          )}

          {!mfaToken ? (
            <form onSubmit={loginForm.handleSubmit(onLoginSubmit)} className="grid gap-4">
              <label className="field-label">
                EMAIL
                <input type="email" className="input" {...loginForm.register("email")} />
                {loginForm.formState.errors.email && (
                  <span className="text-[12px] font-normal text-bad">{loginForm.formState.errors.email.message}</span>
                )}
              </label>

              <label className="field-label">
                <span className="flex items-center justify-between">
                  PASSWORD
                  <a href="/forgot-password" className="text-[12px] font-semibold text-blue hover:underline">Forgot password?</a>
                </span>
                <input type="password" className="input" {...loginForm.register("password")} />
                {loginForm.formState.errors.password && (
                  <span className="text-[12px] font-normal text-bad">{loginForm.formState.errors.password.message}</span>
                )}
              </label>

              <button type="submit" disabled={loginForm.formState.isSubmitting} className="btn-primary w-full justify-center disabled:opacity-60">
                {loginForm.formState.isSubmitting ? "Signing in…" : "Sign in"}
              </button>
            </form>
          ) : (
            <form onSubmit={mfaForm.handleSubmit(onMfaSubmit)} className="grid gap-4">
              <label className="field-label">
                AUTHENTICATION CODE
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  className="input text-center text-[20px] tracking-[0.4em]"
                  {...mfaForm.register("code")}
                />
                {mfaForm.formState.errors.code && (
                  <span className="text-[12px] font-normal text-bad">{mfaForm.formState.errors.code.message}</span>
                )}
              </label>
              <button type="submit" disabled={mfaForm.formState.isSubmitting} className="btn-primary w-full justify-center disabled:opacity-60">
                Verify
              </button>
              <button type="button" onClick={() => { setMfaToken(null); setServerError(null); }} className="btn-link">
                ← Back to sign in
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
INVERGIS_EOF

echo "Sign out now stays on the current host. Restart pnpm dev."
