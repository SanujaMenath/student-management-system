'use server';

import { stripe } from '@/lib/payments/stripe';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import { isValidUuid } from '@/lib/supabase/filter-utils';
import { recordStripeLedgerPayment } from '@/lib/payments/stripe-ledger';

interface CreateCheckoutParams {
  invoiceId: string;
  invoiceNumber: string;
  amountLKR?: number;
  studentName: string;
  admissionNumber: string;
  billingMonth: string;
  returnToParentPortal?: boolean;
}

export async function createStripeCheckoutSession(params: CreateCheckoutParams) {
  try {
    if (!isValidUuid(params.invoiceId)) {
      return { error: 'Invalid invoice identifier.' };
    }

    if (params.returnToParentPortal) {
      const supabase = await createClient();
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        return { error: 'Authentication required.' };
      }

      const { data: parentInvoice, error: parentInvoiceError } = await supabase
        .from('fee_invoices')
        .select('id')
        .eq('id', params.invoiceId)
        .maybeSingle();

      if (parentInvoiceError || !parentInvoice) {
        return { error: 'Invoice not found for this parent account.' };
      }
    }

    const supabaseAdmin = createAdminClient();
    const { data: invoice, error: invoiceErr } = await supabaseAdmin
      .from('fee_invoices')
      .select('id, invoice_number, amount, amount_paid, status, billing_month')
      .eq('id', params.invoiceId)
      .maybeSingle();

    if (invoiceErr || !invoice) {
      return { error: 'Invoice not found.' };
    }

    if (invoice.status !== 'pending') {
      return { error: `This invoice is already marked as ${invoice.status}.` };
    }

    const outstandingLkr = Math.max(
      Number(invoice.amount) - Number(invoice.amount_paid ?? 0),
      0
    );
    if (outstandingLkr <= 0) {
      return { error: 'No outstanding balance remains on this invoice.' };
    }

    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
    const unitAmount = Math.round(outstandingLkr * 100);

    const returnPath = params.returnToParentPortal
      ? '/parent/fees'
      : '/payments';
    const session = await stripe.checkout.sessions.create({
      line_items: [
        {
          price_data: {
            currency: 'lkr',
            product_data: {
              name: `Tuition Fee - ${invoice.billing_month || params.billingMonth}`,
              description: `Student: ${params.studentName} (${params.admissionNumber}) | Invoice: ${invoice.invoice_number}`,
            },
            unit_amount: unitAmount,
          },
          quantity: 1,
        },
      ],
      mode: 'payment',
      success_url: `${siteUrl}${returnPath}?status=success&session_id={CHECKOUT_SESSION_ID}&invoice_no=${encodeURIComponent(invoice.invoice_number)}`,
      cancel_url: `${siteUrl}${returnPath}?status=cancelled`,
      metadata: {
        invoiceId: invoice.id,
        invoiceNumber: invoice.invoice_number,
        admissionNumber: params.admissionNumber,
      },
    });

    if (!session.url) {
      return { error: 'Failed to create checkout session URL' };
    }

    return { url: session.url };
  } catch (err: unknown) {
    console.error('Error initiating Stripe session:', err);
    return {
      error: err instanceof Error ? err.message : 'Payment service error',
    };
  }
}

export async function verifyAndMarkInvoicePaid(
  sessionId: string,
  expectedInvoiceNumber?: string
): Promise<{ success: boolean; alreadyPaid?: boolean; error?: string }> {
  try {
    const cleanSessionId = sessionId?.trim();
    if (!cleanSessionId || !cleanSessionId.startsWith('cs_')) {
      return { success: false, error: 'Missing or invalid Stripe checkout session.' };
    }

    const session = await stripe.checkout.sessions.retrieve(cleanSessionId);
    if (session.payment_status !== 'paid' || session.status !== 'complete') {
      return {
        success: false,
        error: 'Payment has not been completed in Stripe.',
      };
    }

    const invoiceId = session.metadata?.invoiceId;
    const invoiceNumber = session.metadata?.invoiceNumber;

    if (!invoiceId || !isValidUuid(invoiceId) || !invoiceNumber) {
      return {
        success: false,
        error: 'Checkout session is missing valid invoice metadata.',
      };
    }

    if (expectedInvoiceNumber && expectedInvoiceNumber.trim() !== invoiceNumber) {
      return {
        success: false,
        error: 'Invoice number does not match the Stripe checkout session.',
      };
    }

    const supabaseAdmin = createAdminClient();
    const { data: inv, error: fetchErr } = await supabaseAdmin
      .from('fee_invoices')
      .select('id, invoice_number, amount, amount_paid, status, student_id')
      .eq('id', invoiceId)
      .eq('invoice_number', invoiceNumber)
      .maybeSingle();

    if (fetchErr || !inv) {
      console.error('Invoice not found for marking paid:', fetchErr);
      return { success: false, error: 'Invoice record not found.' };
    }

    const expectedCents = Math.round(
      Math.max(Number(inv.amount) - Number(inv.amount_paid ?? 0), 0) * 100
    );
    if (
      session.currency?.toLowerCase() !== 'lkr' ||
      typeof session.amount_total !== 'number' ||
      session.amount_total < expectedCents
    ) {
      return {
        success: false,
        error: 'Stripe payment amount does not match the invoice balance.',
      };
    }

    const paymentIntentId =
      typeof session.payment_intent === 'string'
        ? session.payment_intent
        : session.payment_intent?.id ?? null;
    const referenceNo = paymentIntentId ?? cleanSessionId;
    const paidAmount = session.amount_total / 100;
    const paidAt = new Date().toISOString();

    let alreadyPaid = inv.status === 'paid';

    if (!alreadyPaid) {
      const { data: updatedRows, error: updateErr } = await supabaseAdmin
        .from('fee_invoices')
        .update({
          status: 'paid',
          amount_paid: inv.amount,
          payment_method: 'card',
          reference_no: referenceNo,
          paid_at: paidAt,
          updated_at: paidAt,
        })
        .eq('id', inv.id)
        .eq('status', 'pending')
        .select('id');

      if (updateErr) {
        console.error('Error updating invoice status:', updateErr.message);
        return { success: false, error: 'Failed to update invoice status.' };
      }

      if (!updatedRows || updatedRows.length === 0) {
        alreadyPaid = true;
      }
    }

    const ledger = await recordStripeLedgerPayment(supabaseAdmin, {
      invoiceId: inv.id,
      studentId: inv.student_id ?? null,
      amount: paidAmount,
      sessionId: cleanSessionId,
      paymentIntentId,
      referenceNo,
      paidAt,
    });

    if (ledger.error) {
      console.error('Error recording Stripe payment in ledger:', ledger.error);
      if (!alreadyPaid) {
        return {
          success: false,
          error: 'Payment was applied but could not be recorded in the payment ledger.',
        };
      }
      return { success: true, alreadyPaid: true };
    }

    if (!alreadyPaid) {
      revalidatePath('/admin/fees');
      revalidatePath('/admin/dashboard');
      revalidatePath('/payments');
      revalidatePath('/parent/fees');
    }

    return alreadyPaid ? { success: true, alreadyPaid: true } : { success: true };
  } catch (e: unknown) {
    console.error('Failed to verify invoice:', e);
    return {
      success: false,
      error: e instanceof Error ? e.message : 'Unable to verify Stripe payment.',
    };
  }
}
