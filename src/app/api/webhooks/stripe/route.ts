import { headers } from 'next/headers';
import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import type Stripe from 'stripe';
import { stripe } from '@/lib/payments/stripe';
import { createAdminClient } from '@/lib/supabase/admin';
import { isValidUuid } from '@/lib/supabase/filter-utils';
import { recordStripeLedgerPayment } from '@/lib/payments/stripe-ledger';

// Use direct service client for background webhook tasks
const supabaseAdmin = createAdminClient();

export async function POST(req: Request) {
  const body = await req.text();
  const signature = (await headers()).get('stripe-signature');

  if (!signature || !process.env.STRIPE_WEBHOOK_SECRET) {
    return NextResponse.json(
      { error: 'Missing stripe webhook secret or signature' },
      { status: 400 }
    );
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Invalid webhook signature';
    console.error(`Webhook signature verification failed: ${message}`);
    return NextResponse.json({ error: message }, { status: 400 });
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session;
    const invoiceId = session.metadata?.invoiceId;
    const paymentIntentId =
      typeof session.payment_intent === 'string'
        ? session.payment_intent
        : session.payment_intent?.id ?? null;

    if (
      invoiceId &&
      isValidUuid(invoiceId) &&
      session.payment_status === 'paid'
    ) {
      const { data: invoice, error: fetchError } = await supabaseAdmin
        .from('fee_invoices')
        .select('id, amount, amount_paid, status, student_id')
        .eq('id', invoiceId)
        .maybeSingle();

      if (fetchError) {
        console.error('Failed to load invoice in webhook:', fetchError.message);
        return NextResponse.json(
          { error: 'Database lookup failed' },
          { status: 500 }
        );
      }

      if (!invoice) {
        console.error('Invoice not found in webhook:', invoiceId);
        return NextResponse.json({ received: true }, { status: 200 });
      }

      const expectedCents = Math.round(
        Math.max(Number(invoice.amount) - Number(invoice.amount_paid ?? 0), 0) * 100
      );
      if (
        session.currency?.toLowerCase() !== 'lkr' ||
        typeof session.amount_total !== 'number' ||
        session.amount_total < expectedCents
      ) {
        console.error(
          'Stripe webhook payment does not match invoice balance:',
          invoiceId
        );
        return NextResponse.json({ received: true }, { status: 200 });
      }

      const totalPaid = session.amount_total / 100;
      const paidAt = new Date().toISOString();
      const referenceNo = paymentIntentId ?? session.id;
      let invoiceUpdated = false;

      if (invoice.status !== 'paid') {
        const newAmountPaid = Math.min(
          Number(invoice.amount),
          Number(invoice.amount_paid ?? 0) + totalPaid
        );
        const newStatus =
          newAmountPaid >= Number(invoice.amount) ? 'paid' : 'pending';

        const { error } = await supabaseAdmin
          .from('fee_invoices')
          .update({
            status: newStatus,
            amount_paid: newAmountPaid,
            payment_method: 'card',
            reference_no: referenceNo,
            paid_at: paidAt,
            updated_at: paidAt,
          })
          .eq('id', invoiceId)
          .eq('status', 'pending');

        if (error) {
          console.error('Failed to update invoice in database:', error.message);
          return NextResponse.json(
            { error: 'Database update failed' },
            { status: 500 }
          );
        }
        invoiceUpdated = true;
      }

      const ledger = await recordStripeLedgerPayment(supabaseAdmin, {
        invoiceId: invoice.id,
        studentId: invoice.student_id ?? null,
        amount: totalPaid,
        sessionId: session.id,
        paymentIntentId,
        referenceNo,
        paidAt,
      });

      if (ledger.error) {
        console.error('Failed to record Stripe payment in ledger:', ledger.error);
        return NextResponse.json(
          { error: 'Payment ledger update failed' },
          { status: 500 }
        );
      }

      if (invoiceUpdated) {
        revalidatePath('/admin/fees');
        revalidatePath('/admin/dashboard');
        revalidatePath('/payments');
      }
    }
  }

  return NextResponse.json({ received: true }, { status: 200 });
}