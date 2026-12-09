import Link from 'next/link';
import {
  breakdown,
  clickPoints,
  clickTargets,
  copies,
  errors,
  forms,
  frustration,
  funnel,
  goals,
  intentSignals,
  kpis,
  pageList,
  pages,
  scrollReach,
  sections,
  series,
  sessionsList,
  speed,
  viewports,
  whenTheyCome,
  type Range,
  type SessionRow,
} from '@/lib/analytics/queries';
import { cn } from '@/lib/cn';
import { BarList, Empty, Funnel, HeatGrid, Kpi, Panel, Table, TimeBars } from './charts';
import { ClickMap } from './ClickMap';
import { ago, dur, n, pct, place, ratio, when } from './format';
import { hrefWith, type Params } from './Shell';

type LiveRow = Awaited<ReturnType<typeof import('@/lib/analytics/queries').live>>[number];
interface TabProps {
  range: Range;
  params: Params;
  liveNow: LiveRow[];
}

const grid2 = 'grid gap-6 lg:grid-cols-2';
const pageHref = (params: Params, page: string) => hrefWith({ r: params.r }, { tab: 'behavior', page });
const sessionHref = (sid: string) => `/admin/session/${encodeURIComponent(sid)}`;

/* ── Overview ─────────────────────────────────────────────────── */

export async function OverviewTab({ range, params, liveNow }: TabProps) {
  const [{ now, prev }, rows, top, src, f, heat] = await Promise.all([
    kpis(range),
    series(range),
    pages(range),
    breakdown(range, 'source'),
    funnel(range),
    whenTheyCome(range),
  ]);
  const conv = ratio(now.conversions, now.sessions);
  return (
    <>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi label="Visitors" value={n(now.visitors)} now={now.visitors} prev={prev.visitors} note={`${n(now.newVisitors)} new`} />
        <Kpi label="Visits" value={n(now.sessions)} now={now.sessions} prev={prev.sessions} />
        <Kpi label="Page views" value={n(now.pageviews)} now={now.pageviews} prev={prev.pageviews} note={`${(now.pageviews / Math.max(1, now.sessions)).toFixed(1)} per visit`} />
        <Kpi label="Avg. engaged time" value={dur(now.avgEngaged)} now={now.avgEngaged} prev={prev.avgEngaged} note="per visit, tab in front" />
        <Kpi label="Bounce rate" value={pct(now.bounce)} now={now.bounce} prev={prev.bounce} invert note="1 page, under 10s" />
        <Kpi label="Reached out" value={n(now.conversions)} now={now.conversions} prev={prev.conversions} note={`${pct(conv, 1)} of visits`} />
        <Kpi label="Identified people" value={n(now.identified)} now={now.identified} prev={prev.identified} note="left a name, email or phone" />
        <Kpi label="On the site now" value={n(liveNow.length)} now={0} prev={0} note="active in the last 5 min" />
      </div>

      <Panel title="Visitors over time" hint="Hover a column for visits and how many reached out. Eastern time.">
        <TimeBars rows={rows} unit={range.unit} />
      </Panel>

      <div className={grid2}>
        <Panel title="Top pages" hint="Views. Click a page to see its clicks, scroll and sections." action={<Link className="label text-link" href={hrefWith(params, { tab: 'pages' })}>All pages →</Link>}>
          <BarList items={top.slice(0, 10).map((p) => ({ key: p.page, value: p.views, href: pageHref(params, p.page), extra: dur(p.avg_time) }))} />
        </Panel>
        <Panel title="Where visits come from" hint="Visits by channel; the % reached out." action={<Link className="label text-link" href={hrefWith(params, { tab: 'sources' })}>Sources →</Link>}>
          <BarList items={src.map((s) => ({ key: s.key, value: s.sessions, extra: pct(ratio(s.conversions, s.sessions), 1) }))} />
        </Panel>
      </div>

      <div className={grid2}>
        <Panel title="From visit to contact" hint="How far visits get toward talking to you.">
          <FunnelSteps f={f} />
        </Panel>
        <Panel title="When they come" hint="Visits by day and hour, Eastern time. Darker is busier.">
          {heat.length ? <HeatGrid cells={heat} /> : <Empty />}
        </Panel>
      </div>
    </>
  );
}

