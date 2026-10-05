"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { signIn } from "next-auth/react";
import { loginSchema, mfaVerifySchema, type LoginInput, type MfaVerifyInput } from "@invergis/shared";

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  // Only same-site paths are honoured — an absolute or protocol-relative URL
  // in the query string would otherwise let a crafted link redirect users
  // off-site right after they log in.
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
      setServerError(
        result.code === "account_locked"
          ? "This account is locked after too many failed attempts. Try again in 15 minutes, or reset your password."
          : result.code === "service_unavailable"
            ? "Can't reach the server right now. Please try again in a minute."
            : "Invalid email or password.",
      );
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
          <img src="/logo.png" alt="Invergis Technologies" width={220} className="h-auto w-[220px] max-w-full" />
        </div>

        <div className="panel p-6 sm:p-8">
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
                  className="input h-auto text-center text-[20px] tracking-[0.4em]"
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
