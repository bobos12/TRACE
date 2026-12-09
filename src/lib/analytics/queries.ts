import 'server-only';
import { db, ensureSchema } from './db';

/** All dashboard reads. Times are bucketed in US Eastern, like the rest of the site. */

export const TZ = 'America/New_York';

export const RANGES = {
  '24h': { label: 'Last 24 hours', hours: 24, unit: 'hour' },
  '7d': { label: 'Last 7 days', hours: 24 * 7, unit: 'day' },
  '30d': { label: 'Last 30 days', hours: 24 * 30, unit: 'day' },
  '90d': { label: 'Last 90 days', hours: 24 * 90, unit: 'day' },
  '365d': { label: 'Last 12 months', hours: 24 * 365, unit: 'week' },
} as const;
export type RangeKey = keyof typeof RANGES;

export interface Range {
  key: RangeKey;
  from: string;
  to: string;
  prevFrom: string;
  unit: 'hour' | 'day' | 'week';
}

export function rangeOf(raw: string | undefined): Range {
  const key = (raw && raw in RANGES ? raw : '7d') as RangeKey;
  const r = RANGES[key];
  const to = Date.now();
  const from = to - r.hours * 3600e3;
  return {
    key,
    from: new Date(from).toISOString(),
    to: new Date(to).toISOString(),
    prevFrom: new Date(from - r.hours * 3600e3).toISOString(),
    unit: r.unit,
  };
}

/** "They reached out": a booking, email, call or text click, a sent form, a callback, an order. */
export const GOAL_SQL = `(e.type in ('contact_click','chat_lead','brief_submit','service_request','product_order','callback_request','application_completed')
  or (e.type = 'lead_form' and e.data->>'result' = 'success')
  or (e.type = 'click' and e.data->>'kind' in ('booking','email','call','text')))`;

type Row = Record<string, unknown>;

async function q<T = Row>(text: string, params: unknown[] = []): Promise<T[]> {
  await ensureSchema();
  return (await db().query(text, params)) as T[];
}

const num = (v: unknown) => Number(v ?? 0) || 0;

/* ── Overview ─────────────────────────────────────────────────── */

export interface Kpis {
  visitors: number;
  newVisitors: number;
  sessions: number;
  pageviews: number;
  avgEngaged: number;
  bounce: number;
  conversions: number;
  identified: number;
}

async function kpisBetween(from: string, to: string): Promise<Kpis> {
  const [r] = await q(
    `select count(distinct vid) visitors,
            count(distinct vid) filter (where not is_returning) new_visitors,
            count(*) sessions,
            coalesce(sum(pageviews),0) pageviews,
            coalesce(avg(engaged_seconds),0) avg_engaged,
            coalesce(avg(case when pageviews <= 1 and engaged_seconds < 10 then 1.0 else 0 end),0) bounce,
            count(*) filter (where converted) conversions,
            count(distinct vid) filter (where email is not null or phone is not null) identified
       from t_sessions where started_at >= $1 and started_at < $2`,
    [from, to],
  );
  return {
    visitors: num(r?.visitors),
    newVisitors: num(r?.new_visitors),
    sessions: num(r?.sessions),
    pageviews: num(r?.pageviews),
    avgEngaged: num(r?.avg_engaged),
    bounce: num(r?.bounce),
    conversions: num(r?.conversions),
    identified: num(r?.identified),
  };
}

export async function kpis(r: Range) {
  const [now, prev] = await Promise.all([kpisBetween(r.from, r.to), kpisBetween(r.prevFrom, r.from)]);
  return { now, prev };
}

