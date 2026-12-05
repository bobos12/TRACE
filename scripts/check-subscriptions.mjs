// End-to-end check of /api/stripe/webhook without touching Stripe or the CRM.
// Starts a mock Stripe API and a mock CRM, runs `next dev` pointed at them,
// sends signed Stripe events and checks what reaches the CRM.
//
//   node scripts/check-subscriptions.mjs
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { createHmac } from 'node:crypto';

const MOCK_PORT = 4799;
const APP_PORT = 3311;
const WHSEC = 'whsec_check';
const CRM_SECRET = 'c'.repeat(40);

const product = { id: 'prod_1', name: 'TRACE Bail' };
const price = { unit_amount: 4900, currency: 'usd', recurring: { interval: 'month' }, product };
const customer = { id: 'cus_1', email: 'pat.owner@example.com', name: 'Pat Owner', phone: '+17015552368' };
const subscription = {
  id: 'sub_1', created: 1764946000, livemode: true, customer, status: 'active', currency: 'usd', start_date: 1764946000,
  current_period_end: 1767624400, cancel_at_period_end: false, canceled_at: null,
  items: { data: [{ price, quantity: 1 }] },
};
const stripe = {
  '/v1/subscriptions/sub_1': subscription,
  '/v1/invoices/in_paid': { id: 'in_paid', created: 1764946100, livemode: true, subscription: 'sub_1', amount_paid: 100, amount_due: 100, status_transitions: { paid_at: 1764946100 }, payment_intent: { last_payment_error: null } },
  '/v1/invoices/in_failed': { id: 'in_failed', subscription: 'sub_1', amount_paid: 0, amount_due: 4900, status_transitions: { paid_at: null }, payment_intent: { last_payment_error: { code: 'card_declined', decline_code: 'insufficient_funds' } } },
  '/v1/checkout/sessions/cs_once': { id: 'cs_once', livemode: true, mode: 'payment', payment_status: 'paid', amount_total: 50000, currency: 'usd', created: 1764946000, customer: null, customer_details: { email: 'buyer@example.com', name: 'Buyer', phone: null }, collected_information: { business_name: 'Buyer Bail' }, line_items: { data: [{ description: 'Setup', price: { ...price, recurring: null, product: { name: 'Website setup' } } }] } },
  '/v1/checkout/sessions/cs_sub': { id: 'cs_sub', created: 1764946000, livemode: true, mode: 'subscription', payment_status: 'paid', customer_details: { phone: null }, collected_information: { business_name: 'Owner Bail Bonds' } },
};

let crmReceived = [];
let crmStatus = 200;
const mock = createServer((req, res) => {
  let body = '';
  req.on('data', (c) => (body += c));
  req.on('end', () => {
    const path = req.url.split('?')[0];
    if (path === '/crm') {
      if (req.headers.authorization !== `Bearer ${CRM_SECRET}`) return res.writeHead(401).end();
      crmReceived.push(JSON.parse(body));
      return res.writeHead(crmStatus, { 'content-type': 'application/json' }).end('{"ok":true}');
    }
    if (req.headers['stripe-version'] !== '2024-06-20') return res.writeHead(400).end('version');
    const query = new URLSearchParams(req.url.split('?')[1] ?? '');
    const lists = {
      '/v1/subscriptions': [subscription],
      '/v1/invoices': query.get('subscription') === 'sub_1' ? [stripe['/v1/invoices/in_paid']] : [],
      '/v1/checkout/sessions': query.get('subscription') === 'sub_1'
        ? [stripe['/v1/checkout/sessions/cs_sub']]
        : [stripe['/v1/checkout/sessions/cs_once'], stripe['/v1/checkout/sessions/cs_sub']],
    };
    const obj = lists[path] ? { data: lists[path], has_more: false } : stripe[path];
    res.writeHead(obj ? 200 : 404, { 'content-type': 'application/json' }).end(JSON.stringify(obj ?? {}));
  });
});
await new Promise((r) => mock.listen(MOCK_PORT, r));

const app = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'dev', '-p', String(APP_PORT)], {
  env: {
    ...process.env,
    STRIPE_WEBHOOK_SECRET: WHSEC,
    STRIPE_SECRET_KEY: 'rk_test_check',
    STRIPE_API_BASE: `http://localhost:${MOCK_PORT}`,
    SUBSCRIPTION_WEBHOOK_URL: `http://localhost:${MOCK_PORT}/crm`,
    SUBSCRIPTION_WEBHOOK_SECRET: CRM_SECRET,
  },
  stdio: ['ignore', 'pipe', 'pipe'],
});
app.stderr.on('data', (d) => process.env.VERBOSE && process.stderr.write(d));
await new Promise((resolve, reject) => {
  const t = setTimeout(() => reject(new Error('next dev did not start')), 90_000);
  app.stdout.on('data', (d) => {
    if (process.env.VERBOSE) process.stdout.write(d);
    if (/Ready|ready/.test(String(d))) { clearTimeout(t); resolve(); }
  });
});

function sign(body, secret = WHSEC, t = Math.floor(Date.now() / 1000)) {
  return `t=${t},v1=${createHmac('sha256', secret).update(`${t}.${body}`).digest('hex')}`;
}
async function send(type, objectId, { signature, livemode = true, t } = {}) {
  const body = JSON.stringify({ id: `evt_${type}_${objectId}`, type, created: 1764946000, livemode, data: { object: { id: objectId, object: 'x' } } });
  const res = await fetch(`http://localhost:${APP_PORT}/api/stripe/webhook`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'stripe-signature': signature ?? sign(body, WHSEC, t) },
    body,
  });
  return { status: res.status, json: await res.json().catch(() => null) };
}

