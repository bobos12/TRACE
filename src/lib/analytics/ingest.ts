import 'server-only';
import { db, ensureSchema, hasDb } from './db';

export interface TrackEvent {
  type: string;
  at: string;
  site?: string;
  page?: string;
  data?: Record<string, string | number | boolean | null>;
}

export interface TrackBatch {
  visitor: { vid: string; sid: string; rid: string | null; name?: string; email?: string; phone?: string };
  geo: { city: string | null; region: string | null; country: string | null };
  user_agent: string | null;
  ctx: {
    landing?: string;
    referrer?: string;
    utm?: Record<string, string>;
    screen?: string;
    lang?: string;
    viewport?: string;
    tz?: string;
    returning?: boolean;
  };
  events: TrackEvent[];
}

const BOT = /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview|facebookexternalhit|python|curl|wget|httpclient|axios|node-fetch/i;

export function isBot(ua: string | null): boolean {
  return !ua || BOT.test(ua);
}

export function parseUa(ua: string) {
  const device = /iPad|Tablet|PlayBook|Silk|(Android(?!.*Mobile))/i.test(ua)
    ? 'Tablet'
    : /Mobi|iPhone|iPod|Android.*Mobile|Windows Phone/i.test(ua)
      ? 'Mobile'
      : 'Desktop';
  const browser = /Edg\//.test(ua)
    ? 'Edge'
    : /OPR\/|Opera/.test(ua)
      ? 'Opera'
      : /SamsungBrowser/.test(ua)
        ? 'Samsung Internet'
        : /FBAN|FBAV|Instagram|LinkedInApp/.test(ua)
          ? 'In-app'
          : /Firefox\/|FxiOS/.test(ua)
            ? 'Firefox'
            : /Chrome\/|CriOS/.test(ua)
              ? 'Chrome'
              : /Safari\//.test(ua)
                ? 'Safari'
                : 'Other';
  const os = /iPhone|iPad|iPod/.test(ua)
    ? 'iOS'
    : /Android/.test(ua)
      ? 'Android'
      : /Windows/.test(ua)
        ? 'Windows'
        : /Mac OS X|Macintosh/.test(ua)
          ? 'macOS'
          : /CrOS/.test(ua)
            ? 'ChromeOS'
            : /Linux/.test(ua)
              ? 'Linux'
              : 'Other';
  return { device, browser, os };
}

const SEARCH = /(^|\.)(google|bing|duckduckgo|yahoo|ecosia|brave|baidu|yandex)\./i;
const SOCIAL = /(^|\.)(linkedin|lnkd|facebook|fb|instagram|t\.co|x\.com|twitter|reddit|youtube|tiktok|threads|pinterest)\./i;
const AI = /(^|\.)(chatgpt|openai|perplexity|claude|gemini|copilot|you)\.(com|ai)/i;

/** The channel a visit came from, in plain words. */
export function classifySource(referrer: string, utm: Record<string, string>, rid: string | null, ownHost: string) {
  let host = '';
  try {
    host = referrer ? new URL(referrer).hostname.replace(/^www\./, '') : '';
  } catch {}
  if (host && (host === ownHost || host.endsWith(`.${ownHost}`))) host = '';
  const medium = (utm.utm_medium ?? '').toLowerCase();
  let source = 'Direct';
  if (rid || /email|newsletter/.test(medium)) source = 'Email campaign';
  else if (/cpc|ppc|paid|ads?$/.test(medium) || utm.click_id) source = 'Paid ads';
  else if (utm.utm_source) source = /linkedin|facebook|instagram|twitter|x$|tiktok|youtube/i.test(utm.utm_source) ? 'Social' : 'Campaign';
  else if (host && SEARCH.test(host)) source = 'Search';
  else if (host && AI.test(host)) source = 'AI assistant';
  else if (host && SOCIAL.test(host)) source = 'Social';
  else if (host) source = 'Referral';
  return { source, host: host || null };
}

const GOAL_TYPES = new Set([
  'contact_click',
  'chat_lead',
  'brief_submit',
  'service_request',
  'product_order',
  'callback_request',
  'application_completed',
]);
const GOAL_CLICKS = new Set(['booking', 'email', 'call', 'text']);

/** Did this event mean "they reached out"? */
export function isGoal(e: TrackEvent): boolean {
  if (GOAL_TYPES.has(e.type)) return true;
  if (e.type === 'lead_form') return e.data?.result === 'success';
  if (e.type === 'click') return GOAL_CLICKS.has(String(e.data?.kind ?? ''));
  return false;
}

