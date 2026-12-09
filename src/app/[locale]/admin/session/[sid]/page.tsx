import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { Panel, Table } from '@/components/admin/charts';
import { dur, n, place, when } from '@/components/admin/format';
import { Shell } from '@/components/admin/Shell';
import { SessionTable } from '@/components/admin/tabs';
import { isAdmin } from '@/lib/analytics/auth';
import { hasDb } from '@/lib/analytics/db';
import { session } from '@/lib/analytics/queries';

const QUIET = new Set(['tab_hidden', 'tab_visible', 'perf']);

/** One event as a sentence. */
function describe(type: string, d: Record<string, unknown>): string {
  const s = (k: string) => (d[k] === undefined || d[k] === null ? '' : String(d[k]));
  switch (type) {
    case 'session_start':
      return `Arrived${s('referrer') ? ` from ${s('referrer')}` : ' directly'}${d.returning ? ' (has been here before)' : ''}`;
    case 'page_view':
      return `Opened “${s('title')}”`;
    case 'page_leave':
      return `Left the page after ${dur(Number(d.active_seconds) || 0)} active, scrolled ${s('max_scroll')}%`;
    case 'scroll_depth':
      return `Scrolled to ${s('percent')}%`;
    case 'section':
      return `Section “${s('section')}” on screen for ${dur(Number(d.seconds) || 0)}`;
    case 'click':
      return `${d.rage ? 'Rage-clicked' : d.dead ? 'Clicked (nothing happened)' : 'Clicked'} ${s('kind') === 'none' ? '' : `${s('kind')} `}“${s('label') || s('sel')}”${s('href') ? ` → ${s('href')}` : ''}`;
    case 'contact_click':
      return `Contact: ${s('channel')} (from ${s('placement')})`;
    case 'lead_form':
      return `Contact form ${s('result') === 'success' ? 'sent' : 'failed'}`;
    case 'form_start':
      return `Started form “${s('form')}”`;
    case 'field_done':
      return `Filled “${s('field')}”`;
    case 'form_submit':
      return `Submitted “${s('form')}”`;
    case 'form_abandon':
      return `Abandoned “${s('form')}” after ${s('fields_done')} field(s), last: ${s('last_field') || '—'}`;
    case 'identify':
      return `Identified: ${[s('name'), s('email'), s('phone')].filter(Boolean).join(' · ')}`;
    case 'copy':
      return `Copied “${s('text')}”`;
    case 'js_error':
      return `Error: ${s('message')}`;
    case 'video_progress':
      return `Watched ${s('percent')}% of the video`;
    default:
      return `${type.replace(/_/g, ' ')}${Object.keys(d).length ? `: ${Object.entries(d).map(([k, v]) => `${k} ${v}`).join(', ')}` : ''}`;
  }
}

export default async function SessionPage({
  params,
  searchParams,
}: {
  params: Promise<{ sid: string }>;
  searchParams: Promise<{ all?: string }>;
}) {
  if (!(await isAdmin())) redirect('/admin');
  if (!hasDb()) redirect('/admin');
  const { sid } = await params;
  const { all } = await searchParams;
  const data = await session(decodeURIComponent(sid));
  if (!data) notFound();
  const { s, events, others } = data;
  const shown = all ? events : events.filter((e) => !QUIET.has(e.type));
  const clarity = process.env.NEXT_PUBLIC_CLARITY_ID;

  const facts: [string, React.ReactNode][] = [
    ['Who', s.name ?? s.email ?? `Visitor ${s.vid.slice(-5)}`],
    ['Email / phone', [s.email, s.phone].filter(Boolean).join(' · ') || '—'],
    ['Campaign recipient', s.rid ?? '—'],
    ['Where', place(s)],
    ['Came from', `${s.source}${s.ref_host ? ` · ${s.ref_host}` : ''}${s.utm_campaign ? ` · ${s.utm_campaign}` : ''}`],
    ['Device', `${s.device} · ${s.os} · ${s.browser}`],
    ['Screen / window', `${s.screen ?? '—'} / ${s.viewport ?? '—'}`],
    ['Language / timezone', `${s.lang ?? '—'} / ${s.tz ?? '—'}`],
    ['Started', when(s.started_at)],
    ['Pages · engaged time', `${n(s.pageviews)} · ${dur(s.engaged_seconds)}`],
    ['Visits by this person', n(others.length + 1)],
    ['Outcome', s.converted ? 'Reached out' : 'Browsed'],
  ];

  return (
    <Shell params={{}} tab={null} range="7d">
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/admin?tab=visitors" className="label text-link">
          ← Visitors
        </Link>
        <span className="flex-1" />
        {clarity ? (
          <a
            href={`https://clarity.microsoft.com/projects/view/${clarity}/impressions`}
            target="_blank"
            rel="noopener"
            className="label rounded-sm border border-line-strong px-3 py-2 text-ink hover:border-ink"
            title={`In Clarity, filter Recordings by Custom user ID = ${s.vid}`}
          >
            Watch in Clarity (user ID {s.vid}) ↗
          </a>
        ) : null}
      </div>

      <Panel title="Visit">
        <dl className="m-0 grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-4">
          {facts.map(([k, v]) => (
            <div key={k} className="flex min-w-0 flex-col gap-1">
              <dt className="label text-ink-muted">{k}</dt>
              <dd className="body-sm m-0 break-words text-ink">{v}</dd>
            </div>
          ))}
        </dl>
      </Panel>

      <Panel
        title="Everything they did"
        hint={`${shown.length} of ${events.length} events, in order. Eastern time.`}
        action={
          <Link href={all ? '?' : '?all=1'} className="label text-link">
            {all ? 'Hide tab switches and speed' : 'Show every event'}
          </Link>
        }
      >
        <Table
          head={['Time', 'Page', 'What happened']}
          rows={shown.map((e) => [
            <span key="t" className="whitespace-nowrap font-mono text-ink-muted">
              {when(e.at, false)}
            </span>,
            <span key="p" className="font-mono">{e.page}</span>,
            <span key="w" className={e.type === 'page_view' ? 'font-medium text-ink' : e.type === 'js_error' ? 'text-danger' : undefined}>
              {describe(e.type, e.data ?? {})}
            </span>,
          ])}
        />
      </Panel>

      {others.length ? (
        <Panel title="Their other visits">
          <SessionTable rows={others} />
        </Panel>
      ) : null}
    </Shell>
  );
}
