import 'server-only';
import { z } from 'zod';

/**
 * Lead capture. Both backends are optional and selected by environment:
 *   SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY → insert into `leads`
 *   RESEND_API_KEY + LEADS_TO_EMAIL          → send an email
 * With neither configured the form falls back to email — see
 * `docs/04-pages.md`. It must never silently fail.
 */

export const leadSchema = z.object({
  name: z.string().trim().min(2).max(120),
  company: z.string().trim().max(160).optional().or(z.literal('')),
  email: z.string().trim().email().max(160),
  phone: z.string().trim().max(40).optional().or(z.literal('')),
  type: z.string().trim().max(160),
  message: z.string().trim().min(10).max(4000),
  locale: z.enum(['en']),
  /** Honeypot: must stay empty. Bots fill every field they find. */
  website: z.string().max(0).optional().or(z.literal('')),
});

export type Lead = z.infer<typeof leadSchema>;

export function hasSupabase(): boolean {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export function hasResend(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.LEADS_TO_EMAIL);
}

/** The team inbox, plus LEADS_FAST_TO (comma-separated) for inboxes that deliver in seconds. */
function teamInboxes(): string[] {
  const fast = (process.env.LEADS_FAST_TO ?? '').split(',').map((x) => x.trim()).filter(Boolean);
  return [...new Set([process.env.LEADS_TO_EMAIL!, ...fast])];
}

/** Is any backend configured at all? Decides the form's submit affordance. */
export function hasLeadBackend(): boolean {
  return hasSupabase() || hasResend();
}

/* ── rate limiting ────────────────────────────────────────────────
   In-memory and per-instance, which is enough to stop a script hammering
   the form. Swap for Upstash Redis if the site ever runs at scale. */

const WINDOW_MS = 10 * 60_000;
const MAX_PER_WINDOW = 5;
const hits = new Map<string, number[]>();

export function rateLimit(key: string, max = MAX_PER_WINDOW): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);

  if (recent.length >= max) {
    hits.set(key, recent);
    return false;
  }

  recent.push(now);
  hits.set(key, recent);

  // Keep the map from growing without bound on a long-lived instance.
  if (hits.size > 5000) {
    for (const [k, v] of hits) {
      if (v.every((t) => now - t >= WINDOW_MS)) hits.delete(k);
    }
  }

  return true;
}

/* ── backends ─────────────────────────────────────────────────── */

async function toSupabase(lead: Lead): Promise<void> {
  const url = `${process.env.SUPABASE_URL!.replace(/\/$/, '')}/rest/v1/leads`;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      Prefer: 'return=minimal',
    },
    body: JSON.stringify({
      name: lead.name,
      company: lead.company || null,
      phone: lead.phone || null,
      email: lead.email,
      service: lead.type,
      message: lead.message,
      locale: lead.locale,
      source: 'website',
    }),
  });

  if (!response.ok) {
    throw new Error(`Supabase insert failed: ${response.status} ${await response.text()}`);
  }
}

async function toResend(lead: Lead): Promise<void> {
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY!}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: process.env.LEADS_FROM_EMAIL ?? 'TRACE website <onboarding@resend.dev>',
      to: teamInboxes(),
      reply_to: lead.email,
      subject: `New enquiry — ${lead.name}${lead.company ? ` (${lead.company})` : ''}`,
      text: [
        `Name:    ${lead.name}`,
        `Company: ${lead.company || '—'}`,
        `Email:   ${lead.email}`,
        `Phone:   ${lead.phone || '—'}`,
        `Needs:   ${lead.type}`,
        `Locale:  ${lead.locale}`,
        '',
        lead.message,
      ].join('\n'),
    }),
  });

  if (!response.ok) {
    throw new Error(`Resend send failed: ${response.status} ${await response.text()}`);
  }
}

/** Deliver a lead to whichever backends are configured. Throws if all fail. */
export async function deliverLead(lead: Lead): Promise<void> {
  const jobs: Array<Promise<void>> = [];
  if (hasSupabase()) jobs.push(toSupabase(lead));
  if (hasResend()) jobs.push(toResend(lead));

  if (jobs.length === 0) {
    throw new Error('No lead backend configured');
  }

  const results = await Promise.allSettled(jobs);
  if (results.every((r) => r.status === 'rejected')) {
    throw new Error(
      results.map((r) => (r.status === 'rejected' ? String(r.reason) : '')).join(' | '),
    );
  }
}