function FunnelSteps({ f }: { f: Awaited<ReturnType<typeof funnel>> }) {
  return (
    <Funnel
      steps={[
        { label: 'Visited', hint: 'any page', value: f.visits },
        { label: 'Engaged', hint: '2+ pages or 30s+', value: f.engaged },
        { label: 'Explored the offer', hint: 'services, work, pricing, demos, about', value: f.explored },
        { label: 'Showed intent', hint: 'contact page, a plan, the chat, a form', value: f.intent },
        { label: 'Reached out', hint: 'booked, emailed, called, sent a form', value: f.converted },
      ]}
    />
  );
}

/* ── Pages ────────────────────────────────────────────────────── */

export async function PagesTab({ range, params }: TabProps) {
  const rows = await pages(range);
  return (
    <Panel
      title="Every page"
      hint="Entries: visits that started here. Bounce: of those, left after one page in under 10s. Exit: the last page of a visit. Reached out: visits that contacted you from this page."
    >
      <Table
        head={['Page', 'Views', 'Visitors', 'Avg. time', 'Avg. scroll', 'Entries', 'Bounce', 'Exit rate', 'Reached out']}
        numeric={[1, 2, 3, 4, 5, 6, 7, 8]}
        rows={rows.map((p) => [
          <Link key="p" href={pageHref(params, p.page)} className="font-mono text-link hover:underline">
            {p.page}
          </Link>,
          n(p.views),
          n(p.visitors),
          dur(p.avg_time),
          `${Math.round(p.avg_scroll)}%`,
          n(p.entries),
          p.entries ? pct(ratio(p.bounces, p.entries)) : '—',
          pct(ratio(p.exits, p.views)),
          n(p.conversions),
        ])}
      />
    </Panel>
  );
}

/* ── Clicks & scroll ──────────────────────────────────────────── */