export async function storeBatch(batch: TrackBatch, ownHost: string): Promise<void> {
  if (!hasDb() || isBot(batch.user_agent)) return;
  await ensureSchema();

  // Browser clocks drift; if this one is more than a minute out, shift the batch.
  const nowMs = Date.now();
  const latest = Math.max(...batch.events.map((e) => Date.parse(e.at) || 0));
  const skew = Number.isFinite(latest) && Math.abs(nowMs - latest) > 60_000 ? nowMs - latest : 0;
  const rows = batch.events.map((e) => {
    const t = Date.parse(e.at);
    return {
      sid: batch.visitor.sid,
      vid: batch.visitor.vid,
      at: new Date((Number.isFinite(t) ? t : nowMs) + skew).toISOString(),
      type: e.type,
      site: e.site ?? null,
      page: e.page ?? null,
      data: e.data ?? {},
    };
  });

  const first = rows.reduce((m, r) => (r.at < m ? r.at : m), rows[0]!.at);
  const lastAt = rows.reduce((m, r) => (r.at > m ? r.at : m), rows[0]!.at);
  const pageviews = rows.filter((r) => r.type === 'page_view').length;
  const engaged = rows
    .filter((r) => r.type === 'page_leave')
    .reduce((s, r) => s + Math.min(3600, Number(r.data.active_seconds) || 0), 0);
  const converted = batch.events.some(isGoal);
  const entry = rows.find((r) => r.type === 'page_view')?.page ?? null;

  const ua = batch.user_agent ?? '';
  const { device, browser, os } = parseUa(ua);
  const utm = batch.ctx.utm ?? {};
  const { source, host } = classifySource(batch.ctx.referrer ?? '', utm, batch.visitor.rid, ownHost);

  const sql = db();
  await sql.transaction([
    sql.query(
      `insert into t_sessions (sid, vid, rid, started_at, last_at, landing, entry_page, referrer, ref_host, source,
         utm_source, utm_medium, utm_campaign, utm, country, region, city, device, browser, os, screen, viewport,
         lang, tz, is_returning, name, email, phone, pageviews, events, engaged_seconds, converted)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,$27,$28,$29,$30,$31,$32)
       on conflict (sid) do update set
         rid = coalesce(excluded.rid, t_sessions.rid),
         started_at = least(t_sessions.started_at, excluded.started_at),
         last_at = greatest(t_sessions.last_at, excluded.last_at),
         entry_page = coalesce(t_sessions.entry_page, excluded.entry_page),
         name = coalesce(excluded.name, t_sessions.name),
         email = coalesce(excluded.email, t_sessions.email),
         phone = coalesce(excluded.phone, t_sessions.phone),
         country = coalesce(t_sessions.country, excluded.country),
         region = coalesce(t_sessions.region, excluded.region),
         city = coalesce(t_sessions.city, excluded.city),
         pageviews = t_sessions.pageviews + excluded.pageviews,
         events = t_sessions.events + excluded.events,
         engaged_seconds = t_sessions.engaged_seconds + excluded.engaged_seconds,
         converted = t_sessions.converted or excluded.converted`,
      [
        batch.visitor.sid,
        batch.visitor.vid,
        batch.visitor.rid,
        first,
        lastAt,
        batch.ctx.landing ?? null,
        entry,
        batch.ctx.referrer || null,
        host,
        source,
        utm.utm_source ?? null,
        utm.utm_medium ?? null,
        utm.utm_campaign ?? null,
        JSON.stringify(utm),
        batch.geo.country,
        batch.geo.region,
        batch.geo.city,
        device,
        browser,
        os,
        batch.ctx.screen ?? null,
        batch.ctx.viewport ?? null,
        batch.ctx.lang ?? null,
        batch.ctx.tz ?? null,
        Boolean(batch.ctx.returning),
        batch.visitor.name ?? null,
        batch.visitor.email ?? null,
        batch.visitor.phone ?? null,
        pageviews,
        rows.length,
        engaged,
        converted,
      ],
    ),
    sql.query(
      `insert into t_events (sid, vid, at, type, site, page, data)
       select sid, vid, at, type, site, page, coalesce(data, '{}'::jsonb)
       from jsonb_to_recordset($1::jsonb) as x(sid text, vid text, at timestamptz, type text, site text, page text, data jsonb)`,
      [JSON.stringify(rows)],
    ),
  ]);
}
