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
  const callbackUrl = searchParams.get("callbackUrl") ?? "/dashboard";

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
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-sm rounded-xl border border-border bg-white p-8 shadow-sm">
        <h1 className="mb-1 text-xl font-semibold">Invergis HRMS</h1>
        <p className="mb-6 text-sm text-slate-500">
          {mfaToken ? "Enter the 6-digit code from your authenticator app." : "Sign in to your account."}
        </p>

        {serverError && (
          <div className="mb-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{serverError}</div>
        )}

        {!mfaToken ? (
          <form onSubmit={loginForm.handleSubmit(onLoginSubmit)} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium">Email</label>
              <input
                type="email"
                className="w-full rounded-md border border-border px-3 py-2 text-sm"
                {...loginForm.register("email")}
              />
              {loginForm.formState.errors.email && (
                <p className="mt-1 text-xs text-red-600">{loginForm.formState.errors.email.message}</p>
              )}
            </div>
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-sm font-medium">Password</label>
                <a href="/forgot-password" className="text-xs text-primary hover:underline">
                  Forgot password?
                </a>
              </div>
              <input
                type="password"
                className="w-full rounded-md border border-border px-3 py-2 text-sm"
                {...loginForm.register("password")}
              />
              {loginForm.formState.errors.password && (
                <p className="mt-1 text-xs text-red-600">{loginForm.formState.errors.password.message}</p>
              )}
            </div>
            <button
              type="submit"
              disabled={loginForm.formState.isSubmitting}
              className="w-full rounded-md bg-primary py-2 text-sm font-medium text-primary-foreground disabled:opacity-60"
            >
              {loginForm.formState.isSubmitting ? "Signing in…" : "Sign in"}
            </button>
          </form>
        ) : (
          <form onSubmit={mfaForm.handleSubmit(onMfaSubmit)} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium">Authentication code</label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                className="w-full rounded-md border border-border px-3 py-2 text-center text-lg tracking-widest"
                {...mfaForm.register("code")}
              />
              {mfaForm.formState.errors.code && (
                <p className="mt-1 text-xs text-red-600">{mfaForm.formState.errors.code.message}</p>
              )}
            </div>
            <button
              type="submit"
              disabled={mfaForm.formState.isSubmitting}
              className="w-full rounded-md bg-primary py-2 text-sm font-medium text-primary-foreground disabled:opacity-60"
            >
              Verify
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
