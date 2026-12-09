import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Visitor intelligence · TRACE',
  robots: { index: false, follow: false, nocache: true },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-svh bg-surface text-ink">{children}</div>;
}
