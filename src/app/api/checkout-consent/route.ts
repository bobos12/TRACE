import { z } from 'zod';
import { rateLimit } from '@/lib/leads';
import { recordAcceptance } from '@/lib/consent';

/**
 * Records a checkout acceptance (src/lib/consent.ts) the moment a buyer ticks
 * both boxes and continues to Stripe. Sent with keepalive from the site's
 * checkout step and the ABB proposal page; same origin only. A failure here
 * never blocks the checkout itself, which has already opened in a new tab.
 */

const line = z.string().trim().min(1).max(1200);

const schema = z.object({
  ref: z.string().regex(/^tos-[\w-]+_(monthly|yearly|software)_[a-z0-9]{8,64}$/),
  termsVersion: z.string().regex(/^[\w-]{1,20}$/),
  plan: z.string().trim().min(1).max(40),
  billing: z.enum(['monthly', 'yearly', 'software']),
  shown: z.object({ plan: line, price: line, commitment: line, refund: line, ownership: line }),
  authorization: line,
  agreement: line,
  href: z.url().refine((u) => new URL(u).hostname === 'buy.stripe.com', 'not a Stripe payment link'),
  page: z.string().max(200),
  vid: z.string().max(120).optional(),
});

const header = (h: Headers, name: string) => {
  const v = h.get(name);
  if (!v) return null;
  try {
    return decodeURIComponent(v);
  } catch {
    return v;
  }
};

export async function POST(request: Request) {
  const h = request.headers;
  const origin = h.get('origin');
  const host = h.get('x-forwarded-host') ?? h.get('host');
  if (!origin || !host || new URL(origin).host !== host) {
    return Response.json({ error: 'forbidden' }, { status: 403 });
  }

  const ip = (h.get('x-forwarded-for') ?? '').split(',')[0]?.trim() || null;
  if (!rateLimit(`consent:${ip ?? 'local'}`, 30)) return Response.json({ error: 'rate_limited' }, { status: 429 });

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return Response.json({ error: 'invalid' }, { status: 400 });
  }
  const parsed = schema.safeParse(json);
  if (!parsed.success) return Response.json({ error: 'invalid' }, { status: 400 });

  try {
    const stored = await recordAcceptance({
      ...parsed.data,
      ip,
      userAgent: h.get('user-agent'),
      geo: {
        country: header(h, 'x-vercel-ip-country'),
        region: header(h, 'x-vercel-ip-country-region'),
        city: header(h, 'x-vercel-ip-city'),
      },
    });
    if (!stored) console.warn('[checkout-consent] DATABASE_URL not set; acceptance not stored', parsed.data.ref);
    return Response.json({ ok: true, stored });
  } catch (error) {
    console.error('[checkout-consent] store failed', parsed.data.ref, error);
    return Response.json({ error: 'store_failed' }, { status: 500 });
  }
}
