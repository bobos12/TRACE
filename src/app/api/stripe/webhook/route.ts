import { linkCheckout } from '@/lib/consent';
import {
  checkoutReference,
  crmEventsFor,
  sendToCrm,
  StripeApiError,
  verifyStripeSignature,
  type StripeEvent,
} from '@/lib/subscriptions';

/**
 * Stripe's webhook endpoint. Each subscription, invoice and one-time checkout
 * event is turned into the CRM's subscription event and sent to it
 * (docs/subscriptions-webhook.md):
 *
 *   STRIPE_WEBHOOK_SECRET        the endpoint's signing secret (whsec_…)
 *   STRIPE_SECRET_KEY            a restricted key that can read customers,
 *                                subscriptions, invoices, payment intents,
 *                                checkout sessions and products
 *   SUBSCRIPTION_WEBHOOK_URL     the CRM's /api/subscriptions/webhook
 *   SUBSCRIPTION_WEBHOOK_SECRET  sent as `Authorization: Bearer …`
 *
 * A 500 makes Stripe retry with backoff (for up to three days), so it is
 * returned only when a retry can help: the CRM or Stripe is down. A payload
 * or secret the CRM rejects is logged and acknowledged.
 */

export async function POST(request: Request) {
  const signingSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!signingSecret || !process.env.STRIPE_SECRET_KEY) {
    console.error('[stripe-webhook] STRIPE_WEBHOOK_SECRET or STRIPE_SECRET_KEY is not set');
    return Response.json({ error: 'not_configured' }, { status: 503 });
  }

  const body = await request.text();
  if (!verifyStripeSignature(body, request.headers.get('stripe-signature'), signingSecret)) {
    return Response.json({ error: 'invalid_signature' }, { status: 400 });
  }

  let event: StripeEvent;
  try {
    event = JSON.parse(body) as StripeEvent;
    if (!event?.id || !event.type || !event.data?.object?.id) throw new Error('shape');
  } catch {
    return Response.json({ error: 'invalid' }, { status: 400 });
  }

  // Tie the checkout to the terms its buyer accepted (src/lib/consent.ts). Never blocks the CRM step.
  if (event.type === 'checkout.session.completed') {
    try {
      const session = await checkoutReference(event.data.object.id);
      if (session.ref && !(await linkCheckout(session.ref, session))) {
        console.warn('[stripe-webhook] no open acceptance for', session.ref, session.id);
      } else if (!session.ref) {
        console.warn('[stripe-webhook] checkout without an acceptance id', session.id);
      }
    } catch (error) {
      console.error('[stripe-webhook] linking the acceptance failed', event.id, error);
    }
  }

  if (!process.env.SUBSCRIPTION_WEBHOOK_URL || !process.env.SUBSCRIPTION_WEBHOOK_SECRET) {
    console.warn('[stripe-webhook] SUBSCRIPTION_WEBHOOK_URL or _SECRET not set; dropped', event.id, event.type);
    return Response.json({ ok: true, forwarded: false });
  }

  let result: Awaited<ReturnType<typeof crmEventsFor>>;
  try {
    result = await crmEventsFor(event);
  } catch (error) {
    console.error('[stripe-webhook] reading from Stripe failed', event.id, event.type, error);
    // A missing object or a key without permission won't fix itself.
    const permanent = error instanceof StripeApiError && [401, 403, 404].includes(error.status);
    return Response.json({ error: 'stripe_read_failed' }, { status: permanent ? 200 : 500 });
  }

  if ('skip' in result) return Response.json({ ok: true, skipped: result.skip });

  const outcomes = [];
  for (const crmEvent of result.events) {
    const outcome = await sendToCrm(crmEvent);
    if (outcome === 'retry') return Response.json({ error: 'crm_unavailable' }, { status: 500 });
    outcomes.push(outcome);
  }
  return Response.json({ ok: true, forwarded: outcomes });
}
