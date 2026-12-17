import { headers } from 'next/headers';
import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import type Stripe from 'stripe';
import { stripe } from '@/lib/payments/stripe';
import { createClient } from '@supabase/supabase-js';
import { isValidUuid } from '@/lib/supabase/filter-utils';

// Use direct service client for background webhook tasks
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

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
    const totalPaid = (session.amount_total || 0) / 100;

    if (
      invoiceId &&
      isValidUuid(invoiceId) &&
      session.payment_status === 'paid'
    ) {
      const { error } = await supabaseAdmin
        .from('fee_invoices')
        .update({
          status: 'paid',
          amount_paid: totalPaid,
          payment_method: 'card',
          reference_no: paymentIntentId,
          paid_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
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

      revalidatePath('/admin/fees');
      revalidatePath('/admin/dashboard');
      revalidatePath('/payments');
    }
  }

  return NextResponse.json({ received: true }, { status: 200 });
}