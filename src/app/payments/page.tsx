"use client";

import { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  CreditCard,
  Search,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ShieldCheck,
  Receipt,
  XCircle,
} from "lucide-react";
import {
  lookupStudentInvoice,
  type InvoiceLookupResponse,
} from "@/actions/payments";
import { createStripeCheckoutSession, verifyAndMarkInvoicePaid } from "@/actions/stripe";
import PublicNavbar from "@/components/shared/PublicNavbar";
import Footer from "@/components/shared/Footer";

interface PaymentDataState {
  student: NonNullable<InvoiceLookupResponse["student"]>;
  invoice: NonNullable<InvoiceLookupResponse["invoice"]>;
}

function PaymentsContent() {
  const searchParams = useSearchParams();
  const paymentStatus = searchParams.get("status");
  const paidInvoiceNo = searchParams.get("invoice_no");
  const sessionId = searchParams.get("session_id");

  const [admissionIndex, setAdmissionIndex] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [paymentData, setPaymentData] = useState<PaymentDataState | null>(null);
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [verificationState, setVerificationState] = useState<{
    status: "idle" | "verifying" | "verified" | "failed";
    error?: string;
  }>({ status: "idle" });

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!admissionIndex.trim()) return;

    setErrorMsg(null);
    setPaymentData(null);
    setLoading(true);

    try {
      const res = await lookupStudentInvoice(admissionIndex);
      if (res.error || !res.student || !res.invoice) {
        setErrorMsg(res.error ?? "Unable to locate pending invoice.");
      } else {
        setPaymentData({ student: res.student, invoice: res.invoice });
      }
    } catch {
      setErrorMsg("Failed to fetch invoice. Please verify connection.");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    if (paymentStatus !== "success") return;

    let active = true;
    if (!sessionId) {
      Promise.resolve().then(() => {
        if (active) {
          setVerificationState({
            status: "failed",
            error: "Missing Stripe checkout session ID. Payment could not be verified.",
          });
        }
      });
      return () => {
        active = false;
      };
    }

    Promise.resolve().then(() => {
      if (active) setVerificationState({ status: "verifying" });
    });

    verifyAndMarkInvoicePaid(sessionId, paidInvoiceNo ?? undefined).then((res) => {
      if (!active) return;
      if (res.success) {
        setVerificationState({ status: "verified" });
      } else {
        setVerificationState({
          status: "failed",
          error: res.error ?? "Unable to verify Stripe payment.",
        });
      }
    });

    return () => {
      active = false;
    };
  }, [paymentStatus, paidInvoiceNo, sessionId]);
  
  const handleStripeCheckout = async () => {
    if (!paymentData) return;
    setIsRedirecting(true);
    setErrorMsg(null);

    const res = await createStripeCheckoutSession({
      invoiceId: paymentData.invoice.id,
      invoiceNumber: paymentData.invoice.invoice_number,
      amountLKR: Number(paymentData.invoice.amount),
      studentName: `${paymentData.student.first_name} ${paymentData.student.last_name}`,
      admissionNumber: paymentData.student.admission_number,
      billingMonth: paymentData.invoice.billing_month,
    });

    if (res?.error) {
      setErrorMsg(res.error);
      setIsRedirecting(false);
      return;
    }

    if (res?.url) {
      window.location.href = res.url;
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-white text-[#374151]">
      <PublicNavbar />

      {/* Main Content */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-6 py-12">
        <div className="text-center max-w-xl mx-auto mb-10">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-[#0C4A35] text-xs font-bold mb-3">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Stripe Encrypted Payment</span>
          </div>
          <h1 className="text-3xl font-extrabold text-[#082F27] tracking-tight">
            Handahamy Tuition & Care Fees
          </h1>
          <p className="text-xs sm:text-sm text-[#6B7280] mt-2 leading-relaxed">
            Enter your child&apos;s Admission Number (e.g. HDH-2026-002) to look up
            outstanding invoices and proceed to Stripe checkout.
          </p>
        </div>

        {/* Success / Verification Banner */}
        {paymentStatus === "success" && verificationState.status === "verified" && (
          <div className="bg-white rounded-3xl p-8 max-w-md mx-auto border border-[#D8E4DF] shadow-xl text-center space-y-4 mb-8">
            <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold text-[#082F27]">
              Payment Completed!
            </h3>
            <p className="text-xs text-[#6B7280]">
              Invoice{" "}
              <strong className="text-[#082F27]">{paidInvoiceNo}</strong> has
              been verified and cleared via Stripe.
            </p>
            <Link
              href="/payments"
              className="inline-block w-full py-3 rounded-xl bg-[#187055] hover:bg-[#145C46] text-white text-xs font-semibold transition"
            >
              Done
            </Link>
          </div>
        )}

        {paymentStatus === "success" &&
          (verificationState.status === "idle" ||
            verificationState.status === "verifying") && (
            <div className="bg-white rounded-3xl p-8 max-w-md mx-auto border border-[#D8E4DF] shadow-sm text-center space-y-3 mb-8">
              <h3 className="text-base font-bold text-[#082F27]">
                Verifying Payment...
              </h3>
              <p className="text-xs text-[#6B7280]">
                Confirming your Stripe checkout session for invoice{" "}
                <strong className="text-[#082F27]">{paidInvoiceNo}</strong>.
              </p>
            </div>
          )}

        {paymentStatus === "success" && verificationState.status === "failed" && (
          <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-3 max-w-md mx-auto mb-8">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
            <span>
              {verificationState.error ||
                "We could not verify this Stripe payment. Please contact administration."}
            </span>
          </div>
        )}

        {/* Cancellation Alert */}
        {paymentStatus === "cancelled" && (
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center gap-3 max-w-md mx-auto mb-8">
            <XCircle className="w-5 h-5 text-amber-600 shrink-0" />
            <span>
              Checkout was cancelled. No charges were made to your account.
            </span>
          </div>
        )}

        {!(paymentStatus === "success" && verificationState.status === "verified") && (
          <div className="space-y-6">
            {/* Lookup Card */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#D8E4DF] shadow-sm max-w-lg mx-auto">
              <form onSubmit={handleLookup} className="space-y-4">
                <label className="block text-xs font-bold text-[#082F27]">
                  Student Admission ID
                </label>
                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
                  <input
                    type="text"
                    value={admissionIndex}
                    onChange={(e) => setAdmissionIndex(e.target.value)}
                    placeholder="e.g. HDH-2026-002"
                    className="w-full pl-10 pr-4 py-3 text-xs uppercase tracking-wider rounded-xl border border-[#D8E4DF] focus:outline-none focus:ring-2 focus:ring-[#187055]/20 focus:border-[#187055]"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-xl bg-[#187055] hover:bg-[#145C46] text-white text-xs font-semibold flex items-center justify-center gap-2 transition disabled:opacity-60"
                >
                  {loading ? "Searching Records..." : "Check Outstanding Fees"}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              {errorMsg && (
                <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}
              <p className="mt-5 text-center text-[11px] text-[#6B7280]">
                Payments secured by Stripe.
              </p>
            </div>

            {/* Invoice Review & Stripe Checkout Card */}
            {paymentData && (
              <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#D8E4DF] shadow-sm max-w-lg mx-auto animate-in fade-in zoom-in-95 duration-150">
                <div className="flex items-center justify-between pb-4 border-b border-[#D8E4DF]">
                  <div className="flex items-center gap-2.5">
                    <Receipt className="w-5 h-5 text-[#187055]" />
                    <h3 className="text-sm font-bold text-[#082F27]">
                      Invoice {paymentData.invoice.invoice_number}
                    </h3>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                    Awaiting Payment
                  </span>
                </div>

                <div className="py-4 space-y-2 text-xs">
                  <div className="flex justify-between text-[#6B7280]">
                    <span>Student:</span>
                    <span className="font-bold text-[#082F27]">
                      {paymentData.student.first_name}{" "}
                      {paymentData.student.last_name}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#6B7280]">
                    <span>Class / Program:</span>
                    <span className="font-semibold text-[#082F27]">
                      {paymentData.student.classes?.name || "Enrolled"}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#6B7280]">
                    <span>Billing Term:</span>
                    <span className="text-[#082F27]">
                      {paymentData.invoice.term} (
                      {paymentData.invoice.billing_month})
                    </span>
                  </div>
                  <div className="flex justify-between text-[#6B7280]">
                    <span>Due Date:</span>
                    <span className="text-[#082F27]">
                      {paymentData.invoice.due_date}
                    </span>
                  </div>

                  <div className="pt-3 border-t border-[#D8E4DF] flex justify-between items-center text-sm font-bold">
                    <span>Total Due:</span>
                    <span className="text-xl text-[#187055]">
                      LKR {Number(paymentData.invoice.amount).toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t border-[#D8E4DF] space-y-3">
                  <button
                    onClick={handleStripeCheckout}
                    disabled={isRedirecting}
                    className="w-full py-3.5 rounded-xl bg-[#187055] hover:bg-[#145C46] text-white text-xs font-bold transition flex items-center justify-center gap-2 shadow-sm disabled:opacity-60"
                  >
                    <CreditCard className="w-4 h-4" />
                    <span>
                      {isRedirecting
                        ? "Redirecting to Stripe..."
                        : `Pay LKR ${Number(paymentData.invoice.amount).toLocaleString()} with Card`}
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

export default function PaymentsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F4F6F5] flex items-center justify-center text-xs text-slate-500">
          Loading payment portal...
        </div>
      }
    >
      <PaymentsContent />
    </Suspense>
  );
}
