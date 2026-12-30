"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { resetPassword } from "@/actions/auth";
import { AuthCardShell } from "@/components/auth/auth-card-shell";
import { createClient } from "@/lib/supabase/client";
import { MIN_PASSWORD_LENGTH, resetPasswordSchema } from "@/lib/validations/auth";

type SessionStatus = "checking" | "valid" | "invalid";

interface FieldErrors {
  password?: string;
  confirmPassword?: string;
}

export default function ResetPasswordPage() {
  const [sessionStatus, setSessionStatus] = useState<SessionStatus>("checking");
  const [isPending, startTransition] = useTransition();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const hasInvalidLink =
      new URLSearchParams(window.location.search).get("error") === "invalid_link";
    const supabase = createClient();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active && session?.user && !hasInvalidLink) {
        setSessionStatus("valid");
      }
    });

    async function verifyRecoverySession() {
      // Also allows the browser client to consume implicit hash-based recovery tokens.
      const { data } = await supabase.auth.getUser();
      if (!active) return;
      setSessionStatus(data.user && !hasInvalidLink ? "valid" : "invalid");
    }

    void verifyRecoverySession();

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);
    setFieldErrors({});

    const formData = new FormData(e.currentTarget);
    const parsed = resetPasswordSchema.safeParse({
      password: formData.get("password"),
      confirmPassword: formData.get("confirmPassword"),
    });

    if (!parsed.success) {
      const errors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (field === "password" || field === "confirmPassword") {
          errors[field] = errors[field] ?? issue.message;
        }
      }
      setFieldErrors(errors);
      return;
    }

    startTransition(async () => {
      try {
        const res = await resetPassword(formData);
        if (res.error) {
          setErrorMsg(res.error);
          if (res.error.toLowerCase().includes("invalid") || res.error.toLowerCase().includes("expired")) {
            setSessionStatus("invalid");
          }
        } else {
          setSuccessMsg(
            res.message ||
              "Your password has been updated. You can now sign in with your new password."
          );
        }
      } catch {
        setErrorMsg("Unable to update your password right now. Please try again.");
      }
    });
  };

  return (
    <AuthCardShell
      icon={<KeyRound className="w-5 h-5" />}
      title="Set a new password"
      description="Choose a strong password to secure access to your Handahamy portal."
    >
      {sessionStatus === "checking" ? (
        <div className="flex items-center justify-center gap-2 py-8 text-sm text-[#6B7280]">
          <Loader2 className="w-4 h-4 animate-spin text-[#187055]" />
          Verifying your reset link...
        </div>
      ) : sessionStatus === "invalid" ? (
        <div className="space-y-5">
          <div
            role="alert"
            className="rounded-xl bg-red-50 border border-red-200 p-4 flex items-start gap-3"
          >
            <AlertCircle className="w-5 h-5 text-[#EF4444] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-[#082F27]">
                Link invalid or expired
              </p>
              <p className="text-xs text-[#374151] mt-1 leading-relaxed">
                This password reset link is invalid or has expired. Request a new
                one and we&apos;ll send a fresh link to your email.
              </p>
            </div>
          </div>

          <Link
            href="/auth/forgot-password"
            className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#187055] hover:bg-[#145C46] text-white text-sm font-semibold shadow-sm transition"
          >
            Request a new reset link
          </Link>

          <div className="text-center">
            <Link
              href="/auth/login"
              className="inline-flex items-center text-xs font-semibold text-[#187055] hover:underline"
            >
              <ArrowLeft className="w-3.5 h-3.5 mr-1.5" />
              Back to login
            </Link>
          </div>
        </div>
      ) : successMsg ? (
        <div className="space-y-5">
          <div
            role="status"
            className="rounded-xl bg-[#E8F0EC] border border-[#B8D3C8] p-4 flex items-start gap-3"
          >
            <CheckCircle2 className="w-5 h-5 text-[#187055] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-[#082F27]">
                Password updated
              </p>
              <p className="text-xs text-[#374151] mt-1 leading-relaxed">
                {successMsg}
              </p>
            </div>
          </div>

          <Link
            href="/auth/login"
            className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#187055] hover:bg-[#145C46] text-white text-sm font-semibold shadow-sm transition"
          >
            Continue to sign in
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl bg-red-50 p-3 text-xs text-red-600 border border-red-200"
            >
              {errorMsg}
            </div>
          )}

          <div>
            <label
              htmlFor="password"
              className="block text-xs font-semibold text-[#374151] mb-1.5"
            >
              New password
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                name="password"
                required
                minLength={MIN_PASSWORD_LENGTH}
                autoComplete="new-password"
                placeholder="Enter your new password"
                disabled={isPending}
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby="password-hint password-error"
                onChange={() => {
                  setFieldErrors((prev) => ({ ...prev, password: undefined }));
                  setErrorMsg(null);
                }}
                className="w-full pl-4 pr-11 py-3 text-sm rounded-xl border border-[#D8E4DF] bg-white placeholder-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#187055] focus:border-transparent transition disabled:bg-[#F5F8F7]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#6B7280] hover:text-[#082F27] transition p-1"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
            <p id="password-hint" className="text-[11px] text-[#6B7280] mt-1.5">
              At least {MIN_PASSWORD_LENGTH} characters, including a letter and a number.
            </p>
            {fieldErrors.password && (
              <p id="password-error" role="alert" className="text-xs text-[#EF4444] mt-1">
                {fieldErrors.password}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="confirmPassword"
              className="block text-xs font-semibold text-[#374151] mb-1.5"
            >
              Confirm new password
            </label>
            <div className="relative">
              <input
                id="confirmPassword"
                type={showConfirmPassword ? "text" : "password"}
                name="confirmPassword"
                required
                autoComplete="new-password"
                placeholder="Re-enter your new password"
                disabled={isPending}
                aria-invalid={Boolean(fieldErrors.confirmPassword)}
                aria-describedby="confirmPassword-error"
                onChange={() => {
                  setFieldErrors((prev) => ({
                    ...prev,
                    confirmPassword: undefined,
                  }));
                  setErrorMsg(null);
                }}
                className="w-full pl-4 pr-11 py-3 text-sm rounded-xl border border-[#D8E4DF] bg-white placeholder-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#187055] focus:border-transparent transition disabled:bg-[#F5F8F7]"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#6B7280] hover:text-[#082F27] transition p-1"
                aria-label={
                  showConfirmPassword ? "Hide confirm password" : "Show confirm password"
                }
              >
                {showConfirmPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
            {fieldErrors.confirmPassword && (
              <p
                id="confirmPassword-error"
                role="alert"
                className="text-xs text-[#EF4444] mt-1"
              >
                {fieldErrors.confirmPassword}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="w-full mt-2 py-3 px-4 rounded-xl bg-[#187055] hover:bg-[#145C46] text-white text-sm font-semibold shadow-sm transition disabled:opacity-60 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2"
          >
            {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
            {isPending ? "Updating password..." : "Update password"}
          </button>

          <div className="mt-6 flex items-start space-x-2 text-[#6B7280]">
            <ShieldCheck className="w-4 h-4 mt-0.5 shrink-0" />
            <p className="text-[11px] leading-tight">
              Your new password protects access to student and family information.
            </p>
          </div>
        </form>
      )}
    </AuthCardShell>
  );
}
