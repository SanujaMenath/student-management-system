'use client';

import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, XCircle } from 'lucide-react';
import { verifyAndMarkInvoicePaid } from '@/actions/stripe';

interface ParentFeePaymentReturnProps {
  status?: string;
  sessionId?: string;
  invoiceNumber?: string;
}

export default function ParentFeePaymentReturn({
  status,
  sessionId,
  invoiceNumber,
}: ParentFeePaymentReturnProps) {
  const [verification, setVerification] = useState<
    | { status: 'idle' | 'verifying' | 'verified' }
    | { status: 'failed'; error: string }
  >({ status: 'idle' });

  useEffect(() => {
    if (status !== 'success') return;

    let active = true;

    if (!sessionId) {
      Promise.resolve().then(() => {
        if (!active) return;
        setVerification({
          status: 'failed',
          error: 'Missing Stripe checkout session ID. Payment could not be verified.',
        });
      });
      return () => {
        active = false;
      };
    }

    Promise.resolve().then(() => {
      if (active) setVerification({ status: 'verifying' });
    });

    verifyAndMarkInvoicePaid(sessionId, invoiceNumber)
      .then((result) => {
        if (!active) return;
        setVerification(
          result.success
            ? { status: 'verified' }
            : {
                status: 'failed',
                error: result.error ?? 'Unable to verify this payment.',
              }
        );
      })
      .catch((error: unknown) => {
        if (!active) return;
        setVerification({
          status: 'failed',
          error:
            error instanceof Error
              ? error.message
              : 'Unable to verify this payment.',
        });
      });

    return () => {
      active = false;
    };
  }, [invoiceNumber, sessionId, status]);

  if (status === 'cancelled') {
    return (
      <div
        role="status"
        className="flex items-center gap-3 rounded-[12px] border border-amber-200 bg-amber-50 p-4 text-[14px] text-amber-800"
      >
        <XCircle className="h-5 w-5 shrink-0 text-amber-600" />
        Checkout was cancelled. No charges were made.
      </div>
    );
  }

  if (status !== 'success') return null;

  if (verification.status === 'failed') {
    return (
      <div
        role="alert"
        className="flex items-center gap-3 rounded-[12px] border border-red-200 bg-red-50 p-4 text-[14px] text-red-700"
      >
        <AlertCircle className="h-5 w-5 shrink-0" />
        {verification.error}
      </div>
    );
  }

  if (verification.status === 'verified') {
    return (
      <div
        role="status"
        className="flex items-center gap-3 rounded-[12px] border border-emerald-200 bg-emerald-50 p-4 text-[14px] text-emerald-800"
      >
        <CheckCircle2 className="h-5 w-5 shrink-0" />
        Payment for invoice {invoiceNumber ?? ''} completed successfully.
      </div>
    );
  }

  return (
    <div
      role="status"
      className="rounded-[12px] border border-[#D8E4DF] bg-white p-4 text-[14px] text-[#6B7280]"
    >
      Verifying your Stripe payment...
    </div>
  );
}