/** One row per hour/day/week in Eastern time, empty buckets included, so the time axis is honest. */
export async function series(r: Range) {
  const rows = await q<{ bucket: string; visitors: number; sessions: number; conversions: number }>(
    `with b as (select generate_series(date_trunc($3, $1::timestamptz at time zone '${TZ}'),
                                       date_trunc($3, $2::timestamptz at time zone '${TZ}'),
                                       ('1 ' || $3)::interval) bucket),
          s as (select date_trunc($3, started_at at time zone '${TZ}') bucket, count(distinct vid) visitors,
                       count(*) sessions, count(*) filter (where converted) conversions
                  from t_sessions where started_at >= $1 and started_at < $2 group by 1)
     select to_char(b.bucket, 'YYYY-MM-DD"T"HH24:MI') bucket, coalesce(s.visitors,0)::int visitors,
            coalesce(s.sessions,0)::int sessions, coalesce(s.conversions,0)::int conversions
       from b left join s using (bucket) order by b.bucket`,
    [r.from, r.to, r.unit],
  );
  return rows;
}

export async function live() {
  return q<{ sid: string; vid: string; page: string; last_at: string; country: string; city: string; device: string; source: string; rid: string | null; name: string | null }>(
    `select s.sid, s.vid, s.last_at, s.country, s.city, s.device, s.source, s.rid, s.name,
            (select page from t_events e where e.sid = s.sid and e.type = 'page_view' order by at desc limit 1) page
       from t_sessions s where s.last_at > now() - interval '5 minutes' order by s.last_at desc limit 50`,
  );
}

/* ── Pages ────────────────────────────────────────────────────── */

export async function pages(r: Range) {
  return q<{
    page: string; views: number; visitors: number; avg_time: number; avg_scroll: number;
    entries: number; bounces: number; exits: number; conversions: number;
  }>(
    `with v as (select page, count(*) views, count(distinct vid) visitors from t_events
                 where type = 'page_view' and at >= $1 and at < $2 group by page),
          l as (select page, avg((data->>'active_seconds')::numeric) avg_time, avg((data->>'max_scroll')::numeric) avg_scroll
                  from t_events where type = 'page_leave' and at >= $1 and at < $2 group by page),
          en as (select entry_page page, count(*) entries,
                        count(*) filter (where pageviews <= 1 and engaged_seconds < 10) bounces
                   from t_sessions where started_at >= $1 and started_at < $2 group by 1),
          ex as (select page, count(*) exits from (
                   select distinct on (sid) sid, page from t_events
                    where type = 'page_view' and at >= $1 and at < $2 order by sid, at desc) x group by page),
          c as (select e.page, count(distinct e.sid) conversions from t_events e
                 where ${GOAL_SQL} and e.at >= $1 and e.at < $2 group by e.page)
     select v.page, v.views::int, v.visitors::int, coalesce(l.avg_time,0)::float avg_time, coalesce(l.avg_scroll,0)::float avg_scroll,
            coalesce(en.entries,0)::int entries, coalesce(en.bounces,0)::int bounces, coalesce(ex.exits,0)::int exits,
            coalesce(c.conversions,0)::int conversions
       from v left join l using (page) left join en using (page) left join ex using (page) left join c using (page)
      order by v.views desc limit 60`,
    [r.from, r.to],
  );
}

export async function pageList(r: Range) {
  return q<{ page: string; views: number }>(
    `select page, count(*)::int views from t_events where type = 'page_view' and at >= $1 and at < $2
      group by page order by views desc limit 40`,
    [r.from, r.to],
  );
}

/** Of the visits that opened the page, how many got at least this far down. */
export async function scrollReach(r: Range, page: string) {
  const rows = await q<{ percent: number; sessions: number }>(
    `select (data->>'percent')::int percent, count(distinct sid)::int sessions from t_events
      where type = 'scroll_depth' and page = $3 and at >= $1 and at < $2 group by 1 order by 1`,
    [r.from, r.to, page],
  );
  const [base] = await q<{ n: number }>(
    `select count(distinct sid)::int n from t_events where type = 'page_view' and page = $3 and at >= $1 and at < $2`,
    [r.from, r.to, page],
  );
  return { base: num(base?.n), rows };
}

