"use client";

import { useState, useSyncExternalStore, useTransition } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Loader2, Mail } from "lucide-react";
import { requestPasswordReset } from "@/actions/auth";
import { AuthCardShell } from "@/components/auth/auth-card-shell";

const REMEMBER_EMAIL_KEY = "handahamy_remember_email";
const emptySubscribe = () => () => {};

export default function ForgotPasswordPage() {
  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const storedEmail = useSyncExternalStore(
    emptySubscribe,
    () => localStorage.getItem(REMEMBER_EMAIL_KEY) ?? "",
    () => ""
  );

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      try {
        const res = await requestPasswordReset(formData);
        if (res.error) {
          setErrorMsg(res.error);
        } else {
          setSuccessMsg(
            res.message ||
              "If an account exists for that email, a password reset link has been sent."
          );
        }
      } catch {
        setErrorMsg("Unable to send the reset link right now. Please try again.");
      }
    });
  };

  return (
    <AuthCardShell
      icon={<Mail className="w-5 h-5" />}
      title="Forgot your password?"
      description="Enter your registered email address and we'll send you a secure link to reset it."
    >
      {errorMsg && (
        <div
          role="alert"
          className="mb-4 rounded-xl bg-red-50 p-3 text-xs text-red-600 border border-red-200"
        >
          {errorMsg}
        </div>
      )}

      {successMsg ? (
        <div className="space-y-5">
          <div
            role="status"
            className="rounded-xl bg-[#E8F0EC] border border-[#B8D3C8] p-4 flex items-start gap-3"
          >
            <CheckCircle2 className="w-5 h-5 text-[#187055] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-[#082F27]">
                Check your inbox
              </p>
              <p className="text-xs text-[#374151] mt-1 leading-relaxed">
                {successMsg} The link expires shortly, so be sure to use it soon.
              </p>
            </div>
          </div>

          <Link
            href="/auth/login"
            className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl border border-[#B8D3C8] bg-white hover:bg-[#E8F0EC] text-[#082F27] text-sm font-semibold transition"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to login
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label
              htmlFor="email"
              className="block text-xs font-semibold text-[#374151] mb-1.5"
            >
              Email address
            </label>
            <input
              id="email"
              type="email"
              name="email"
              required
              autoComplete="email"
              defaultValue={storedEmail}
              key={storedEmail}
              placeholder="you@handahamy.edu.lk"
              disabled={isPending}
              className="w-full px-4 py-3 text-sm rounded-xl border border-[#D8E4DF] bg-white placeholder-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#187055] focus:border-transparent transition disabled:bg-[#F5F8F7]"
            />
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="w-full mt-2 py-3 px-4 rounded-xl bg-[#187055] hover:bg-[#145C46] text-white text-sm font-semibold shadow-sm transition disabled:opacity-60 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2"
          >
            {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
            {isPending ? "Sending reset link..." : "Send reset link"}
          </button>

          <div className="pt-1 text-center">
            <Link
              href="/auth/login"
              className="inline-flex items-center text-xs font-semibold text-[#187055] hover:underline"
            >
              <ArrowLeft className="w-3.5 h-3.5 mr-1.5" />
              Back to login
            </Link>
          </div>
        </form>
      )}
    </AuthCardShell>
  );
}
