'use client';

import { useEffect, useRef, useState } from 'react';

interface Point {
  x: number;
  y: number;
  kind: string;
  rage: boolean;
  dead: boolean;
}

/**
 * The live page in a frame, at the width the clicks were made at, with every
 * click drawn where it landed. Scroll inside the frame and the clicks scroll
 * with it. The frame opens the page with ?__notrack, so viewing it is never
 * counted as a visit.
 */
export function ClickMap({ page, points, mobile }: { page: string; points: Point[]; mobile: boolean }) {
  const vw = mobile ? 390 : 1440;
  const vh = mobile ? 844 : 900;
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [scale, setScale] = useState(0.5);
  const [scrollY, setScrollY] = useState(0);
  const [show, setShow] = useState<'all' | 'frustration'>('all');

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setScale(Math.min(1, el.clientWidth / vw)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [vw]);

  const onLoad = () => {
    const w = frame.current?.contentWindow;
    if (!w) return;
    setScrollY(w.scrollY);
    w.addEventListener('scroll', () => setScrollY(w.scrollY), { passive: true });
  };

  const shown = show === 'all' ? points : points.filter((p) => p.rage || p.dead);
  const src = `${page.split('#')[0]}${page.includes('?') ? '&' : '?'}__notrack=1`;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <span className="body-sm text-ink-muted">
          {shown.length.toLocaleString('en-US')} clicks shown. Scroll inside the page to move through it.
        </span>
        <span className="flex-1" />
        {(['all', 'frustration'] as const).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setShow(k)}
            aria-pressed={show === k}
            className="label rounded-sm border border-line px-2 py-1 text-ink-muted aria-pressed:border-ink aria-pressed:text-ink"
          >
            {k === 'all' ? 'All clicks' : 'Rage & dead clicks only'}
          </button>
        ))}
      </div>
      <div ref={box} className="w-full">
        <div
          className="relative mx-auto overflow-hidden rounded-md border border-line-strong bg-surface"
          style={{ width: vw * scale, height: vh * scale }}
        >
          <div className="absolute start-0 top-0 origin-top-left" style={{ width: vw, height: vh, transform: `scale(${scale})` }}>
            <iframe
              ref={frame}
              src={src}
              title={`Click map of ${page}`}
              onLoad={onLoad}
              className="block border-0"
              style={{ width: vw, height: vh }}
            />
            <svg
              aria-hidden
              className="pointer-events-none absolute start-0 top-0"
              width={vw}
              height={vh}
              viewBox={`0 ${scrollY} ${vw} ${vh}`}
            >
              {shown.map((p, i) => (
                <circle
                  key={i}
                  cx={(p.x / 100) * vw}
                  cy={p.y}
                  r={p.rage ? 16 : 12}
                  className={p.rage || p.dead ? 'fill-danger' : 'fill-nuqta'}
                  fillOpacity={0.28}
                  stroke="var(--surface)"
                  strokeOpacity={0.6}
                  strokeWidth={1.5}
                />
              ))}
            </svg>
          </div>
        </div>
      </div>
      <p className="label m-0 text-ink-faint">
        Accent dots: clicks. Red dots: rage clicks (3+ fast clicks in one spot) and dead clicks (on something that does nothing).
        Positions are from {mobile ? 'phones (under 768px wide)' : 'screens 768px and wider'}, drawn on a {vw}px-wide page.
      </p>
    </div>
  );
}
