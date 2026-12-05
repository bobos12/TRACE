# Website subscriptions → CRM webhook

When someone pays on trace-studio.tech, Stripe tells the website, and the website sends one small JSON event to
the CRM. The customer then shows up in the CRM under **Opportunities → Website subscriptions**, with their plan,
price, status and payment history. This is separate from the sales pipeline.

Code: `src/app/api/stripe/webhook/route.ts` and `src/lib/subscriptions.ts`. Test: `node scripts/check-subscriptions.mjs`
(mock Stripe and CRM; needs no other `next dev` running in this folder).

## Setup

| Variable | Value |
|---|---|
| `STRIPE_WEBHOOK_SECRET` | Stripe → Developers → Webhooks → **Add endpoint** `https://trace-studio.tech/api/stripe/webhook`, with the events below. Copy its signing secret (`whsec_…`). |
| `STRIPE_SECRET_KEY` | Stripe → Developers → API keys → **Create restricted key**, *Read* on Customers, Subscriptions, Invoices, PaymentIntents, Checkout Sessions, Products and Prices. |
| `SUBSCRIPTION_WEBHOOK_URL` | `https://trace-crm-api.vercel.app/api/subscriptions/webhook` (shown in the CRM under Opportunities → Website subscriptions → **Connect website**). |
| `SUBSCRIPTION_WEBHOOK_SECRET` | The same random value in the website and the CRM API, at least 32 characters (`openssl rand -hex 32`). |

Stripe events to select on the endpoint:

| Stripe event | Sent to the CRM as |
|---|---|
| `customer.subscription.created` | `subscription.created` |
| `customer.subscription.updated` | `subscription.updated` |
| `customer.subscription.deleted` | `subscription.canceled` |
| `invoice.paid` | `payment.succeeded` |
| `invoice.payment_failed` | `payment.failed` |
| `checkout.session.completed` | One-time purchases only: `subscription.created` (`interval: one_time`, the checkout session id as `subscription.id`), then `payment.succeeded`. Subscription checkouts are skipped; `customer.subscription.created` reports them. |

Test-mode Stripe events are sent with `"test": true`: the CRM checks them and stores nothing.

**Company and phone:** turn on *Collect business name* and *Collect phone number* on each payment link. The company
comes from the customer's business name, or else from the checkout that created the subscription (Stripe's business
name, or a custom field whose key contains "company" or "business").

## Backfill existing subscribers

Only events from go-live on reach the CRM by themselves. To send everyone who subscribed before, once the site is
deployed with the four variables:

```bash
node scripts/backfill-subscriptions.mjs          # dry run: lists what would be sent
node scripts/backfill-subscriptions.mjs --send
```

It needs `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` locally (env or `.env.local`). It sends every subscription
(any status), its paid invoices and its cancellation, and every paid one-time checkout, oldest first, as signed
events through `/api/stripe/webhook`, so they are mapped exactly like live ones. Event ids are stable, so a second run
sends nothing twice. Every backfilled event carries `"backfill": true`: the CRM marks the person *Won*, takes them
out of campaigns and saves the history, but sends no bell notifications.

The $1 end-to-end test purchase: the CRM has no refund event, so after refunding it in Stripe, an admin removes that
subscription in the CRM (Remove on its panel; the person stays).

## The CRM's contract

* `POST`, `Content-Type: application/json`, `Authorization: Bearer <SUBSCRIPTION_WEBHOOK_SECRET>`. Server to
  server only. Body limit 64 KB, one event per request.

```json
{
  "event_id": "evt_1QfX2b",
  "type": "subscription.created",
  "occurred_at": "2026-12-05T15:04:05Z",
  "provider": "stripe",
  "customer": { "id": "cus_R2x", "email": "pat.owner@gmail.com", "name": "Pat Owner", "phone": "+17015552368" },
  "subscription": {
    "id": "sub_9Kq", "plan": "TRACE Bail", "amount_cents": 4900, "currency": "usd", "interval": "month",
    "status": "active", "started_at": "2026-12-05T15:04:00Z", "current_period_end": "2027-01-05T15:04:00Z",
    "cancel_at_period_end": false
  }
}
```

Payment events add `"payment": { "amount_cents": 4900, "paid_at": "…", "failure_reason": "card_declined" }`.

| Field | Required | Notes |
|---|---|---|
| `event_id` | yes | Unique per event; a repeat is accepted and ignored, so retries are safe. We send Stripe's event id (with `:created` / `:paid` for the two events of a one-time purchase). |
| `type` | yes | One of the five types above. |
| `occurred_at` | yes | ISO 8601. The CRM ignores stale events that arrive out of order. |
| `provider`, `test` | no | |
| `backfill` | no | `true` on events from the backfill script: stored as usual, no notifications. |
| `customer.email` | yes | How the CRM matches the person. Events for a customer with no email are skipped. |
| `customer.id`, `first_name`, `last_name` (or `name`), `phone`, `company_name`, `website` | no | Empty CRM fields are filled in; existing ones are never overwritten. |
| `subscription.id` | yes | Same on every event for that subscription. |
| `subscription.plan`, `amount_cents`, `currency`, `interval` | recommended | `amount_cents` is the list price per interval. `interval`: `day`, `week`, `month`, `year`, `one_time`. |
| `subscription.status`, `started_at`, `current_period_end`, `cancel_at_period_end`, `canceled_at` | | Stripe's status names as-is. |
| `payment.amount_cents` | yes for `payment.*` | |

Never send card numbers, bank details or other payment-method data. Anything not listed is ignored by the CRM.

## Responses and retries

| CRM answers | Meaning | The website answers Stripe |
|---|---|---|
| `200` | Stored, duplicate, or valid test event | `200` |
| `401` | Wrong or missing secret | `200` (logged; fix the configuration) |
| `422 {"detail": …}` | Bad payload | `200` (logged with `detail`) |
| `503`, `500`, no answer | CRM not ready or temporary error | `500`, so Stripe retries with backoff for up to three days |

## What the CRM does with it

* **New subscriber:** created or matched by email, marked as a client (*Won*), removed from every running campaign;
  admins and the opportunity owner get a notification.
* **Payment failed:** status *Past due*, same notifications. **Canceled:** status *Canceled*, same notifications.
* Every event appears in the subscription's payment history and the person's History tab.