export async function sections(r: Range, page: string) {
  return q<{ section: string; idx: number; sessions: number; avg_seconds: number; total_seconds: number }>(
    `select data->>'section' section, min((data->>'index')::int) idx, count(distinct sid)::int sessions,
            avg((data->>'seconds')::numeric)::float avg_seconds, sum((data->>'seconds')::numeric)::float total_seconds
       from t_events where type = 'section' and page = $3 and at >= $1 and at < $2
      group by 1 order by idx limit 40`,
    [r.from, r.to, page],
  );
}

/* ── Clicks ───────────────────────────────────────────────────── */

export async function clickPoints(r: Range, page: string, mobile: boolean) {
  return q<{ x: number; y: number; kind: string; rage: boolean; dead: boolean }>(
    `select (data->>'x')::float x, (data->>'y')::float y, data->>'kind' kind,
            coalesce((data->>'rage')::boolean,false) rage, coalesce((data->>'dead')::boolean,false) dead
       from t_events where type = 'click' and page = $3 and at >= $1 and at < $2 and data ? 'x'
        and ((data->>'vw')::int < 768) = $4
      order by at desc limit 4000`,
    [r.from, r.to, page, mobile],
  );
}

export async function clickTargets(r: Range, page: string | null) {
  return q<{ label: string; kind: string; href: string | null; page: string; clicks: number; visitors: number; rage: number; dead: number }>(
    `select coalesce(nullif(data->>'label',''), data->>'sel', '(unlabelled)') label, data->>'kind' kind, max(data->>'href') href,
            ${page ? '$3::text' : 'min(page)'} page, count(*)::int clicks, count(distinct vid)::int visitors,
            count(*) filter (where data->>'rage' = 'true')::int rage, count(*) filter (where data->>'dead' = 'true')::int dead
       from t_events where type = 'click' and at >= $1 and at < $2 ${page ? 'and page = $3' : ''}
      group by 1, 2 order by clicks desc limit 40`,
    page ? [r.from, r.to, page] : [r.from, r.to],
  );
}

export async function frustration(r: Range) {
  return q<{ page: string; label: string; rage: number; dead: number }>(
    `select page, coalesce(nullif(data->>'label',''), data->>'sel') label,
            count(*) filter (where data->>'rage' = 'true')::int rage,
            count(*) filter (where data->>'dead' = 'true')::int dead
       from t_events where type = 'click' and at >= $1 and at < $2
        and (data->>'rage' = 'true' or data->>'dead' = 'true')
      group by 1, 2 order by rage desc, dead desc limit 20`,
    [r.from, r.to],
  );
}

/* ── Sources & audience ───────────────────────────────────────── */

export async function breakdown(r: Range, column: 'source' | 'ref_host' | 'utm_campaign' | 'country' | 'region' | 'city' | 'device' | 'browser' | 'os' | 'lang' | 'entry_page') {
  const where = column === 'region' || column === 'city' ? `and country = 'US'` : '';
  return q<{ key: string; sessions: number; visitors: number; conversions: number; avg_engaged: number }>(
    `select coalesce(${column}, '(none)') key, count(*)::int sessions, count(distinct vid)::int visitors,
            count(*) filter (where converted)::int conversions, avg(engaged_seconds)::float avg_engaged
       from t_sessions where started_at >= $1 and started_at < $2 ${where}
      group by 1 order by sessions desc limit 25`,
    [r.from, r.to],
  );
}

export async function viewports(r: Range) {
  return q<{ key: string; sessions: number }>(
    `select case when split_part(viewport,'x',1)::int < 480 then 'Phone (< 480px)'
                 when split_part(viewport,'x',1)::int < 1024 then 'Tablet / small (480–1023px)'
                 when split_part(viewport,'x',1)::int < 1440 then 'Laptop (1024–1439px)'
                 else 'Large (1440px +)' end key, count(*)::int sessions
       from t_sessions where started_at >= $1 and started_at < $2 and viewport ~ '^[0-9]+x[0-9]+$'
      group by 1 order by sessions desc`,
    [r.from, r.to],
  );
}

