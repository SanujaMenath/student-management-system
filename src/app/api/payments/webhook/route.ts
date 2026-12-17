import { NextResponse } from 'next/server';

/**
 * Legacy payment webhook placeholder.
 * Active Stripe webhook handling lives at /api/webhooks/stripe.
 */
export async function POST() {
  return NextResponse.json(
    { error: 'Endpoint deprecated. Configure Stripe webhooks to target /api/webhooks/stripe.' },
    { status: 410 }
  );
}
