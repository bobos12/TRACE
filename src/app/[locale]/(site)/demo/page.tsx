import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';

import { readLocale, routing } from '@/i18n/routing';
import { getSite } from '@/lib/content';
import { pageMetadata } from '@/lib/seo';
import { DemoVideoPage } from '@/components/demo/DemoVideoPage';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = readLocale((await params).locale);
  const { seo } = getSite(locale).pages.demoVideo;
  return pageMetadata({ locale, path: '/demo', title: seo.title, description: seo.description });
}

/** The Ellison & Reyes campaign video page. */
export default async function DemoPage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = readLocale((await params).locale);
  setRequestLocale(locale);
  return <DemoVideoPage copy={getSite(locale).pages.demoVideo} path="/demo" trackSite="Demo video page" />;
}
