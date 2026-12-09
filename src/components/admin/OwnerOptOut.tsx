'use client';

import { useEffect } from 'react';

/** Once the owner has opened the dashboard in a browser, that browser is never counted as a visitor. */
export function OwnerOptOut() {
  useEffect(() => {
    try {
      localStorage.setItem('trace_optout', '1');
    } catch {}
  }, []);
  return null;
}