/* ── the demos ────────────────────────────────────────────────────
   Every form in TRACE's demos (public/demos/) reports here, so the team hears
   about each prospect who tries one — and about any real family who lands on
   it. The demos never send card, bank or PIN numbers. */

export const demoEventSchema = z.object({
  kind: z.enum(['application', 'tip', 'checkin', 'reminders', 'lookup', 'payment', 'chat', 'text', 'callback', 'contact', 'locate']),
  /** Which demo it came from; Ellison & Reyes when absent. */
  site: z.string().trim().max(80).optional(),
  /** The demo page it came from (its hash route). */
  page: z.string().trim().max(40),
  /** True when the visitor sent the prefilled sample values untouched. */
  sample: z.boolean(),
  fields: z
    .record(z.string().max(60), z.string().max(6000))
    .refine((f) => Object.keys(f).length > 0 && Object.keys(f).length <= 30),
  /** Where the visitor arrived from before the demo (document.referrer). */
  from: z.string().max(300).optional(),
  /** The campaign recipient id from the email link (?rid=), so sales can match it in the CRM. */
  rid: z.string().trim().max(120).optional(),
  /** Email the visitor a copy of what an agency would receive (application with their own email). */
  sendCopy: z.boolean().optional(),
  /** Honeypot: must stay empty. */
  website: z.string().max(0).optional().or(z.literal('')),
});

export type DemoEvent = z.infer<typeof demoEventSchema>;

const DEMO_TITLES: Record<DemoEvent['kind'], string> = {
  application: 'Bail application (e-signed)',
  tip: 'Wanted tip',
  checkin: 'Defendant check-in',
  reminders: 'Court reminders turned on',
  lookup: 'Payment account lookup',
  payment: 'Payment attempt',
  chat: 'Chat conversation',
  text: 'Text-to-start conversation',
  callback: 'CALL BACK REQUEST',
  contact: 'Contact message',
  locate: 'FIND SOMEONE IN CUSTODY',
};

export interface DemoVisitor {
  where: string;
  device: string;
  referrer: string;
}

/** Email one demo event to the team. Throws if Resend is not configured or the send fails. */
export async function deliverDemoEvent(event: DemoEvent, visitor: DemoVisitor): Promise<void> {
  if (!hasResend()) throw new Error('Resend is not configured');

  const title = DEMO_TITLES[event.kind];
  const site = event.site || 'Ellison & Reyes';
  const who = event.fields['Cosigner'] || event.fields['Name'] || event.fields['Phone'] || event.fields['From'] || '';
  const email = demoEmail(event);
  const when = new Date().toLocaleString('en-US', {
    timeZone: 'America/New_York',
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  const width = Math.max(8, ...Object.keys(event.fields).map((k) => k.length)) + 2;
  const line = ([k, v]: [string, string]) => (v.includes('\n') ? `${k}:\n${v}` : `${`${k}:`.padEnd(width)}${v || '—'}`);

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY!}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: process.env.LEADS_FROM_EMAIL ?? 'TRACE website <onboarding@resend.dev>',
      to: teamInboxes(),
      ...(email ? { reply_to: email } : {}),
      subject: `Demo · ${event.site ? `${site} · ` : ''}${title}${who ? ` — ${who}` : ''}${visitor.where ? ` (${visitor.where})` : ''}`,
      text: [
        `Someone used the ${site} demo: ${title}.`,
        event.kind === 'callback'
          ? 'They asked us to call them back. Call them now.'
          : event.sample
            ? 'They sent the prefilled sample values — most likely an agency owner trying it out.'
            : 'They typed their own details — follow up: a prospect testing it, or a real family.',
        ...(event.sendCopy && email
          ? [`We emailed them a copy of this lead at ${email}, as their agency would receive it. Reply to this email to reach them.`]
          : []),
        '',
        ...Object.entries(event.fields).map(line),
        '',
        '—',
        `Page:      #${event.page}`,
        `Campaign:  ${event.rid ? `recipient ${event.rid}` : 'not from a campaign link'}`,
        `When:      ${when} ET`,
        `Where:     ${visitor.where || 'unknown'}`,
        `Device:    ${visitor.device || 'unknown'}`,
        `Came from: ${visitor.referrer || 'direct'}`,
      ].join('\n'),
    }),
  });

  if (!response.ok) {
    throw new Error(`Resend send failed: ${response.status} ${await response.text()}`);
  }
}

