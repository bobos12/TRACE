// Sends existing Stripe subscribers to the CRM: every subscription (any status),
// its paid invoices, its cancellation, and every paid one-time checkout.
//
//   node scripts/backfill-subscriptions.mjs          dry run: lists what would be sent
//   node scripts/backfill-subscriptions.mjs --send   sends it
//   --url=<webhook>   default https://trace-studio.tech/api/stripe/webhook
//
// Each item goes through the site's own /api/stripe/webhook as a signed Stripe
// event, so it is mapped exactly like a live one, plus `backfill: true` so the
// CRM records it without sending notifications. Needs STRIPE_SECRET_KEY and
// STRIPE_WEBHOOK_SECRET (read from .env.local if present), and the deployed
// site needs the four variables in docs/subscriptions-webhook.md. Event ids are
// stable, so running it again sends nothing twice. Test-mode keys send test
// events, which the CRM checks and does not store.
import { createHmac } from 'node:crypto';
import { existsSync } from 'node:fs';

if (existsSync('.env.local')) process.loadEnvFile('.env.local');

const args = process.argv.slice(2);
const SEND = args.includes('--send');
const URL_ARG = args.find((a) => a.startsWith('--url='))?.slice(6);
const WEBHOOK = URL_ARG || 'https://trace-studio.tech/api/stripe/webhook';
const STRIPE_API = process.env.STRIPE_API_BASE || 'https://api.stripe.com';
const { STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET } = process.env;

if (!STRIPE_SECRET_KEY || !STRIPE_WEBHOOK_SECRET) {
  console.error('Set STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET (env or .env.local).');
  process.exit(1);
}

async function get(path) {
  const res = await fetch(`${STRIPE_API}/v1/${path}`, {
    headers: { Authorization: `Bearer ${STRIPE_SECRET_KEY}`, 'Stripe-Version': '2024-06-20' },
  });
  if (!res.ok) throw new Error(`Stripe ${res.status} on ${path}: ${(await res.text()).slice(0, 300)}`);
  return res.json();
}

async function list(path, params = {}) {
  const all = [];
  let after;
  do {
    const q = new URLSearchParams({ ...params, limit: '100' });
    if (after) q.set('starting_after', after);
    const page = await get(`${path}?${q}`);
    all.push(...page.data);
    after = page.has_more ? page.data.at(-1)?.id : undefined;
  } while (after);
  return all.sort((a, b) => a.created - b.created);
}

// One event list, oldest subscription first, each subscription's history in order.
const events = [];
const add = (type, object, at) =>
  events.push({ id: `evt_backfill_${type.replace(/\./g, '_')}_${object.id}`, type, created: at, livemode: object.livemode, objectId: object.id });

for (const sub of await list('subscriptions', { status: 'all' })) {
  add('customer.subscription.created', sub, sub.start_date ?? sub.created);
  for (const invoice of await list('invoices', { subscription: sub.id, status: 'paid' })) {
    add('invoice.paid', invoice, invoice.status_transitions?.paid_at ?? invoice.created);
  }
  if (sub.status === 'canceled') add('customer.subscription.deleted', sub, sub.ended_at ?? sub.canceled_at ?? sub.created);
}
for (const session of await list('checkout/sessions', { status: 'complete' })) {
  if (session.mode === 'payment' && session.payment_status === 'paid') add('checkout.session.completed', session, session.created);
}

console.log(`${events.length} events${SEND ? ` → ${WEBHOOK}` : ' (dry run; add --send to send)'}`);

let failed = 0;
for (const e of events) {
  const line = `${new Date(e.created * 1000).toISOString().slice(0, 10)}  ${e.type.padEnd(30)} ${e.objectId}${e.livemode ? '' : '  (test)'}`;
  if (!SEND) {
    console.log(line);
    continue;
  }
  const body = JSON.stringify({
    id: e.id,
    object: 'event',
    type: e.type,
    created: e.created,
    livemode: e.livemode,
    data: { object: { id: e.objectId, object: 'backfill' } },
  });
  const t = Math.floor(Date.now() / 1000);
  const sig = createHmac('sha256', STRIPE_WEBHOOK_SECRET).update(`${t}.${body}`).digest('hex');
  try {
    const res = await fetch(WEBHOOK, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Stripe-Signature': `t=${t},v1=${sig}` },
      body,
    });
    const text = await res.text();
    let json = {};
    try {
      json = JSON.parse(text);
    } catch {}
    // The route answers 200 for skips, CRM rejections and a site without the CRM variables too.
    const sent = res.ok && Array.isArray(json.forwarded) && json.forwarded.every((f) => f === 'ok');
    const skipped = res.ok && json.skipped;
    if (!sent && !skipped) failed++;
    const label = sent ? 'sent   ' : skipped ? 'skipped' : `FAILED ${res.status}`;
    console.log(`${label}  ${line}${sent ? '' : `  ${text.slice(0, 200)}`}`);
  } catch (error) {
    failed++;
    console.log(`FAILED  ${line}  ${error.message}`);
  }
}

if (SEND) console.log(failed ? `\n${failed} failed; run again to retry (nothing is sent twice).` : '\nDone.');
process.exit(failed ? 1 : 0);
