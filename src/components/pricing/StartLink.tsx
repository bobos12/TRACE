'use client';

import type { CSSProperties, ReactNode } from 'react';
import { Icon } from '@/components/ui/Icon';
import { buttonClasses } from '@/components/ui/buttonStyles';
import { track, trackContact, type Placement } from '@/lib/contact';

/**
 * "Start for $1" on a product: that software plan's Stripe checkout.
 */
export function StartLink({
  plan,
  href,
  placement,
  children,
}: {
  plan: string;
  href: string;
  placement: Placement;
  children: ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener"
      onClick={() => {
        trackContact('checkout', placement);
        track('software_select', { plan });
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
    </a>
  );
}

export default StartLink;
