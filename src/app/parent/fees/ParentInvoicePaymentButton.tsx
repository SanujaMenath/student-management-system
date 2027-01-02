'use client';

import { useState } from 'react';
import { CreditCard, LoaderCircle } from 'lucide-react';
import { createStripeCheckoutSession } from '@/actions/stripe';

interface ParentInvoicePaymentButtonProps {
  invoiceId: string;
  invoiceNumber: string;
  studentName: string;
  admissionNumber: string;
  billingMonth: string;
}

export default function ParentInvoicePaymentButton({
  invoiceId,
  invoiceNumber,
  studentName,
  admissionNumber,
  billingMonth,
}: ParentInvoicePaymentButtonProps) {
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePayment = async () => {
    setIsRedirecting(true);
    setError(null);

    try {
      const result = await createStripeCheckoutSession({
        invoiceId,
        invoiceNumber,
        studentName,
        admissionNumber,
        billingMonth,
        returnToParentPortal: true,
      });

      if (result.error) {
        setError(result.error);
        setIsRedirecting(false);
        return;
      }

      if (!result.url) {
        setError('Unable to start checkout. Please try again.');
        setIsRedirecting(false);
        return;
      }

      window.location.assign(result.url);
    } catch (paymentError) {
      setError(
        paymentError instanceof Error
          ? paymentError.message
          : 'Unable to start checkout. Please try again.'
      );
      setIsRedirecting(false);
    }
  };

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={handlePayment}
        disabled={isRedirecting}
        className="inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#187055] px-4 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-[#145C46] disabled:cursor-wait disabled:opacity-60"
      >
        {isRedirecting ? (
          <LoaderCircle className="h-4 w-4 animate-spin" />
        ) : (
          <CreditCard className="h-4 w-4" />
        )}
        {isRedirecting ? 'Redirecting to Stripe...' : 'Pay with card'}
      </button>
      {error && (
        <p role="alert" className="max-w-xs text-[12px] text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
