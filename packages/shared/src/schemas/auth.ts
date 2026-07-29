import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email("Enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const forgotPasswordSchema = z.object({
  email: z.string().email("Enter a valid email address."),
});
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

// minPasswordLength mirrors securitySettings.pwdLength (default 10) from the old app;
// the NestJS AuthService re-validates the live company setting server-side.
export const resetPasswordSchema = z
  .object({
    token: z.string().min(1),
    password: z.string().min(10, "Password must be at least 10 characters."),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

export const mfaVerifySchema = z.object({
  code: z.string().length(6, "Enter the 6-digit code from your authenticator app."),
});
export type MfaVerifyInput = z.infer<typeof mfaVerifySchema>;
