'use client';

import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from '@/components/ui/Icon';
import { buttonClasses } from '@/components/ui/buttonStyles';
import { track } from '@/lib/contact';
import type { Site } from '@/lib/content';

type Copy = Site['pricing']['checkoutConsent'];

/** What is being bought: a website plan by month or year, or a software plan. */
export type CheckoutOffer =
  | { kind: 'monthly' | 'yearly'; planId: string; plan: string; price: number; total: number; href: string }
  | { kind: 'software'; planId: string; plan: string; price: number; code: string; href: string };

const usd = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
const fill = (t: string, vars: Record<string, string>) =>
  t.replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? `{${k}}`);

/** Website plans carry a four-month minimum on monthly billing (Terms §3). */
const MIN_MONTHS = 4;

/**
 * An id for this acceptance, sent to Stripe as client_reference_id and stored
 * with the consent event, so a checkout can be matched to what was accepted.
 * Stripe allows letters, digits, dashes and underscores, up to 200 characters.
 */
function acceptanceId(version: string, kind: CheckoutOffer['kind']): string {
  const rand =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID().replace(/-/g, '')
      : Math.random().toString(36).slice(2) + Date.now().toString(36);
  return `tos-${version}_${kind}_${rand}`.slice(0, 200);
}

/**
 * Stores the acceptance (src/app/api/checkout-consent): the exact lines shown
 * and ticked. keepalive, so it completes even as the tab moves to Stripe; a
 * failure never blocks the checkout.
 */
export function recordAcceptance(body: Record<string, unknown>): void {
  let vid: string | undefined;
  try {
    vid = localStorage.getItem('trace_vid') ?? undefined;
  } catch {
    /* storage blocked */
  }
  fetch('/api/checkout-consent', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...body, page: location.pathname, vid }),
    keepalive: true,
  }).catch(() => {});
}

function withReference(href: string, ref: string): string {
  try {
    const url = new URL(href);
    url.searchParams.set('client_reference_id', ref);
    return url.toString();
  } catch {
    return href;
  }
}

/** "…the {terms} (version {version}) and the {privacy}." with both names as links. */
function AgreeText({ copy }: { copy: Copy }) {
  const parts = fill(copy.agree, { version: copy.termsVersion }).split(/(\{terms\}|\{privacy\})/);
  const link = (href: string, label: string) => (
    <a
      key={href}
      href={href}
      target="_blank"
      rel="noopener"
      className="font-medium text-ink underline decoration-line-strong underline-offset-4 hover:decoration-nuqta"
    >
      {label}
    </a>
  );
  return (
    <>
      {parts.map((part, i) =>
        part === '{terms}' ? link('/terms', copy.termsLabel) : part === '{privacy}' ? link('/privacy', copy.privacyLabel) : <span key={i}>{part}</span>,
      )}
    </>
  );
}

function Term({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1 border-t border-line py-3 first:border-t-0 first:pt-0">
      <dt className="eyebrow text-ink-faint">{label}</dt>
      <dd className="m-0 text-[14px] leading-[21px] text-ink">{children}</dd>
    </div>
  );
}

function Check({
  checked,
  onChange,
  children,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  children: ReactNode;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3 text-[14px] leading-[21px] text-ink">
      <input
        type="checkbox"
        required
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 size-[18px] flex-none cursor-pointer accent-[var(--nuqta)]"
      />
      <span>{children}</span>
    </label>
  );
}