/**
 * Demos that also email the agency itself, so the owner sees each request
 * from their own site the moment it is sent. Addresses come from env
 * (comma-separated), never from the repo.
 */
const CLIENT_INBOXES: Record<string, string | undefined> = {
  'ABB Bonding': process.env.ABB_LEADS_TO,
};

const CLIENT_TITLES: Record<DemoEvent['kind'], string> = {
  application: 'New bail request',
  tip: 'Anonymous tip',
  checkin: 'Weekly check-in',
  reminders: 'Court reminders turned on',
  lookup: 'Payment account lookup',
  payment: 'Payment request',
  chat: 'Chat conversation',
  text: 'Text conversation',
  callback: 'CALL BACK REQUEST',
  contact: 'New message',
  locate: 'Find someone in custody',
};

/** Email the agency its own copy of a request from its site. No-op for demos without an inbox. */
export async function deliverClientLead(event: DemoEvent): Promise<void> {
  const to = (CLIENT_INBOXES[event.site ?? ''] ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  if (!to.length || !process.env.RESEND_API_KEY) return;

  const site = event.site!;
  const title = CLIENT_TITLES[event.kind];
  const who = event.fields['Name'] || event.fields['Cosigner'] || event.fields['Phone'] || '';
  const when = new Date().toLocaleString('en-US', { timeZone: 'America/New_York', dateStyle: 'medium', timeStyle: 'short' });
  const rows = Object.entries(event.fields).filter(([, v]) => v);
  const address = (process.env.LEADS_FROM_EMAIL ?? '').match(/<([^>]+)>/)?.[1] ?? process.env.LEADS_FROM_EMAIL ?? 'onboarding@resend.dev';
  const email = demoEmail(event);

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: `${site} website <${address}>`,
      to,
      ...(email ? { reply_to: email } : {}),
      subject: `${title}${who ? ` — ${who}` : ''}`,
      text: [`${title}, sent from your website on ${when} ET.`, '', ...rows.map(([k, v]) => `${k}: ${v}`), '', event.kind === 'callback' ? 'They asked for a call back. Call them now.' : 'Call them back as soon as you can.'].join('\n'),
      html: `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;color:#14130f;max-width:560px">
<p style="font-size:18px;margin:0 0 4px"><b>${escapeHtml(title)}</b></p>
<p style="color:#6b675e;margin:0 0 16px">Sent from your website on ${escapeHtml(when)} ET</p>
<table style="border-collapse:collapse;width:100%;font-size:15px">${rows
        .map(([k, v]) => `<tr><td style="padding:7px 14px 7px 0;color:#6b675e;white-space:nowrap;vertical-align:top">${escapeHtml(k)}</td><td style="padding:7px 0;border-bottom:1px solid #eeeeee">${escapeHtml(v)}</td></tr>`)
        .join('')}</table>
${event.fields['Phone'] ? `<p style="margin:18px 0 0"><a href="tel:${escapeHtml(event.fields['Phone'].replace(/[^\d+]/g, ''))}" style="display:inline-block;background:#c9a44c;color:#1a1408;text-decoration:none;font-weight:bold;padding:12px 20px;border-radius:999px">Call ${escapeHtml(event.fields['Phone'])}</a></p>` : ''}
</div>`,
    }),
  });
  if (!response.ok) throw new Error(`Resend client copy failed: ${response.status} ${await response.text()}`);
}

/** Demos whose agency gets a text for every request. Numbers come from env (comma-separated). */
const CLIENT_PHONES: Record<string, string | undefined> = {
  'ABB Bonding': process.env.ABB_SMS_TO,
};

const toE164 = (n: string) => {
  const d = n.replace(/\D/g, '');
  return d.length === 10 ? `+1${d}` : d.length === 11 && d.startsWith('1') ? `+${d}` : n.trim().startsWith('+') ? `+${d}` : '';
};

/**
 * Text the agency the moment a request comes in (Twilio). Email can sit in a
 * mail server's filter for minutes; a text reaches the phone in seconds.
 * No-op without TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM and the site's numbers.
 */
