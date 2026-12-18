'use client';

import type { CSSProperties, ReactNode } from 'react';
import { Icon } from '@/components/ui/Icon';
import { buttonClasses } from '@/components/ui/buttonStyles';
import { CheckoutButton } from '@/components/pricing/CheckoutConsent';
import { track, trackContact, type Placement } from '@/lib/contact';
import type { Site } from '@/lib/content';

type Pricing = Site['pricing'];
type SoftwarePlan = Pricing['software']['plans'][number];

/**
 * "Start for $1" on a product: that software plan's terms and consent, then
 * its Stripe checkout.
 */
export function StartLink({
  plan,
  consent,
  placement,
  children,
}: {
  plan: SoftwarePlan;
  consent: Pricing['checkoutConsent'];
  placement: Placement;
  children: ReactNode;
}) {
  return (
    <CheckoutButton
      copy={consent}
      offer={{ kind: 'software', planId: plan.id, plan: plan.name, price: plan.price, code: plan.code, href: plan.checkout }}
      onOpen={() => {
        trackContact('checkout', placement);
        track('software_select', { plan: plan.id });
      }}
      className={buttonClasses({ variant: 'primary', size: 'lg', cut: true, block: true, className: 'group/start' })}
      style={{ '--cut': '14px' } as CSSProperties}
    >
      <span>{children}</span>
      <Icon
        name="arrow-right"
        size={20}
        className="transition-transform duration-[160ms] ease-mark group-hover/start:translate-x-1"
      />
    </CheckoutButton>
  );
}

export default StartLink;