function ConsentDialog({ offer, copy, onClose }: { offer: CheckoutOffer; copy: Copy; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const hintId = useId();
  const [authorized, setAuthorized] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [acceptance] = useState(() => acceptanceId(copy.termsVersion, offer.kind));

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  const terms = copy[offer.kind];
  const vars: Record<string, string> =
    offer.kind === 'software'
      ? { price: usd(offer.price), code: offer.code }
      : { price: usd(offer.price), total: usd(offer.total), minimum: usd(offer.price * MIN_MONTHS) };
  const ready = authorized && agreed;
  const shown = {
    plan: offer.plan,
    price: fill(terms.price, vars),
    commitment: fill(terms.commitment, vars),
    refund: fill(terms.refund, vars),
    ownership: offer.kind === 'software' ? copy.ownership.software : copy.ownership.website,
  };
  const agreement = fill(copy.agree, {
    terms: copy.termsLabel,
    version: copy.termsVersion,
    privacy: copy.privacyLabel,
  });
  const event = { plan: offer.planId, billing: offer.kind, terms: copy.termsVersion, ref: acceptance };

  const close = () => ref.current?.close();

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(e) => {
        // A click on the backdrop lands on the dialog element itself.
        if (e.target === e.currentTarget) close();
      }}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[min(36rem,calc(100vw-2rem))] overflow-y-auto rounded-lg border border-line-strong bg-surface-raised p-0 text-ink shadow-float backdrop:bg-ink/60"
    >
      <div className="flex flex-col gap-5 p-6 sm:p-8">
        <header className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <h2 id={titleId} className="heading-2 m-0">
              {copy.title}
            </h2>
            <p className="body-sm text-ink-muted">{copy.lead}</p>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label={copy.close}
            className="grid size-9 flex-none place-items-center rounded-sm text-ink-muted hover:bg-surface-sunken hover:text-ink"
          >
            <Icon name="close" size={18} />
          </button>
        </header>

        <dl className="m-0 flex flex-col rounded-md bg-surface px-4 py-4 shadow-[inset_0_0_0_1px_var(--line)]">
          <Term label={copy.planLabel}>
            <strong className="font-semibold">{offer.plan}</strong>
          </Term>
          <Term label={copy.priceLabel}>{shown.price}</Term>
          <Term label={copy.commitmentLabel}>{shown.commitment}</Term>
          <Term label={copy.refundLabel}>{shown.refund}</Term>
          <Term label={copy.ownershipLabel}>{shown.ownership}</Term>
        </dl>
        <p className="body-sm m-0 text-ink-faint">{copy.lawNote}</p>

        <div className="flex flex-col gap-3.5">
          <Check checked={authorized} onChange={setAuthorized}>
            {fill(terms.authorize, vars)}
          </Check>
          <Check checked={agreed} onChange={setAgreed}>
            <AgreeText copy={copy} />
          </Check>
        </div>

        <div className="flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center sm:justify-end">
          <button type="button" onClick={close} className={buttonClasses({ variant: 'ghost', size: 'lg' })}>
            {copy.cancel}
          </button>
          {ready ? (
            <a
              href={withReference(offer.href, acceptance)}
              target="_blank"
              rel="noopener"
              onClick={() => {
                track('checkout_consent', event);
                recordAcceptance({
                  ref: acceptance,
                  termsVersion: copy.termsVersion,
                  plan: offer.planId,
                  billing: offer.kind,
                  shown,
                  authorization: fill(terms.authorize, vars),
                  agreement,
                  href: offer.href,
                });
                close();
              }}
              className={buttonClasses({ variant: 'primary', size: 'lg', cut: true, className: 'group/go' })}
              style={{ '--cut': '14px' } as CSSProperties}
            >
              <span>{copy.continue}</span>
              <Icon
                name="arrow-right"
                size={20}
                className="transition-transform duration-[160ms] ease-mark group-hover/go:translate-x-1"
              />
            </a>
          ) : (
            <button
              type="button"
              disabled
              aria-describedby={hintId}
              className={buttonClasses({ variant: 'primary', size: 'lg', cut: true })}
              style={{ '--cut': '14px' } as CSSProperties}
            >
              <span>{copy.continue}</span>
              <Icon name="arrow-right" size={20} />
            </button>
          )}
        </div>
        {ready ? null : (
          <p id={hintId} className="body-sm m-0 text-end text-ink-muted">
            {copy.required}
          </p>
        )}
      </div>
    </dialog>
  );
}

/**
 * A plan's "Start" button. It opens the plan's terms and the two required
 * boxes first; only once both are ticked does it link on to Stripe.
 */
export function CheckoutButton({
  offer,
  copy,
  onOpen,
  className,
  style,
  children,
}: {
  offer: CheckoutOffer;
  copy: Copy;
  onOpen?: () => void;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => {
          onOpen?.();
          setOpen(true);
        }}
        className={className}
        style={style}
      >
        {children}
      </button>
      {open
        ? createPortal(<ConsentDialog offer={offer} copy={copy} onClose={() => setOpen(false)} />, document.body)
        : null}
    </>
  );
}

export default CheckoutButton;