export async function textClientLead(event: DemoEvent): Promise<void> {
  const sid = process.env.TWILIO_ACCOUNT_SID, token = process.env.TWILIO_AUTH_TOKEN, from = process.env.TWILIO_FROM;
  const to = (CLIENT_PHONES[event.site ?? ''] ?? '').split(',').map(toE164).filter(Boolean);
  if (!sid || !token || !from || !to.length) return;

  const f = event.fields;
  const name = f['Name'] || f['Cosigner'] || '';
  const phone = f['Phone'] || '';
  const where = f['Jail'] || f['County'] || '';
  const body = [`${event.site}: ${CLIENT_TITLES[event.kind]}`, name, phone, where].filter(Boolean).join(' · ').slice(0, 300);

  const results = await Promise.allSettled(
    to.map((number) =>
      fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
        method: 'POST',
        headers: { Authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString('base64')}`, 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ To: number, From: from, Body: body }),
      }).then(async (r) => {
        if (!r.ok) throw new Error(`Twilio ${r.status} ${await r.text()}`);
      }),
    ),
  );
  const failed = results.filter((r) => r.status === 'rejected');
  if (failed.length === results.length) throw (failed[0] as PromiseRejectedResult).reason;
}

/** The visitor's own email from a demo event, if they gave a valid one. */
export function demoEmail(event: DemoEvent): string | undefined {
  return Object.entries(event.fields).find(([k, v]) => /email/i.test(k) && /^\S+@\S+\.\S+$/.test(v))?.[1];
}

const escapeHtml = (v: string) =>
  v.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/**
 * The prospect's own copy: the lead exactly as their agency would receive it,
 * with a short, personal note and one way to reply. Sent only when they typed
 * their own email into the demo application. Replies go to the team.
 */
export async function deliverProspectCopy(event: DemoEvent, phoneDisplay: string): Promise<void> {
  const to = demoEmail(event);
  if (!hasResend() || !to) return;

  const site = event.site || 'Ellison & Reyes';
  const first = (event.fields['Cosigner'] || '').trim().split(/\s+/)[0] || 'there';
  const rows = Object.entries(event.fields).filter(([, v]) => v);
  const tel = `+1${phoneDisplay.replace(/\D/g, '')}`;

  const text = [
    `Hi ${first},`,
    '',
    `This is the lead you just sent through the ${site} demo. It is exactly what lands in an agency's inbox the moment a family applies, at 2 a.m. or any other hour:`,
    '',
    ...rows.map(([k, v]) => `${k}: ${v}`),
    '',
    'Want this for your agency, with your name, your counties and your rates? Just reply to this email, or call or text us.',
    '',
    'Travis Lopez',
    'Trace Studio',
    `${phoneDisplay} · trace-studio.tech`,
  ].join('\n');

  const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.55;color:#14130f;max-width:560px">
<p>Hi ${escapeHtml(first)},</p>
<p>This is the lead you just sent through the <b>${escapeHtml(site)}</b> demo. It is exactly what lands in an agency's inbox the moment a family applies, at 2&nbsp;a.m. or any other hour:</p>
<table style="border-collapse:collapse;width:100%;margin:16px 0;font-size:14px">${rows
    .map(
      ([k, v]) =>
        `<tr><td style="padding:6px 14px 6px 0;color:#6b675e;white-space:nowrap;vertical-align:top">${escapeHtml(k)}</td><td style="padding:6px 0;border-bottom:1px solid #eeeeee">${escapeHtml(v)}</td></tr>`,
    )
    .join('')}</table>
<p>Want this for your agency, with your name, your counties and your rates? <b>Just reply to this email</b>, or call or text us at <a href="tel:${tel}">${escapeHtml(phoneDisplay)}</a>.</p>
<p>Travis Lopez<br>Trace Studio<br><a href="https://trace-studio.tech">trace-studio.tech</a></p>
</div>`;

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY!}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: process.env.LEADS_FROM_EMAIL ?? 'TRACE website <onboarding@resend.dev>',
      to: [to],
      reply_to: process.env.LEADS_TO_EMAIL,
      subject: `Your test lead from the ${site} demo`,
      text,
      html,
    }),
  });
  if (!response.ok) throw new Error(`Resend copy failed: ${response.status} ${await response.text()}`);
}