export async function whenTheyCome(r: Range) {
  return q<{ dow: number; hour: number; sessions: number }>(
    `select extract(isodow from started_at at time zone '${TZ}')::int as dow,
            extract(hour from started_at at time zone '${TZ}')::int as hour, count(*)::int sessions
       from t_sessions where started_at >= $1 and started_at < $2 group by 1, 2`,
    [r.from, r.to],
  );
}

/* ── Conversions ──────────────────────────────────────────────── */

export async function funnel(r: Range) {
  const [x] = await q(
    `with s as (select sid, pageviews, engaged_seconds, converted from t_sessions where started_at >= $1 and started_at < $2),
          ev as (select e.sid,
                   bool_or(e.type = 'page_view' and (e.page like '/services%' or e.page like '/work%' or e.page like '/pricing%'
                           or e.page like '/bail-bonds%' or e.page like '/demo%' or e.page like '/about%')) explored,
                   bool_or((e.type = 'page_view' and e.page like '/contact%')
                           or e.type in ('plan_select','software_select','chat_open','service_request','form_start')) intent
                   from t_events e join s using (sid) group by e.sid)
     select count(*)::int visits,
            count(*) filter (where s.pageviews >= 2 or s.engaged_seconds >= 30)::int engaged,
            count(*) filter (where ev.explored)::int explored,
            count(*) filter (where ev.intent or s.converted)::int intent,
            count(*) filter (where s.converted)::int converted
       from s left join ev using (sid)`,
    [r.from, r.to],
  );
  return {
    visits: num(x?.visits),
    engaged: num(x?.engaged),
    explored: num(x?.explored),
    intent: num(x?.intent),
    converted: num(x?.converted),
  };
}

export async function goals(r: Range) {
  return q<{ action: string; placement: string; actions: number; visitors: number }>(
    `select case
              when e.type = 'contact_click' then 'Contact: ' || coalesce(e.data->>'channel','?')
              when e.type = 'click' then 'Click: ' || (e.data->>'kind')
              when e.type = 'lead_form' then 'Contact form sent'
              else replace(e.type, '_', ' ') end action,
            coalesce(e.data->>'placement', e.page) placement, count(*)::int actions, count(distinct e.vid)::int visitors
       from t_events e where ${GOAL_SQL} and e.at >= $1 and e.at < $2
      group by 1, 2 order by actions desc limit 40`,
    [r.from, r.to],
  );
}

export async function intentSignals(r: Range) {
  return q<{ type: string; detail: string; n: number; visitors: number }>(
    `select type, coalesce(data->>'plan', data->>'product', data->>'billing', data->>'placement', data->>'video',
                           case when type = 'video_progress' then (data->>'percent') || '%' end, '') detail,
            count(*)::int n, count(distinct vid)::int visitors
       from t_events where at >= $1 and at < $2
        and type in ('plan_select','software_select','pricing_billing','chat_open','chat_message','video_open','video_play',
                     'video_progress','video_complete','work_filter','copy','product_order','service_request')
      group by 1, 2 order by n desc limit 40`,
    [r.from, r.to],
  );
}

