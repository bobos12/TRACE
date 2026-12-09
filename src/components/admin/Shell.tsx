import Link from 'next/link';
import type { ReactNode } from 'react';
import { Logo } from '@/components/brand/Logo';
import { logout } from '@/app/[locale]/admin/actions';
import { RANGES, type RangeKey } from '@/lib/analytics/queries';
import { cn } from '@/lib/cn';
import { OwnerOptOut } from './OwnerOptOut';

export const TABS = {
  overview: 'Overview',
  pages: 'Pages',
  behavior: 'Clicks & scroll',
  sources: 'Sources',
  audience: 'Audience',
  conversions: 'Conversions',
  visitors: 'Visitors',
  quality: 'Speed & errors',
} as const;
export type Tab = keyof typeof TABS;

export type Params = Record<string, string | undefined>;

export function hrefWith(params: Params, change: Params): string {
  const next = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...params, ...change })) if (v) next.set(k, v);
  const s = next.toString();
  return `/admin${s ? `?${s}` : ''}`;
}

export function Shell({
  params,
  tab,
  range,
  children,
  liveCount,
}: {
  params: Params;
  tab: Tab | null;
  range: RangeKey;
  liveCount?: number;
  children: ReactNode;
}) {
  return (
    <>
      <OwnerOptOut />
      <header className="sticky top-0 z-20 border-b border-line bg-surface">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 md:px-8">
          <Link href="/admin" className="flex items-center gap-3 text-ink">
            <Logo variant="symbol" height={22} />
            <span className="label">Visitor intelligence</span>
          </Link>
          {typeof liveCount === 'number' ? (
            <Link href={hrefWith(params, { tab: 'visitors' })} className="label flex items-center gap-2 text-ink-muted hover:text-ink">
              <span aria-hidden className={cn('size-2 rotate-45', liveCount ? 'bg-nuqta' : 'bg-line-strong')} />
              {liveCount} on the site now
            </Link>
          ) : null}
          <span className="flex-1" />
          <nav aria-label="Period" className="flex flex-wrap gap-1">
            {(Object.keys(RANGES) as RangeKey[]).map((k) => (
              <Link
                key={k}
                href={hrefWith(params, { r: k })}
                aria-current={k === range ? 'true' : undefined}
                className="label rounded-sm border border-transparent px-2 py-1 text-ink-muted hover:text-ink aria-[current]:border-line-strong aria-[current]:bg-surface-raised aria-[current]:text-ink"
              >
                {k}
              </Link>
            ))}
          </nav>
          <form action={logout}>
            <button type="submit" className="label rounded-sm px-2 py-1 text-ink-muted hover:text-ink">
              Sign out
            </button>
          </form>
        </div>
        <nav aria-label="Dashboard sections" className="mx-auto flex max-w-[1440px] gap-1 overflow-x-auto px-4 md:px-8">
          {(Object.keys(TABS) as Tab[]).map((t) => (
            <Link
              key={t}
              href={hrefWith({ r: params.r }, { tab: t === 'overview' ? undefined : t })}
              aria-current={t === tab ? 'page' : undefined}
              className="label whitespace-nowrap border-b-2 border-transparent px-3 py-3 text-ink-muted hover:text-ink aria-[current]:border-nuqta aria-[current]:text-ink"
            >
              {TABS[t]}
            </Link>
          ))}
        </nav>
      </header>
      <main className="mx-auto flex max-w-[1440px] flex-col gap-6 px-4 py-6 md:px-8 md:py-8">{children}</main>
    </>
  );
}
