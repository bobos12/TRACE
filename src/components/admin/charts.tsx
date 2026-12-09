import Link from 'next/link';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { bucketLabel, n } from './format';

/* Dashboard building blocks. One series each, in the brand accent; values and
   labels stay in the text inks; every mark has a hover read-out. */

export function Panel({
  title,
  hint,
  action,
  className,
  children,
}: {
  title: string;
  hint?: ReactNode;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={cn('flex min-w-0 flex-col gap-4 rounded-md border border-line bg-surface-raised p-5 md:p-6', className)}>
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 className="heading-3 m-0">{title}</h2>
          {hint ? <p className="body-sm m-0 text-ink-muted">{hint}</p> : null}
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}

export function Empty({ children = 'No data in this period yet.' }: { children?: ReactNode }) {
  return <p className="body-sm m-0 py-6 text-center text-ink-faint">{children}</p>;
}

export function Kpi({
  label,
  value,
  now,
  prev,
  invert = false,
  note,
}: {
  label: string;
  value: string;
  now: number;
  prev: number;
  /** For "lower is better" figures, such as bounce rate. */
  invert?: boolean;
  note?: string;
}) {
  const change = prev > 0 ? (now - prev) / prev : null;
  const good = change === null ? null : invert ? change < 0 : change > 0;
  return (
    <div className="flex min-w-0 flex-col gap-2 rounded-md border border-line bg-surface-raised p-5">
      <p className="eyebrow m-0 text-ink-muted">{label}</p>
      <p className="heading-1 m-0 font-mono tabular-nums">{value}</p>
      <p className="body-sm m-0 text-ink-muted">
        {change === null ? null : Math.abs(change) < 0.005 ? (
          <span>Same as previous period · </span>
        ) : (
          <span className={good ? 'text-success' : 'text-danger'} title="vs the previous period of the same length">
            {change > 0 ? '▲' : '▼'} {Math.abs(change * 100).toFixed(0)}% ·{' '}
          </span>
        )}
        <span className="text-ink-faint">{note ?? (change === null ? 'No earlier period to compare' : 'vs previous period')}</span>
      </p>
    </div>
  );
}

/** Columns over time, with a hover read-out per column. */
export function TimeBars({
  rows,
  unit,
}: {
  rows: { bucket: string; visitors: number; sessions: number; conversions: number }[];
  unit: 'hour' | 'day' | 'week';
}) {
  const max = Math.max(1, ...rows.map((r) => r.visitors));
  const step = Math.max(1, Math.ceil(rows.length / 6));
  return (
    <div className="flex flex-col gap-2">
      <div className="relative flex h-56 items-end gap-[2px] border-b border-line-strong">
        <div className="pointer-events-none absolute inset-x-0 top-0 border-t border-dashed border-line" />
        <span className="label absolute -top-5 start-0 font-mono text-ink-faint">{n(max)}</span>
        {rows.map((r) => (
          <div key={r.bucket} className="group relative flex h-full min-w-0 flex-1 items-end">
            <div
              className="w-full rounded-t-[4px] bg-nuqta transition-opacity group-hover:opacity-80"
              style={{ height: `${(r.visitors / max) * 100}%`, minHeight: r.visitors ? 2 : 0 }}
            />
            <div className="pointer-events-none absolute bottom-full start-1/2 z-10 mb-2 hidden w-max -translate-x-1/2 rounded-sm border border-line bg-surface-raised px-3 py-2 shadow-float group-hover:block">
              <p className="label m-0 text-ink">{bucketLabel(r.bucket, unit)}</p>
              <p className="body-sm m-0 font-mono text-ink-muted">
                {n(r.visitors)} visitors · {n(r.sessions)} visits · {n(r.conversions)} reached out
              </p>
            </div>
          </div>
        ))}
      </div>
      <div className="flex justify-between gap-2">
        {rows
          .filter((_, i) => i % step === 0)
          .map((r) => (
            <span key={r.bucket} className="label font-mono text-ink-faint">
              {bucketLabel(r.bucket, unit).replace('Week of ', '')}
            </span>
          ))}
      </div>
    </div>
  );
}

export interface BarItem {
  key: string;
  label?: ReactNode;
  value: number;
  /** What the number reads as, right-aligned. Defaults to the value. */
  display?: ReactNode;
  extra?: ReactNode;
  href?: string;
  title?: string;
}

/** A ranked list with an inline bar: the answer to "which ones, and how much". */
export function BarList({ items, max: forcedMax }: { items: BarItem[]; max?: number }) {
  if (!items.length) return <Empty />;
  const max = forcedMax ?? Math.max(1, ...items.map((i) => i.value));
  return (
    <ul className="m-0 flex list-none flex-col gap-1 p-0">
      {items.map((i) => {
        const inner = (
          <>
            <span
              className="absolute inset-y-0 start-0 rounded-sm bg-nuqta-soft"
              style={{ width: `${Math.max(0.5, (i.value / max) * 100)}%` }}
            />
            <span className="body-sm relative min-w-0 flex-1 truncate text-ink">{i.label ?? i.key}</span>
            {i.extra ? <span className="body-sm relative shrink-0 font-mono text-ink-muted">{i.extra}</span> : null}
            <span className="body-sm relative w-16 shrink-0 text-end font-mono tabular-nums text-ink">{i.display ?? n(i.value)}</span>
          </>
        );
        const cls = 'relative flex items-center gap-3 overflow-hidden rounded-sm px-2 py-1.5';
        return (
          <li key={i.key} title={i.title}>
            {i.href ? (
              <Link href={i.href} className={cn(cls, 'hover:bg-surface-sunken')}>
                {inner}
              </Link>
            ) : (
              <div className={cls}>{inner}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Steps that narrow: how many of the visits got this far, and how many fell off at each step. */
export function Funnel({ steps }: { steps: { label: string; hint: string; value: number }[] }) {
  const top = Math.max(1, steps[0]?.value ?? 1);
  return (
    <ol className="m-0 flex list-none flex-col gap-3 p-0">
      {steps.map((s, i) => {
        const prev = i > 0 ? steps[i - 1]!.value : null;
        return (
          <li key={s.label} className="flex flex-col gap-1">
            <div className="flex items-baseline justify-between gap-3">
              <span className="label text-ink">
                {i + 1}. {s.label} <span className="font-normal text-ink-faint">— {s.hint}</span>
              </span>
              <span className="body-sm font-mono tabular-nums text-ink">
                {n(s.value)} <span className="text-ink-muted">({((s.value / top) * 100).toFixed(1)}%)</span>
              </span>
            </div>
            <div className="h-6 rounded-sm bg-surface-sunken">
              <div className="h-full rounded-sm bg-nuqta" style={{ width: `${(s.value / top) * 100}%`, minWidth: s.value ? 2 : 0 }} />
            </div>
            {prev !== null && prev > 0 ? (
              <span className="label text-ink-faint">{(100 - (s.value / prev) * 100).toFixed(0)}% dropped off from the step before</span>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** Day of week × hour of day (Eastern): when visits start. */
export function HeatGrid({ cells }: { cells: { dow: number; hour: number; sessions: number }[] }) {
  const map = new Map(cells.map((c) => [`${c.dow}-${c.hour}`, c.sessions]));
  const max = Math.max(1, ...cells.map((c) => c.sessions));
  return (
    <div className="overflow-x-auto">
      <div className="grid min-w-[640px] grid-cols-[40px_repeat(24,minmax(0,1fr))] gap-[2px]">
        <span />
        {Array.from({ length: 24 }, (_, h) => (
          <span key={h} className="label text-center font-mono text-ink-faint">
            {h % 3 === 0 ? `${h % 12 || 12}${h < 12 ? 'a' : 'p'}` : ''}
          </span>
        ))}
        {DAYS.map((d, di) => (
          <div key={d} className="contents">
            <span className="label self-center text-ink-muted">{d}</span>
            {Array.from({ length: 24 }, (_, h) => {
              const v = map.get(`${di + 1}-${h}`) ?? 0;
              return (
                <span
                  key={h}
                  title={`${d} ${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'} ET: ${v} visit${v === 1 ? '' : 's'}`}
                  className={cn('aspect-square rounded-[2px]', v ? 'bg-nuqta' : 'bg-surface-sunken')}
                  style={v ? { opacity: 0.15 + 0.85 * (v / max) } : undefined}
                />
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

/** A plain data table: numbers right-aligned in mono. */
export function Table({
  head,
  rows,
  numeric = [],
}: {
  head: string[];
  rows: ReactNode[][];
  /** Indexes of numeric columns. */
  numeric?: number[];
}) {
  if (!rows.length) return <Empty />;
  return (
    <div className="-mx-2 overflow-x-auto">
      <table className="w-full border-collapse text-start">
        <thead>
          <tr>
            {head.map((h, i) => (
              <th
                key={h}
                scope="col"
                className={cn('label whitespace-nowrap border-b border-line px-2 pb-2 font-medium text-ink-muted', numeric.includes(i) ? 'text-end' : 'text-start')}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, ri) => (
            <tr key={ri} className="hover:bg-surface-sunken">
              {r.map((c, ci) => (
                <td
                  key={ci}
                  className={cn(
                    'body-sm border-b border-line px-2 py-2 align-top',
                    numeric.includes(ci) ? 'whitespace-nowrap text-end font-mono tabular-nums' : 'max-w-[28rem] break-words',
                  )}
                >
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