export async function BehaviorTab({ range, params }: TabProps) {
  const list = await pageList(range);
  const page = params.page ?? list[0]?.page ?? '/';
  const mobile = params.dev === 'mobile';
  const [points, targets, reach, secs, frust] = await Promise.all([
    clickPoints(range, page, mobile),
    clickTargets(range, page),
    scrollReach(range, page),
    sections(range, page),
    frustration(range),
  ]);
  const base = Math.max(1, reach.base);
  const reachMap = new Map(reach.rows.map((r) => [r.percent, r.sessions]));

  return (
    <>
      <form method="get" action="/admin" className="flex flex-wrap items-end gap-3">
        <input type="hidden" name="tab" value="behavior" />
        {params.r ? <input type="hidden" name="r" value={params.r} /> : null}
        {params.dev ? <input type="hidden" name="dev" value={params.dev} /> : null}
        <label className="flex flex-col gap-1">
          <span className="label text-ink-muted">Page</span>
          <select
            name="page"
            defaultValue={page}
            className="h-10 min-w-[260px] rounded-sm border border-line-strong bg-surface-raised px-3 font-mono text-ink"
          >
            {[...new Set([page, ...list.map((p) => p.page)])].map((p) => (
              <option key={p} value={p}>
                {p} {list.find((x) => x.page === p) ? `(${list.find((x) => x.page === p)!.views} views)` : ''}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="label h-10 rounded-sm border border-line-strong px-4 text-ink hover:border-ink">
          Show
        </button>
        <span className="flex-1" />
        <div className="flex gap-1" role="group" aria-label="Device">
          {(['desktop', 'mobile'] as const).map((d) => (
            <Link
              key={d}
              href={hrefWith(params, { tab: 'behavior', page, dev: d === 'desktop' ? undefined : d })}
              aria-current={(d === 'mobile') === mobile ? 'true' : undefined}
              className="label rounded-sm border border-line px-3 py-2 text-ink-muted aria-[current]:border-ink aria-[current]:text-ink"
            >
              {d === 'desktop' ? 'Desktop' : 'Phone'}
            </Link>
          ))}
        </div>
      </form>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Panel title={`Click map · ${page}`} hint="Every click on this page, where it landed.">
          <ClickMap page={page} points={points} mobile={mobile} />
        </Panel>
        <div className="flex min-w-0 flex-col gap-6">
          <Panel title="How far down they scroll" hint={`Of ${n(reach.base)} visits that opened this page, how many reached each depth.`}>
            <BarList
              max={base}
              items={[25, 50, 75, 90, 100].map((p) => ({
                key: String(p),
                label: p === 100 ? 'The very bottom' : `${p}% of the page`,
                value: reachMap.get(p) ?? 0,
                display: pct(ratio(reachMap.get(p) ?? 0, base)),
                extra: n(reachMap.get(p) ?? 0),
              }))}
            />
          </Panel>
          <Panel title="Sections: seen and read" hint="In page order. % of visits that saw the section, and the average seconds it was on screen.">
            <BarList
              max={base}
              items={secs.map((s) => ({
                key: s.section,
                value: s.sessions,
                display: pct(ratio(s.sessions, base)),
                extra: dur(s.avg_seconds),
                title: `${s.sessions} visits saw it · ${dur(s.total_seconds)} total`,
              }))}
            />
          </Panel>
        </div>
      </div>

      <div className={grid2}>
        <Panel title="What they click on this page">
          <Table
            head={['Element', 'Type', 'Clicks', 'People', 'Rage', 'Dead']}
            numeric={[2, 3, 4, 5]}
            rows={targets.map((t) => [
              <span key="l" title={t.href ?? undefined}>{t.label}</span>,
              <span key="k" className="text-ink-muted">{t.kind}</span>,
              n(t.clicks),
              n(t.visitors),
              t.rage ? <span className="text-danger">{t.rage}</span> : '0',
              t.dead ? <span className="text-danger">{t.dead}</span> : '0',
            ])}
          />
        </Panel>
        <Panel title="Frustration, whole site" hint="Rage clicks: 3+ fast clicks in one spot. Dead clicks: on text or images that do nothing. Both point at something people expect to work.">
          <Table
            head={['Page', 'Where', 'Rage', 'Dead']}
            numeric={[2, 3]}
            rows={frust.map((f) => [
              <Link key="p" href={pageHref(params, f.page)} className="font-mono text-link hover:underline">{f.page}</Link>,
              f.label,
              n(f.rage),
              n(f.dead),
            ])}
          />
        </Panel>
      </div>
    </>
  );
}

/* ── Sources ──────────────────────────────────────────────────── */

function SourceTable({ rows }: { rows: Awaited<ReturnType<typeof breakdown>> }) {
  return (
    <Table
      head={['', 'Visits', 'Visitors', 'Avg. time', 'Reached out', 'Rate']}
      numeric={[1, 2, 3, 4, 5]}
      rows={rows.map((r) => [r.key, n(r.sessions), n(r.visitors), dur(r.avg_engaged), n(r.conversions), pct(ratio(r.conversions, r.sessions), 1)])}
    />
  );
}

export async function SourcesTab({ range, params }: TabProps) {
  const [channel, hosts, campaigns, entries] = await Promise.all([
    breakdown(range, 'source'),
    breakdown(range, 'ref_host'),
    breakdown(range, 'utm_campaign'),
    breakdown(range, 'entry_page'),
  ]);
  return (
    <>
      <div className={grid2}>
        <Panel title="Channels" hint="Search, social, AI assistants (ChatGPT, Perplexity…), email campaign links (?rid=), paid ads, referrals, direct.">
          <SourceTable rows={channel} />
        </Panel>
        <Panel title="Referring sites" hint="The site the visitor clicked through from.">
          <SourceTable rows={hosts} />
        </Panel>
      </div>
      <div className={grid2}>
        <Panel title="Campaigns" hint="From utm_campaign on your links.">
          <SourceTable rows={campaigns} />
        </Panel>
        <Panel title="Landing pages" hint="The first page of each visit.">
          <Table
            head={['Page', 'Visits', 'Avg. time', 'Reached out', 'Rate']}
            numeric={[1, 2, 3, 4]}
            rows={entries.map((r) => [
              <Link key="p" href={pageHref(params, r.key)} className="font-mono text-link hover:underline">{r.key}</Link>,
              n(r.sessions),
              dur(r.avg_engaged),
              n(r.conversions),
              pct(ratio(r.conversions, r.sessions), 1),
            ])}
          />
        </Panel>
      </div>
    </>
  );
}

/* ── Audience ─────────────────────────────────────────────────── */

export async function AudienceTab({ range }: TabProps) {
  const [countries, states, cities, devices, browsers, oses, langs, vps, heat, k] = await Promise.all([
    breakdown(range, 'country'),
    breakdown(range, 'region'),
    breakdown(range, 'city'),
    breakdown(range, 'device'),
    breakdown(range, 'browser'),
    breakdown(range, 'os'),
    breakdown(range, 'lang'),
    viewports(range),
    whenTheyCome(range),
    kpis(range),
  ]);
  const list = (rows: Awaited<ReturnType<typeof breakdown>>) =>
    rows.map((r) => ({ key: r.key, value: r.sessions, extra: pct(ratio(r.conversions, r.sessions), 1) }));
  const returning = k.now.visitors - k.now.newVisitors;
  return (
    <>
      <div className="grid gap-6 lg:grid-cols-3">
        <Panel title="Countries" hint="Visits · % reached out">
          <BarList items={list(countries)} />
        </Panel>
        <Panel title="US states" hint="Visits · % reached out">
          <BarList items={list(states)} />
        </Panel>
        <Panel title="US cities" hint="Visits · % reached out">
          <BarList items={list(cities)} />
        </Panel>
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <Panel title="Devices">
          <BarList items={list(devices)} />
        </Panel>
        <Panel title="Screen sizes" hint="The browser window, not the device.">
          <BarList items={vps.map((v) => ({ key: v.key, value: v.sessions }))} />
        </Panel>
        <Panel title="New and returning" hint="Visitors in this period.">
          <BarList
            items={[
              { key: 'New visitors', value: k.now.newVisitors },
              { key: 'Came back', value: Math.max(0, returning) },
            ]}
          />
        </Panel>
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <Panel title="Browsers">
          <BarList items={list(browsers)} />
        </Panel>
        <Panel title="Operating systems">
          <BarList items={list(oses)} />
        </Panel>
        <Panel title="Languages">
          <BarList items={list(langs)} />
        </Panel>
      </div>
      <Panel title="When they come" hint="Visits by day and hour, Eastern time.">
        {heat.length ? <HeatGrid cells={heat} /> : <Empty />}
      </Panel>
    </>
  );
}

/* ── Conversions ──────────────────────────────────────────────── */

export async function ConversionsTab({ range }: TabProps) {
  const [f, g, intent, fm, leads] = await Promise.all([funnel(range), goals(range), intentSignals(range), forms(range), sessionsList(range, 'identified')]);
  const fieldsByForm = new Map<string, { field: string; done: number }[]>();
  for (const x of fm.fields) fieldsByForm.set(x.form, [...(fieldsByForm.get(x.form) ?? []), x]);
  return (
    <>
      <div className={grid2}>
        <Panel title="From visit to contact">
          <FunnelSteps f={f} />
        </Panel>
        <Panel title="How they reached out" hint="Every contact action, and the button or page it came from.">
          <Table
            head={['Action', 'From', 'Times', 'People']}
            numeric={[2, 3]}
            rows={g.map((x) => [x.action, <span key="p" className="font-mono text-ink-muted">{x.placement}</span>, n(x.actions), n(x.visitors)])}
          />
        </Panel>
      </div>
      <div className={grid2}>
        <Panel title="Buying signals" hint="Plans picked, billing toggled, chat opened, videos watched, what they copied.">
          <Table
            head={['Signal', 'Detail', 'Times', 'People']}
            numeric={[2, 3]}
            rows={intent.map((x) => [x.type.replace(/_/g, ' '), x.detail, n(x.n), n(x.visitors)])}
          />
        </Panel>
        <Panel title="Forms" hint="Started, sent, and left half-way. Field values are never recorded, only that a field was filled.">
          <Table
            head={['Form', 'Started', 'Sent', 'Abandoned', 'Completion']}
            numeric={[1, 2, 3, 4]}
            rows={fm.summary.map((x) => [
              <span key="f">
                {x.form} <span className="font-mono text-ink-faint">{x.page}</span>
              </span>,
              n(x.starts),
              n(x.submits),
              n(x.abandons),
              pct(ratio(x.submits, x.starts)),
            ])}
          />
          {fm.lastField.length ? (
            <>
              <h3 className="label m-0 mt-2 text-ink">Where they gave up (last field touched)</h3>
              <BarList items={fm.lastField.map((x) => ({ key: `${x.form}|${x.field}`, label: `${x.form} → ${x.field}`, value: x.n }))} />
            </>
          ) : null}
          {[...fieldsByForm.entries()].slice(0, 3).map(([form, rows]) => (
            <div key={form} className="flex flex-col gap-2">
              <h3 className="label m-0 mt-2 text-ink">Fields completed · {form}</h3>
              <BarList items={rows.map((x) => ({ key: x.field, value: x.done }))} />
            </div>
          ))}
        </Panel>
      </div>
      <Panel title="People who left their details" hint="From the contact form, a demo or a callback request. Open one to see everything they did.">
        <SessionTable rows={leads} />
      </Panel>
    </>
  );
}

/* ── Visitors ─────────────────────────────────────────────────── */

export async function VisitorsTab({ range, params, liveNow }: TabProps) {
  const filter = (['all', 'converted', 'identified', 'campaign'] as const).find((f) => f === params.f) ?? 'all';
  const rows = await sessionsList(range, filter);
  const labels = { all: 'All visits', converted: 'Reached out', identified: 'Left their details', campaign: 'From email campaign' };
  return (
    <>
      <Panel title="On the site right now" hint="Active in the last 5 minutes.">
        {liveNow.length ? (
          <Table
            head={['Who', 'Now on', 'From', 'Device', 'Last action']}
            rows={liveNow.map((l) => [
              <Link key="w" href={sessionHref(l.sid)} className="text-link hover:underline">
                {l.name ?? l.rid ?? `Visitor ${l.vid.slice(-5)}`}
              </Link>,
              <span key="p" className="font-mono">{l.page}</span>,
              `${[l.city, l.country].filter(Boolean).join(', ') || '—'} · ${l.source}`,
              l.device,
              ago(l.last_at),
            ])}
          />
        ) : (
          <Empty>Nobody on the site right now.</Empty>
        )}
      </Panel>
      <Panel
        title="Visits"
        hint="Newest first, up to 150. Open one for the full timeline: every page, scroll, click and form step."
        action={
          <div className="flex flex-wrap gap-1">
            {(Object.keys(labels) as (keyof typeof labels)[]).map((k) => (
              <Link
                key={k}
                href={hrefWith(params, { tab: 'visitors', f: k === 'all' ? undefined : k })}
                aria-current={k === filter ? 'true' : undefined}
                className="label rounded-sm border border-line px-2 py-1 text-ink-muted aria-[current]:border-ink aria-[current]:text-ink"
              >
                {labels[k]}
              </Link>
            ))}
          </div>
        }
      >
        <SessionTable rows={rows} />
      </Panel>
    </>
  );
}

export function SessionTable({ rows }: { rows: SessionRow[] }) {
  return (
    <Table
      head={['When', 'Who', 'Where', 'From', 'Device', 'Entry page', 'Pages', 'Time', 'Outcome']}
      numeric={[6, 7]}
      rows={rows.map((s) => [
        <Link key="t" href={sessionHref(s.sid)} className="whitespace-nowrap text-link hover:underline">
          {when(s.started_at)}
        </Link>,
        <span key="w">
          {s.name ?? s.email ?? (s.rid ? `Campaign ${s.rid}` : `Visitor ${s.vid.slice(-5)}`)}
          {(s.visits ?? 1) > 1 ? <span className="text-ink-faint"> · visit {s.visits}</span> : null}
        </span>,
        place(s),
        <span key="f">
          {s.source}
          {s.ref_host ? <span className="text-ink-faint"> · {s.ref_host}</span> : null}
        </span>,
        `${s.device} · ${s.browser}`,
        <span key="e" className="font-mono">{s.entry_page ?? '—'}</span>,
        n(s.pageviews),
        dur(s.engaged_seconds),
        s.converted ? (
          <span key="o" className="label inline-flex items-center gap-1 text-ink">
            <span aria-hidden className="size-2 rotate-45 bg-nuqta" /> Reached out
          </span>
        ) : (
          <span key="o" className="text-ink-faint">Browsed</span>
        ),
      ])}
    />
  );
}

/* ── Speed & errors ───────────────────────────────────────────── */

export async function QualityTab({ range, params }: TabProps) {
  const [sp, errs, cps, all] = await Promise.all([speed(range), errors(range), copies(range), clickTargets(range, null)]);
  const rate = (v: number, good: number, poor: number) => (v <= good ? 'Good' : v <= poor ? 'Needs work' : 'Poor');
  return (
    <>
      <Panel title="Speed real visitors felt" hint="75th percentile per page: 3 in 4 visits were this fast or faster. LCP (main content shown) under 2.5s is good.">
        <Table
          head={['Page', 'Visits', 'LCP', 'Server (TTFB)', 'Fully loaded', 'Layout shift', 'Verdict']}
          numeric={[1, 2, 3, 4, 5]}
          rows={sp.map((s) => {
            const v = rate(s.lcp, 2500, 4000);
            return [
              <span key="p" className="font-mono">{s.page}</span>,
              n(s.n),
              `${(s.lcp / 1000).toFixed(2)}s`,
              `${Math.round(s.ttfb)}ms`,
              `${(s.load / 1000).toFixed(2)}s`,
              s.cls.toFixed(3),
              <span key="v" className={cn(v === 'Good' ? 'text-success' : v === 'Poor' ? 'text-danger' : 'text-warning')}>{v}</span>,
            ];
          })}
        />
      </Panel>
      <div className={grid2}>
        <Panel title="Errors visitors hit" hint="JavaScript errors in their browser. Anything here may have broken something for them.">
          <Table
            head={['Error', 'Page', 'Times', 'People', 'Last']}
            numeric={[2, 3]}
            rows={errs.map((e) => [e.message, <span key="p" className="font-mono">{e.page}</span>, n(e.n), n(e.visitors), ago(e.last)])}
          />
        </Panel>
        <Panel title="What they copied" hint="Text people selected and copied: often an email, a phone number or a price.">
          <BarList items={cps.map((c) => ({ key: c.text, value: c.n }))} />
        </Panel>
      </div>
      <Panel title="Most clicked, whole site">
        <Table
          head={['Element', 'Type', 'Page', 'Clicks', 'People']}
          numeric={[3, 4]}
          rows={all.map((t) => [
            t.label,
            <span key="k" className="text-ink-muted">{t.kind}</span>,
            <Link key="p" href={pageHref(params, t.page)} className="font-mono text-link hover:underline">{t.page}</Link>,
            n(t.clicks),
            n(t.visitors),
          ])}
        />
      </Panel>
    </>
  );
}
