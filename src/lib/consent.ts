import 'server-only';
import { db, hasDb } from '@/lib/analytics/db';

/**
 * Checkout acceptance log: the evidence that a buyer saw a plan's terms and
 * ticked both boxes before going to Stripe. One row per acceptance, keyed by
 * the id that is also sent to Stripe as client_reference_id; the Stripe
 * webhook fills in the session, customer and email once checkout completes.
 *
 * Kept apart from visitor analytics on purpose: deleting someone's analytics
 * must never delete the record of what they agreed to.
 */

export interface Acceptance {
  ref: string;
  termsVersion: string;
  plan: string;
  billing: 'monthly' | 'yearly' | 'software';
  /** The exact lines shown and ticked. */
  shown: { plan: string; price: string; commitment: string; refund: string; ownership: string };
  authorization: string;
  agreement: string;
  href: string;
  page: string;
  vid?: string;
  ip: string | null;
  userAgent: string | null;
  geo: { country: string | null; region: string | null; city: string | null };
}

let ready: Promise<void> | null = null;
function ensureSchema(): Promise<void> {
  if (!ready) {
    const sql = db();
    ready = sql
      .transaction([
        sql`create table if not exists checkout_acceptances (
          ref text primary key,
          accepted_at timestamptz not null default now(),
          terms_version text not null,
          plan text not null,
          billing text not null,
          shown jsonb not null,
          authorization_text text not null,
          agreement_text text not null,
          checkout_url text not null,
          page text,
          vid text,
          ip text,
          user_agent text,
          country text,
          region text,
          city text,
          stripe_session text,
          stripe_customer text,
          customer_email text,
          completed_at timestamptz
        )`,
        sql`create index if not exists checkout_acceptances_email on checkout_acceptances (customer_email)`,
        sql`create index if not exists checkout_acceptances_session on checkout_acceptances (stripe_session)`,
      ])
      .then(() => undefined)
      .catch((error) => {
        ready = null;
        throw error;
      });
  }
  return ready;
}

/** Stores one acceptance. Returns false when no database is configured. */
export async function recordAcceptance(a: Acceptance): Promise<boolean> {
  if (!hasDb()) return false;
  await ensureSchema();
  await db()`insert into checkout_acceptances
      (ref, terms_version, plan, billing, shown, authorization_text, agreement_text, checkout_url, page, vid, ip,
       user_agent, country, region, city)
    values (${a.ref}, ${a.termsVersion}, ${a.plan}, ${a.billing}, ${JSON.stringify(a.shown)}::jsonb,
       ${a.authorization}, ${a.agreement}, ${a.href}, ${a.page}, ${a.vid ?? null}, ${a.ip}, ${a.userAgent},
       ${a.geo.country}, ${a.geo.region}, ${a.geo.city})
    on conflict (ref) do nothing`;
  return true;
}

/** Ties a completed Stripe checkout to the acceptance it carried. */
export async function linkCheckout(
  ref: string,
  session: { id: string; customer: string | null; email: string | null },
): Promise<boolean> {
  if (!hasDb()) return false;
  await ensureSchema();
  const rows = (await db()`update checkout_acceptances
      set stripe_session = ${session.id}, stripe_customer = ${session.customer}, customer_email = ${session.email},
          completed_at = now()
    where ref = ${ref} and stripe_session is null
    returning ref`) as unknown[];
  return rows.length > 0;
}