export async function forms(r: Range) {
  const summary = await q<{ form: string; page: string; starts: number; submits: number; abandons: number }>(
    `select data->>'form' form, min(page) page,
            count(*) filter (where type = 'form_start')::int starts,
            count(*) filter (where type = 'form_submit')::int submits,
            count(*) filter (where type = 'form_abandon')::int abandons
       from t_events where type in ('form_start','form_submit','form_abandon') and at >= $1 and at < $2
      group by 1 order by starts desc limit 15`,
    [r.from, r.to],
  );
  const fields = await q<{ form: string; field: string; done: number }>(
    `select data->>'form' form, data->>'field' field, count(distinct sid)::int done
       from t_events where type = 'field_done' and at >= $1 and at < $2
      group by 1, 2 order by 1, min(at)`,
    [r.from, r.to],
  );
  const lastField = await q<{ form: string; field: string; n: number }>(
    `select data->>'form' form, coalesce(data->>'last_field','(before any field)') field, count(*)::int n
       from t_events where type = 'form_abandon' and at >= $1 and at < $2 group by 1, 2 order by n desc limit 15`,
    [r.from, r.to],
  );
  return { summary, fields, lastField };
}

/* ── Quality ──────────────────────────────────────────────────── */

export async function speed(r: Range) {
  return q<{ page: string; n: number; lcp: number; ttfb: number; load: number; cls: number }>(
    `select page, count(*)::int n,
            percentile_cont(0.75) within group (order by (data->>'lcp_ms')::numeric)::float lcp,
            percentile_cont(0.75) within group (order by (data->>'ttfb_ms')::numeric)::float ttfb,
            percentile_cont(0.75) within group (order by (data->>'load_ms')::numeric)::float load,
            percentile_cont(0.75) within group (order by (data->>'cls')::numeric)::float cls
       from t_events where type = 'perf' and at >= $1 and at < $2 group by page order by n desc limit 20`,
    [r.from, r.to],
  );
}

export async function errors(r: Range) {
  return q<{ message: string; page: string; n: number; visitors: number; last: string }>(
    `select data->>'message' message, min(page) page, count(*)::int n, count(distinct vid)::int visitors, max(at) last
       from t_events where type = 'js_error' and at >= $1 and at < $2 group by 1 order by n desc limit 15`,
    [r.from, r.to],
  );
}

export async function copies(r: Range) {
  return q<{ text: string; n: number }>(
    `select data->>'text' text, count(*)::int n from t_events where type = 'copy' and at >= $1 and at < $2
      group by 1 order by n desc limit 15`,
    [r.from, r.to],
  );
}

/* ── Visitors ─────────────────────────────────────────────────── */

export interface SessionRow {
  sid: string; vid: string; rid: string | null; started_at: string; last_at: string;
  entry_page: string | null; referrer: string | null; ref_host: string | null; source: string;
  utm_source: string | null; utm_medium: string | null; utm_campaign: string | null;
  country: string | null; region: string | null; city: string | null;
  device: string; browser: string; os: string; screen: string | null; viewport: string | null;
  lang: string | null; tz: string | null; is_returning: boolean;
  name: string | null; email: string | null; phone: string | null;
  pageviews: number; events: number; engaged_seconds: number; converted: boolean; visits?: number;
}

export async function sessionsList(r: Range, filter: 'all' | 'converted' | 'identified' | 'campaign') {
  const where = {
    all: '',
    converted: 'and s.converted',
    identified: 'and (s.email is not null or s.phone is not null or s.name is not null)',
    campaign: 'and s.rid is not null',
  }[filter];
  return q<SessionRow>(
    `select s.*, (select count(*)::int from t_sessions o where o.vid = s.vid) visits
       from t_sessions s where s.started_at >= $1 and s.started_at < $2 ${where}
      order by s.started_at desc limit 150`,
    [r.from, r.to],
  );
}

export async function session(sid: string) {
  const [s] = await q<SessionRow>(`select * from t_sessions where sid = $1`, [sid]);
  if (!s) return null;
  const events = await q<{ at: string; type: string; site: string | null; page: string | null; data: Record<string, unknown> }>(
    `select at, type, site, page, data from t_events where sid = $1 order by at, id limit 2000`,
    [sid],
  );
  const others = await q<SessionRow>(
    `select * from t_sessions where vid = $1 and sid <> $2 order by started_at desc limit 30`,
    [s.vid, sid],
  );
  return { s, events, others };
}
