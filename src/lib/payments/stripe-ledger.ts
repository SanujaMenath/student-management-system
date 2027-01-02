import type { SupabaseClient } from '@supabase/supabase-js';

export interface StripeLedgerPayment {
  invoiceId: string;
  studentId: string | null;
  amount: number;
  sessionId: string;
  paymentIntentId: string | null;
  referenceNo: string | null;
  paidAt: string;
}

/**
 * Records a settled Stripe payment in public.payments.
 * Idempotent on the Stripe Checkout session and PaymentIntent identifiers so
 * webhook retries and verification calls never create duplicate ledger rows.
 */
export async function recordStripeLedgerPayment(
  supabase: SupabaseClient,
  payment: StripeLedgerPayment
): Promise<{ error: string | null }> {
  const { data: existingBySession, error: sessionLookupError } = await supabase
    .from('payments')
    .select('id')
    .eq('stripe_session_id', payment.sessionId)
    .maybeSingle();

  if (sessionLookupError) {
    return { error: sessionLookupError.message };
  }
  if (existingBySession) {
    return { error: null };
  }

  if (payment.paymentIntentId) {
    const { data: existingByIntent, error: intentLookupError } = await supabase
      .from('payments')
      .select('id')
      .eq('stripe_payment_intent_id', payment.paymentIntentId)
      .maybeSingle();

    if (intentLookupError) {
      return { error: intentLookupError.message };
    }
    if (existingByIntent) {
      return { error: null };
    }
  }

  const { error: insertError } = await supabase.from('payments').insert({
    invoice_id: payment.invoiceId,
    student_id: payment.studentId,
    amount: payment.amount,
    currency: 'LKR',
    status: 'paid',
    payment_method: 'card',
    stripe_session_id: payment.sessionId,
    stripe_payment_intent_id: payment.paymentIntentId,
    reference_no: payment.referenceNo,
    paid_at: payment.paidAt,
  });

  // Treat a unique violation as an already-recorded (idempotent) payment.
  if (insertError && insertError.code !== '23505') {
    return { error: insertError.message };
  }

  return { error: null };
}
