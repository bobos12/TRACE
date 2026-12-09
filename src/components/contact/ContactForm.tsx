'use client';

import { useLocale } from 'next-intl';
import { useActionState, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Field, TextArea } from '@/components/ui/Field';
import { Button } from '@/components/ui/Button';
import { Nuqta } from '@/components/brand/Nuqta';
import { Icon } from '@/components/ui/Icon';
import type { Site } from '@/lib/content';
import type { Locale } from '@/i18n/routing';
import { mailHref, track, trackContact } from '@/lib/contact';
import { submitContact, type ContactState } from '@/app/[locale]/(site)/contact/actions';

const initial: ContactState = { status: 'idle' };
const noSubscribe = () => () => {};

const usd = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
const fill = (t: string, vars: Record<string, string>) =>
  t.replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? `{${k}}`);

/**
 * The plan chosen on the pricing page, as the form's "What do you need?" and a
 * ready-written message: a website plan (`?plan=growth&billing=yearly`) or a
 * software plan (`?product=bail`). Null when absent.
 */
function planPrefill(site: Site, search: string): { type: string; message: string } | null {
  const params = new URLSearchParams(search);
  const sw = site.pricing.software;
  const product = sw.plans.find((p) => p.id === params.get('product'));
  if (product) {
    const vars = { name: product.name, price: usd(product.price) };
    return { type: fill(sw.formType, vars), message: fill(sw.formMessage, vars) };
  }
  const plan = site.pricing.plans.find((p) => p.id === params.get('plan'));
  if (!plan) return null;
  const yearly = params.get('billing') === 'yearly';
  const b = site.pricing.billing;
  const vars = {
    plan: plan.name,
    price: usd(yearly ? (plan.price * b.yearlyMonths) / 12 : plan.price),
    billing: (yearly ? b.yearly : b.monthly).toLowerCase(),
  };
  return { type: fill(site.pricing.formType, vars), message: fill(site.pricing.formMessage, vars) };
}

/**
 * The contact form.
 *
 * Booking a call is the primary channel — this is for people who prefer to
 * write. If no backend is configured (or delivery fails) the submit button
 * becomes "Send by email" and opens an email with everything the visitor typed
 * already in it. The form never silently fails.
 */
