import { Logo } from '@/components/brand/Logo';
import { LoginForm } from '@/components/admin/LoginForm';
import { Shell, TABS, type Params, type Tab } from '@/components/admin/Shell';
import {
  AudienceTab,
  BehaviorTab,
  ConversionsTab,
  OverviewTab,
  PagesTab,
  QualityTab,
  SourcesTab,
  VisitorsTab,
} from '@/components/admin/tabs';
import { hasAdminPassword, isAdmin } from '@/lib/analytics/auth';
import { hasDb } from '@/lib/analytics/db';
import { live, rangeOf } from '@/lib/analytics/queries';

export default async function AdminPage({ searchParams }: { searchParams: Promise<Params> }) {
  if (!(await isAdmin())) return <Gate configured={hasAdminPassword()} />;

  const params = await searchParams;
  const tab = (params.tab && params.tab in TABS ? params.tab : 'overview') as Tab;
  const range = rangeOf(params.r);

  if (!hasDb()) {
    return (
      <Shell params={params} tab={tab} range={range.key}>
        <Notice title="No database connected yet">
          Tracking runs on every page, but nothing is stored until the site has a database. In Vercel: Storage → Create
          database → Neon → connect it to this project, then redeploy. It sets DATABASE_URL and the tables create themselves.
        </Notice>
      </Shell>
    );
  }

  const liveNow = await live();
  const Body = {
    overview: OverviewTab,
    pages: PagesTab,
    behavior: BehaviorTab,
    sources: SourcesTab,
    audience: AudienceTab,
    conversions: ConversionsTab,
    visitors: VisitorsTab,
    quality: QualityTab,
  }[tab];

  return (
    <Shell params={params} tab={tab} range={range.key} liveCount={liveNow.length}>
      <Body range={range} params={params} liveNow={liveNow} />
    </Shell>
  );
}

function Gate({ configured }: { configured: boolean }) {
  return (
    <main className="mx-auto flex min-h-svh max-w-[400px] flex-col justify-center gap-8 px-6">
      <div className="flex flex-col gap-4">
        <Logo variant="symbol" height={32} />
        <h1 className="heading-1 m-0">Visitor intelligence</h1>
        <p className="body m-0 text-ink-muted">Private. Sign in to see who visits the site and what they do.</p>
      </div>
      {configured ? (
        <LoginForm />
      ) : (
        <p className="body-sm m-0 text-ink-muted">Locked: set ADMIN_PASSWORD in the project&apos;s environment variables to open it.</p>
      )}
    </main>
  );
}

function Notice({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2 rounded-md border border-line bg-surface-raised p-6">
      <h2 className="heading-3 m-0">{title}</h2>
      <p className="body m-0 max-w-[70ch] text-ink-muted">{children}</p>
    </div>
  );
}
