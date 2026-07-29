"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { forgotPasswordSchema, type ForgotPasswordInput } from "@invergis/shared";

export default function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const form = useForm<ForgotPasswordInput>({ resolver: zodResolver(forgotPasswordSchema) });

  async function onSubmit(values: ForgotPasswordInput) {
    await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/auth/forgot-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    // Always show success, regardless of whether the email exists (matches API behavior).
    setSent(true);
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-sm rounded-xl border border-border bg-white p-8 shadow-sm">
        <h1 className="mb-1 text-xl font-semibold">Reset your password</h1>
        {sent ? (
          <p className="mt-4 text-sm text-slate-600">
            If an account exists for that email, a reset link has been sent.
          </p>
        ) : (
          <>
            <p className="mb-6 text-sm text-slate-500">Enter your email and we'll send you a reset link.</p>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium">Email</label>
                <input
                  type="email"
                  className="w-full rounded-md border border-border px-3 py-2 text-sm"
                  {...form.register("email")}
                />
                {form.formState.errors.email && (
                  <p className="mt-1 text-xs text-red-600">{form.formState.errors.email.message}</p>
                )}
              </div>
              <button
                type="submit"
                disabled={form.formState.isSubmitting}
                className="w-full rounded-md bg-primary py-2 text-sm font-medium text-primary-foreground disabled:opacity-60"
              >
                Send reset link
              </button>
            </form>
          </>
        )}
        <a href="/login" className="mt-6 block text-center text-xs text-primary hover:underline">
          Back to sign in
        </a>
      </div>
    </div>
  );
}
