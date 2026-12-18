import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * Stripe → CRM subscription events. The contract is in docs/subscriptions-webhook.md.
 *
 * Only the event's id, type, time and object id are taken from the webhook
 * body. The object itself is read again from the Stripe API, pinned to one
 * version, so the fields we map never depend on the dashboard endpoint's
 * API version.
 */

const STRIPE_VERSION = '2024-06-20';
const SIGNATURE_TOLERANCE_S = 300;
// Lets scripts/check-subscriptions.mjs point at a local mock; ignored in production.
const STRIPE_API =
  (process.env.NODE_ENV !== 'production' && process.env.STRIPE_API_BASE) || 'https://api.stripe.com';

/* ─── Signature ─────────────────────────────────────────────────────────── */

export function verifyStripeSignature(body: string, header: string | null, secret: string, now = Date.now()) {
  if (!header) return false;
  let t: string | undefined;
  const v1: string[] = [];
  for (const part of header.split(',')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    const key = part.slice(0, i).trim();
    const value = part.slice(i + 1).trim();
    if (key === 't') t = value;
    else if (key === 'v1') v1.push(value);
  }
  if (!t || !/^\d+$/.test(t) || v1.length === 0) return false;
  if (Math.abs(now / 1000 - Number(t)) > SIGNATURE_TOLERANCE_S) return false;
  const expected = createHmac('sha256', secret).update(`${t}.${body}`, 'utf8').digest();
  return v1.some((sig) => /^[0-9a-f]{64}$/i.test(sig) && timingSafeEqual(Buffer.from(sig, 'hex'), expected));
}

/* ─── Stripe API ────────────────────────────────────────────────────────── */

export class StripeApiError extends Error {
  constructor(readonly status: number, path: string) {
    super(`stripe ${status} ${path}`);
  }
}