export function ContactForm({
  site,
  hasBackend,
}: {
  site: Site;
  hasBackend: boolean;
}) {
  const locale = useLocale() as Locale;
  const [state, action, pending] = useActionState(submitContact, initial);
  const formRef = useRef<HTMLFormElement>(null);
  const [draft, setDraft] = useState<Record<string, string>>({});
  // Arriving from a plan's "Start" button: fill in the plan and the message,
  // and put the cursor in the name field — all that is left is their details.
  // The query is read on the client only; the server render is the blank form.
  const search = useSyncExternalStore(noSubscribe, () => window.location.search, () => '');
  const prefill = useMemo(() => planPrefill(site, search), [site, search]);

  useEffect(() => {
    if (prefill) formRef.current?.querySelector<HTMLInputElement>('input[name="name"]')?.focus({ preventScroll: true });
  }, [prefill]);

  const copy = site.contactPage.form;
  const ui = site.ui;

  useEffect(() => {
    if (state.status === 'success') {
      track('form_submit', { result: 'success' });
      // Ties this lead to everything they did on the site (/admin → Visitors).
      (window as Window & { traceTrack?: { identify?: (who: object) => void } }).traceTrack?.identify?.({
        name: draft.name,
        email: draft.email,
        phone: draft.phone,
      });
      formRef.current?.reset();
    } else if (state.status === 'error') {
      track('form_submit', { result: 'failure' });
    }
  }, [state.status]); // eslint-disable-line react-hooks/exhaustive-deps -- once per outcome, with the draft as it was

  /**
   * Everything typed so far, folded into a prefilled email.
   * Reads the mirrored `draft` state rather than the form element, so the href
   * is a pure function of state and can be computed during render.
   */
  const emailFallback = () => {
    const values: Record<string, string> = { ...(prefill ?? {}), ...draft };
    const lines = [
      values.name && `${copy.name}: ${values.name}`,
      values.company && `${copy.company}: ${values.company}`,
      values.email && `${copy.email}: ${values.email}`,
      values.phone && `${copy.phone}: ${values.phone}`,
      values.type && `${copy.type} ${values.type}`,
      values.message && `\n${values.message}`,
    ].filter(Boolean);
    return mailHref(`${site.ui.contact} — ${values.name || site.meta.title}`, lines.join('\n'));
  };

  if (state.status === 'success') {
    return (
      <div className="flex flex-col items-start gap-5 rounded-md border border-line bg-surface-raised p-8">
        <span className="at-stamp block size-5 bg-vermilion" />
        <p className="heading-2" role="status">
          {copy.success}
        </p>
      </div>
    );
  }

  const failed = state.status === 'error';
  const errors = state.errors ?? {};

  return (
    <form
      key={prefill ? 'plan' : 'blank'}
      ref={formRef}
      action={action}
      onChange={(e) => {
        // Keep a copy of what's typed so the email fallback can carry it
        // even if the form element is gone by then.
        const target = e.target as unknown as { name?: string; value?: string };
        if (target.name === 'type') {
          const picked = new FormData(formRef.current!).getAll('type').map(String).join(', ');
          setDraft((d) => ({ ...d, type: picked }));
        } else if (target.name) setDraft((d) => ({ ...d, [target.name!]: target.value ?? '' }));
      }}
      className="flex flex-col gap-6"
      noValidate
    >
      <input type="hidden" name="locale" value={locale} />

      {/* Honeypot. Hidden from people and from screen readers; bots fill it. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label htmlFor="website">Website</label>
        <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <Field
          label={copy.name}
          name="name"
          autoComplete="name"
          required
          defaultValue={state.values?.name}
          error={errors.name}
          placeholder="Jordan Miller"
        />
        <Field
          label={copy.company}
          name="company"
          autoComplete="organization"
          required
          defaultValue={state.values?.company}
          error={errors.company}
        />
        <Field
          label={copy.email}
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          defaultValue={state.values?.email}
          error={errors.email}
          placeholder="jordan@company.com"
        />
        <Field
          label={copy.phone}
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          optional={ui.optional}
          defaultValue={state.values?.phone}
          error={errors.phone}
          placeholder="(555) 010-0000"
        />
      </div>

      {/* Interested in: pick any. A plan chosen on the pricing page comes first, ticked. */}
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-3 text-[13px] font-medium leading-4 text-ink">{copy.type}</legend>
        <div className="flex flex-wrap gap-2">
          {[...(prefill ? [prefill.type] : []), ...copy.interests].map((option) => (
            <label key={option} className="cursor-pointer">
              <input
                type="checkbox"
                name="type"
                value={option}
                defaultChecked={(state.values?.type ?? prefill?.type ?? '').split(', ').includes(option)}
                className="peer sr-only"
              />
              <span className="inline-flex h-10 items-center rounded-sm border border-line-strong bg-surface-raised px-4 text-[14px] font-medium text-ink-muted transition-[border-color,color,background-color] duration-[160ms] ease-mark hover:border-ink-muted hover:text-ink peer-checked:border-ink peer-checked:bg-ink peer-checked:text-surface peer-checked:hover:text-surface peer-focus-visible:shadow-[var(--focus-ring)]">
                {option}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <TextArea
        label={copy.message}
        name="message"
        rows={5}
        required
        defaultValue={state.values?.message ?? prefill?.message}
        error={errors.message}
        placeholder={ui.messagePlaceholder}
      />

      {failed ? (
        <p role="alert" className="flex items-start gap-2 text-[14px] leading-6 text-danger">
          <Icon name="alert" size={18} className="mt-0.5" />
          {ui.formError}
        </p>
      ) : null}

      {/* With no backend configured, or after a failure, the primary action
          becomes email — carrying whatever has been typed. */}
      {hasBackend && !failed ? (
        <div className="flex flex-col items-start gap-3">
          <Button type="submit" variant="primary" size="lg" cut disabled={pending}>
            {pending ? ui.sending : copy.submit}
          </Button>
          <p className="flex items-center gap-2 font-mono text-[12px] text-ink-faint">
            <Nuqta size={7} />
            {site.hero.reassurance}
          </p>
        </div>
      ) : (
        <div className="flex flex-col items-start gap-3">
          <Button
            href={emailFallback()}
            variant="primary"
            size="lg"
            cut
            icon="mail"
            onClick={() => trackContact('email', 'contact-page')}
          >
            {ui.sendByEmail}
          </Button>
          <p className="flex items-center gap-2 font-mono text-[12px] text-ink-faint">
            <Nuqta size={7} />
            {site.hero.reassurance}
          </p>
        </div>
      )}
    </form>
  );
}

export default ContactForm;