let failed = 0;
function check(name, cond, detail) {
  console.log(`${cond ? 'ok  ' : 'FAIL'} ${name}`);
  if (!cond) { failed++; console.log('     ', JSON.stringify(detail)); }
}
async function run(name, fn) {
  crmReceived = [];
  crmStatus = 200;
  try { await fn(); } catch (e) { check(name, false, String(e)); }
}

try {
  await run('bad signature → 400', async () => {
    const r = await send('customer.subscription.created', 'sub_1', { signature: sign('other') });
    check('bad signature → 400', r.status === 400 && crmReceived.length === 0, r);
  });
  await run('stale signature → 400', async () => {
    const r = await send('customer.subscription.created', 'sub_1', { t: Math.floor(Date.now() / 1000) - 600 });
    check('stale signature → 400', r.status === 400 && crmReceived.length === 0, r);
  });
  await run('subscription.created', async () => {
    const r = await send('customer.subscription.created', 'sub_1');
    const e = crmReceived[0];
    check('subscription.created forwarded', r.status === 200 && crmReceived.length === 1 && e.type === 'subscription.created'
      && e.customer.email === customer.email && e.subscription.id === 'sub_1' && e.subscription.plan === 'TRACE Bail'
      && e.subscription.amount_cents === 4900 && e.subscription.interval === 'month' && e.subscription.status === 'active'
      && e.occurred_at === '2025-12-05T14:46:40.000Z' && !('test' in e) && !('backfill' in e)
      && e.customer.company_name === 'Owner Bail Bonds', { r, e });
  });
  await run('test mode', async () => {
    await send('customer.subscription.updated', 'sub_1', { livemode: false });
    check('test-mode event carries test: true', crmReceived[0]?.test === true && crmReceived[0]?.type === 'subscription.updated', crmReceived);
  });
  await run('canceled', async () => {
    await send('customer.subscription.deleted', 'sub_1');
    check('deleted → subscription.canceled', crmReceived[0]?.type === 'subscription.canceled', crmReceived);
  });
  await run('paid', async () => {
    await send('invoice.paid', 'in_paid');
    const e = crmReceived[0];
    check('invoice.paid → payment.succeeded', e?.type === 'payment.succeeded' && e.payment.amount_cents === 100 && e.payment.paid_at && e.subscription.id === 'sub_1', e);
  });
  await run('failed', async () => {
    await send('invoice.payment_failed', 'in_failed');
    const e = crmReceived[0];
    check('invoice.payment_failed → payment.failed', e?.type === 'payment.failed' && e.payment.amount_cents === 4900 && e.payment.failure_reason === 'insufficient_funds', e);
  });
  await run('one-time', async () => {
    await send('checkout.session.completed', 'cs_once');
    const [a, b] = crmReceived;
    check('one-time checkout → created + succeeded', crmReceived.length === 2 && a.type === 'subscription.created' && a.subscription.interval === 'one_time'
      && a.subscription.id === 'cs_once' && a.subscription.plan === 'Website setup' && a.customer.company_name === 'Buyer Bail'
      && b.type === 'payment.succeeded' && b.payment.amount_cents === 50000 && a.event_id !== b.event_id, crmReceived);
  });
  await run('subscription checkout skipped', async () => {
    const r = await send('checkout.session.completed', 'cs_sub');
    check('subscription checkout not sent twice', r.status === 200 && crmReceived.length === 0, r);
  });
  await run('unhandled', async () => {
    const r = await send('invoice.payment_succeeded', 'in_paid');
    check('invoice.payment_succeeded skipped (invoice.paid covers it)', r.status === 200 && crmReceived.length === 0, r);
  });
  await run('crm 500', async () => {
    crmStatus = 500;
    const r = await send('customer.subscription.updated', 'sub_1');
    check('CRM 500 → 500 so Stripe retries', r.status === 500, r);
  });
  await run('crm 422', async () => {
    crmStatus = 422;
    const r = await send('customer.subscription.updated', 'sub_1');
    check('CRM 422 → 200, no retry', r.status === 200, r);
  });
  await run('stripe 404', async () => {
    const r = await send('customer.subscription.updated', 'sub_missing');
    check('missing Stripe object → 200, no retry', r.status === 200 && crmReceived.length === 0, r);
  });
  await run('backfill', async () => {
    const out = await new Promise((resolve) => {
      const p = spawn(process.execPath, ['scripts/backfill-subscriptions.mjs', '--send', `--url=http://localhost:${APP_PORT}/api/stripe/webhook`], {
        env: { ...process.env, STRIPE_API_BASE: `http://localhost:${MOCK_PORT}`, STRIPE_SECRET_KEY: 'rk_test_check', STRIPE_WEBHOOK_SECRET: WHSEC },
      });
      let o = '';
      p.stdout.on('data', (d) => (o += d));
      p.stderr.on('data', (d) => (o += d));
      p.on('close', (code) => resolve({ code, o }));
    });
    const types = crmReceived.map((e) => `${e.type}:${e.subscription.id}`);
    check('backfill sends history through the route', out.code === 0 && JSON.stringify(types) === JSON.stringify([
      'subscription.created:sub_1', 'payment.succeeded:sub_1', 'subscription.created:cs_once', 'payment.succeeded:cs_once',
    ]) && crmReceived.every((e) => e.event_id.startsWith('evt_backfill_') && e.backfill === true), { types, out });
  });
} finally {
  app.kill();
  mock.close();
}
console.log(failed ? `\n${failed} failed` : '\nall passed');
process.exit(failed ? 1 : 0);