async function stripeGet<T>(path: string, expand: string[] = []): Promise<T> {
  const query = expand.map((e) => `expand[]=${encodeURIComponent(e)}`).join('&');
  const res = await fetch(`${STRIPE_API}/v1/${path}${query ? `${path.includes('?') ? '&' : '?'}${query}` : ''}`, {
    headers: { Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`, 'Stripe-Version': STRIPE_VERSION },
    signal: AbortSignal.timeout(8000),
    cache: 'no-store',
  });
  if (!res.ok) throw new StripeApiError(res.status, path);
  return (await res.json()) as T;
}

type Interval = 'day' | 'week' | 'month' | 'year';

type StripePrice = {
  unit_amount: number | null;
  currency: string;
  nickname?: string | null;
  recurring: { interval: Interval } | null;
  product: string | { name?: string; deleted?: boolean };
};

type StripeCustomer = {
  id: string;
  deleted?: boolean;
  email?: string | null;
  name?: string | null;
  individual_name?: string | null;
  business_name?: string | null;
  phone?: string | null;
};

type StripeSubscription = {
  id: string;
  customer: string | StripeCustomer;
  status: string;
  currency: string;
  start_date: number;
  current_period_end: number | null;
  cancel_at_period_end: boolean;
  canceled_at: number | null;
  items: { data: { price: StripePrice; quantity?: number }[] };
};

type StripeInvoice = {
  id: string;
  subscription: string | null;
  amount_paid: number;
  amount_due: number;
  status_transitions: { paid_at: number | null };
  last_finalization_error?: { code?: string } | null;
  payment_intent: string | { last_payment_error?: { code?: string; decline_code?: string } | null } | null;
};

type StripeSession = {
  id: string;
  mode: 'payment' | 'subscription' | 'setup';
  payment_status: string;
  amount_total: number | null;
  currency: string | null;
  created: number;
  customer: string | null;
  customer_details: { email?: string | null; name?: string | null; phone?: string | null; business_name?: string | null } | null;
  collected_information?: { business_name?: string | null; individual_name?: string | null } | null;
  custom_fields?: { key: string; text?: { value?: string | null } | null }[];
  line_items?: { data: { description?: string | null; price?: StripePrice | null }[] };
};

export type StripeEvent = {
  id: string;
  type: string;
  created: number;
  livemode: boolean;
  data: { object: { id: string; object: string } };
};

/** A completed checkout's acceptance id (client_reference_id), customer and email — for the acceptance log. */
export async function checkoutReference(
  sessionId: string,
): Promise<{ ref: string | null; id: string; customer: string | null; email: string | null }> {
  const s = await stripeGet<{
    id: string;
    client_reference_id: string | null;
    customer: string | null;
    customer_details: { email?: string | null } | null;
  }>(`checkout/sessions/${encodeURIComponent(sessionId)}`);
  return { ref: s.client_reference_id, id: s.id, customer: s.customer, email: s.customer_details?.email ?? null };
}

/* ─── CRM payload ───────────────────────────────────────────────────────── */

type CrmType = 'subscription.created' | 'subscription.updated' | 'subscription.canceled' | 'payment.succeeded' | 'payment.failed';

type CrmCustomer = { id?: string; email: string; name?: string; phone?: string; company_name?: string };

type CrmSubscription = {
  id: string;
  plan?: string;
  amount_cents?: number;
  currency?: string;
  interval?: Interval | 'one_time';
  status?: string;
  started_at?: string;
  current_period_end?: string;
  cancel_at_period_end?: boolean;
  canceled_at?: string;
};

export type CrmEvent = {
  event_id: string;
  type: CrmType;
  occurred_at: string;
  provider: 'stripe';
  test?: true;
  /** Sent by scripts/backfill-subscriptions.mjs: the CRM records it but sends no notifications. */
  backfill?: true;
  customer: CrmCustomer;
  subscription: CrmSubscription;
  payment?: { amount_cents: number; paid_at?: string; failure_reason?: string };
};

const iso = (seconds?: number | null) => (seconds ? new Date(seconds * 1000).toISOString() : undefined);
const text = (v?: string | null) => v?.trim() || undefined;

const productName = (price?: StripePrice | null) =>
  price && typeof price.product === 'object' && !price.product.deleted ? text(price.product.name) : text(price?.nickname);

function customerFrom(c: StripeCustomer | string): CrmCustomer | null {
  if (typeof c === 'string' || c.deleted || !text(c.email)) return null;
  return {
    id: c.id,
    email: text(c.email)!,
    name: text(c.individual_name) ?? text(c.name),
    phone: text(c.phone),
    company_name: text(c.business_name),
  };
}

/** Stripe's business-name collection, or a "Company"/"Business" custom field on the payment link. */
const companyFrom = (s: StripeSession) =>
  text(s.collected_information?.business_name) ??
  text(s.customer_details?.business_name) ??
  text(s.custom_fields?.find((f) => /company|business/i.test(f.key))?.text?.value);

/** A new subscriber's company and phone from the checkout that created the subscription, when the customer lacks them. */
async function fillFromCheckout(customer: CrmCustomer, subscriptionId: string) {
  if (customer.company_name && customer.phone) return;
  try {
    const list = await stripeGet<{ data: StripeSession[] }>(
      `checkout/sessions?subscription=${encodeURIComponent(subscriptionId)}&limit=1`,
    );
    const session = list.data[0];
    if (!session) return;
    customer.company_name ??= companyFrom(session);
    customer.phone ??= text(session.customer_details?.phone);
  } catch (error) {
    console.warn('[stripe-webhook] checkout lookup failed', subscriptionId, error);
  }
}

function subscriptionFrom(sub: StripeSubscription): CrmSubscription {
  const items = sub.items.data;
  const names = [...new Set(items.map((i) => productName(i.price)).filter(Boolean))];
  return {
    id: sub.id,
    plan: names.length ? names.join(' + ') : undefined,
    amount_cents: items.reduce((sum, i) => sum + (i.price.unit_amount ?? 0) * (i.quantity ?? 1), 0),
    currency: sub.currency,
    interval: items[0]?.price.recurring?.interval,
    status: sub.status,
    started_at: iso(sub.start_date),
    current_period_end: iso(sub.current_period_end),
    cancel_at_period_end: sub.cancel_at_period_end,
    canceled_at: iso(sub.canceled_at),
  };
}

const getSubscription = (id: string) =>
  stripeGet<StripeSubscription>(`subscriptions/${encodeURIComponent(id)}`, ['customer', 'items.data.price.product']);

const SUBSCRIPTION_TYPES: Record<string, CrmType> = {
  'customer.subscription.created': 'subscription.created',
  'customer.subscription.updated': 'subscription.updated',
  'customer.subscription.deleted': 'subscription.canceled',
};
const INVOICE_TYPES: Record<string, CrmType> = {
  'invoice.paid': 'payment.succeeded',
  'invoice.payment_failed': 'payment.failed',
};

/**
 * The CRM events for one Stripe event, or a reason it has none. A new
 * subscription comes from customer.subscription.created only (not also from
 * checkout.session.completed), and a payment from invoice.paid only (not also
 * invoice.payment_succeeded), so nothing reaches the CRM twice.
 */
export async function crmEventsFor(event: StripeEvent): Promise<{ events: CrmEvent[] } | { skip: string }> {
  const base = {
    occurred_at: new Date(event.created * 1000).toISOString(),
    provider: 'stripe' as const,
    ...(event.livemode ? {} : { test: true as const }),
    // The backfill script's ids; Stripe's own never start this way, and the event is signed.
    ...(event.id.startsWith('evt_backfill_') ? { backfill: true as const } : {}),
  };
  const objectId = event.data.object.id;

  const subType = SUBSCRIPTION_TYPES[event.type];
  if (subType) {
    const sub = await getSubscription(objectId);
    const customer = customerFrom(sub.customer);
    if (!customer) return { skip: 'customer has no email' };
    if (subType === 'subscription.created') await fillFromCheckout(customer, sub.id);
    return { events: [{ ...base, event_id: event.id, type: subType, customer, subscription: subscriptionFrom(sub) }] };
  }

  const invoiceType = INVOICE_TYPES[event.type];
  if (invoiceType) {
    const invoice = await stripeGet<StripeInvoice>(`invoices/${encodeURIComponent(objectId)}`, ['payment_intent']);
    if (!invoice.subscription) return { skip: 'invoice has no subscription' };
    const sub = await getSubscription(invoice.subscription);
    const customer = customerFrom(sub.customer);
    if (!customer) return { skip: 'customer has no email' };
    const paid = invoiceType === 'payment.succeeded';
    const error = typeof invoice.payment_intent === 'object' ? invoice.payment_intent?.last_payment_error : undefined;
    return {
      events: [
        {
          ...base,
          event_id: event.id,
          type: invoiceType,
          customer,
          subscription: subscriptionFrom(sub),
          payment: {
            amount_cents: paid ? invoice.amount_paid : invoice.amount_due,
            paid_at: paid ? iso(invoice.status_transitions.paid_at) : undefined,
            failure_reason: paid
              ? undefined
              : text(error?.decline_code) ?? text(error?.code) ?? text(invoice.last_finalization_error?.code),
          },
        },
      ],
    };
  }

  if (event.type === 'checkout.session.completed') {
    // Subscriptions are reported by customer.subscription.created; only one-time purchases here.
    const session = await stripeGet<StripeSession>(`checkout/sessions/${encodeURIComponent(objectId)}`, [
      'line_items.data.price.product',
    ]);
    if (session.mode !== 'payment') return { skip: `checkout mode ${session.mode}` };
    if (session.payment_status !== 'paid') return { skip: `checkout ${session.payment_status}` };
    const email = text(session.customer_details?.email);
    if (!email) return { skip: 'customer has no email' };
    const lines = session.line_items?.data ?? [];
    const names = [...new Set(lines.map((l) => productName(l.price) ?? text(l.description)).filter(Boolean))];
    const amount = session.amount_total ?? 0;
    const customer: CrmCustomer = {
      id: session.customer ?? undefined,
      email,
      name: text(session.collected_information?.individual_name) ?? text(session.customer_details?.name),
      phone: text(session.customer_details?.phone),
      company_name: companyFrom(session),
    };
    const subscription: CrmSubscription = {
      id: session.id,
      plan: names.length ? names.join(' + ') : undefined,
      amount_cents: amount,
      currency: session.currency ?? undefined,
      interval: 'one_time',
      status: 'active',
      started_at: iso(session.created),
    };
    return {
      events: [
        { ...base, event_id: `${event.id}:created`, type: 'subscription.created', customer, subscription },
        {
          ...base,
          event_id: `${event.id}:paid`,
          type: 'payment.succeeded',
          customer,
          subscription,
          payment: { amount_cents: amount, paid_at: base.occurred_at },
        },
      ],
    };
  }

  return { skip: `unhandled ${event.type}` };
}

/* ─── Forwarding ────────────────────────────────────────────────────────── */

/** `ok`: stored (or a duplicate). `rejected`: config or payload error, retrying won't help. `retry`: try again later. */
export async function sendToCrm(event: CrmEvent): Promise<'ok' | 'rejected' | 'retry'> {
  const url = process.env.SUBSCRIPTION_WEBHOOK_URL!;
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.SUBSCRIPTION_WEBHOOK_SECRET}`,
      },
      body: JSON.stringify(event),
      signal: AbortSignal.timeout(8000),
      cache: 'no-store',
    });
    if (res.ok) return 'ok';
    const detail = (await res.text().catch(() => '')).slice(0, 500);
    console.error('[stripe-webhook] CRM', res.status, event.event_id, event.type, detail);
    return res.status === 401 || res.status === 422 ? 'rejected' : 'retry';
  } catch (error) {
    console.error('[stripe-webhook] CRM unreachable', event.event_id, error);
    return 'retry';
  }
}
