import 'server-only';
import { neon, neonConfig } from '@neondatabase/serverless';

// Local testing only: point the driver at a local SQL-over-HTTP endpoint.
if (process.env.NEON_FETCH_ENDPOINT) neonConfig.fetchEndpoint = process.env.NEON_FETCH_ENDPOINT;

/**
 * Visitor analytics storage: Neon Postgres (DATABASE_URL, set by the Vercel
 * Marketplace integration). Two tables, created on first use:
 *   t_sessions  one row per visit, upserted as its batches arrive
 *   t_events    every event the tracker sends (public/demos/_shared/trace-track.js)
 * Without DATABASE_URL nothing is stored and the dashboard says so.
 */

export function hasDb(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

let client: ReturnType<typeof neon> | null = null;
export function db() {
  if (!client) client = neon(process.env.DATABASE_URL!);
  return client;
}

let ready: Promise<void> | null = null;
export function ensureSchema(): Promise<void> {
  if (!ready) {
    const sql = db();
    ready = sql
      .transaction([
        sql`create table if not exists t_sessions (
          sid text primary key,
          vid text not null,
          rid text,
          started_at timestamptz not null,
          last_at timestamptz not null,
          landing text,
          entry_page text,
          referrer text,
          ref_host text,
          source text,
          utm_source text,
          utm_medium text,
          utm_campaign text,
          utm jsonb,
          country text,
          region text,
          city text,
          device text,
          browser text,
          os text,
          screen text,
          viewport text,
          lang text,
          tz text,
          is_returning boolean not null default false,
          name text,
          email text,
          phone text,
          pageviews int not null default 0,
          events int not null default 0,
          engaged_seconds int not null default 0,
          converted boolean not null default false
        )`,
        sql`create index if not exists t_sessions_started on t_sessions (started_at)`,
        sql`create index if not exists t_sessions_vid on t_sessions (vid)`,
        sql`create table if not exists t_events (
          id bigserial primary key,
          sid text not null,
          vid text not null,
          at timestamptz not null,
          type text not null,
          site text,
          page text,
          data jsonb not null default '{}'::jsonb
        )`,
        sql`create index if not exists t_events_at on t_events (at)`,
        sql`create index if not exists t_events_sid on t_events (sid, at)`,
        sql`create index if not exists t_events_type_at on t_events (type, at)`,
        sql`create index if not exists t_events_page on t_events (page, type)`,
      ])
      .then(() => undefined)
      .catch((error) => {
        ready = null;
        throw error;
      });
  }
  return ready;
}
