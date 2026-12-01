import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';

export type FanApp = {
  icon: string;
  title: string;
  /** The case page here, or the store when there is no case. */
  href: string;
  /** Plate behind logos with a transparent background. */
  plate?: string;
};

type Spot = { x: number; y: number; r: number };

/** Where the icons land: spacing, height above the word and how much the middle rises. */
const SHELF = {
  narrow: { gap: 48, lift: 46, curve: 22, icon: 44 },
  wide: { gap: 66, lift: 62, curve: 30, icon: 56 }
};
const TILT = 9;
const SIDE_GUARD = 8;
const BRIDGE_PAD = 8;

/**
 * The word "apps" in the hero title carries the real apps: hover it (tap on
 * touch) and the shipped icons jump out of the word in a fan. Plain CSS
 * transitions, so it can be interrupted midway and costs nothing at rest.
 * `onOpenChange` lets the hero dim what the fan lands on.
 */
export default function AppsWord({
  word,
  apps,
  onOpenChange
}: {
  word: string;
  apps: FanApp[];
  onOpenChange?: (open: boolean) => void;
}) {
  const anchor = useRef<HTMLSpanElement>(null);
  const [spots, setSpots] = useState<Spot[]>([]);
  const [open, setOpen] = useState(false);
  const [bridge, setBridge] = useState<{ left: number; top: number; width: number; height: number } | null>(null);
  const [fine, setFine] = useState(true);

  const place = useCallback(() => {
    const el = anchor.current;
    if (!el) return false;
    const box = el.getBoundingClientRect();
    if (box.width === 0) return false;
    const shelf = window.innerWidth >= 640 ? SHELF.wide : SHELF.narrow;
    const n = apps.length;
    const half = (n - 1) / 2;

    // Never fly under the sticky header.
    const header = (document.querySelector('.site-header') as HTMLElement | null)?.offsetHeight ?? 64;
    const headroom = box.top - header - 10 - shelf.icon / 2;
    const squeeze = Math.max(0.4, Math.min(1, headroom / (shelf.lift + shelf.curve)));
    const lift = shelf.lift * squeeze;
    const curve = shelf.curve * squeeze;

    // Squeeze the spacing when the row would not fit the viewport.
    const vw = document.documentElement.clientWidth;
    const room = vw - 2 * SIDE_GUARD - shelf.icon;
    const gap = n > 1 ? Math.min(shelf.gap, room / (n - 1)) : 0;
    // Slide sideways instead of leaking past an edge.
    const cx = box.left + box.width / 2;
    const reach = half * gap + shelf.icon / 2;
    const slide = Math.max(0, SIDE_GUARD + reach - cx) - Math.max(0, cx + reach - (vw - SIDE_GUARD));

    const next = apps.map((_, i) => {
      const t = half === 0 ? 0 : (i - half) / half;
      return { x: (i - half) * gap + slide, y: -lift - curve * (1 - t * t), r: t * TILT };
    });
    setSpots(next);

    // An invisible bridge over the gap between the word and the row, so moving
    // up to an icon doesn't count as leaving.
    const xs = next.map((s) => s.x);
    const top = Math.min(...next.map((s) => s.y)) - shelf.icon / 2 - BRIDGE_PAD;
    const left = Math.min(...xs) - shelf.icon / 2 - BRIDGE_PAD;
    const right = Math.max(...xs) + shelf.icon / 2 + BRIDGE_PAD;
    setBridge({ left, top, width: right - left, height: box.height / 2 - top });
    return true;
  }, [apps]);

  const show = useCallback(() => {
    if (place()) setOpen(true);
  }, [place]);
  const hide = useCallback(() => setOpen(false), []);

  useEffect(() => onOpenChange?.(open), [open, onOpenChange]);

  useEffect(() => {
    const isFine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    setFine(isFine);
    // Nobody discovers a hover on touch: the fan opens once, by itself, after the hero enters.
    if (isFine || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const a = window.setTimeout(show, 1400);
    const b = window.setTimeout(hide, 4200);
    return () => {
      window.clearTimeout(a);
      window.clearTimeout(b);
    };
  }, [show, hide]);

  // A different line break moves the word; the open fan follows it.
  useEffect(() => {
    if (!open) return;
    const onResize = () => place();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [open, place]);

  const leaveTo = (related: EventTarget | null) => {
    if (!(related instanceof Node) || !anchor.current?.contains(related)) hide();
  };

  const mid = (apps.length - 1) / 2;

  return (
    <span
      ref={anchor}
      className="relative inline-block"
      onPointerEnter={fine ? show : undefined}
      onPointerLeave={fine ? (e) => leaveTo(e.relatedTarget) : undefined}
      onClick={fine ? undefined : () => (open ? hide() : show())}
    >
      <span className="cursor-default underline decoration-line decoration-dotted decoration-2 underline-offset-[0.16em] transition-colors duration-150 hover:decoration-muted">
        {word}
      </span>

      {/* A shortcut, not navigation: the same products are listed below with
          name and case, so the layer is hidden from assistive tech and the
          icons are skipped by the keyboard. */}
      <span aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 z-20 h-0 w-0">
        {bridge ? (
          <span
            className="absolute"
            style={{
              ...bridge,
              pointerEvents: open && fine ? 'auto' : 'none'
            }}
          />
        ) : null}
        {apps.map((app, i) => {
          const s = spots[i] ?? { x: 0, y: 0, r: 0 };
          const fromCenter = Math.abs(i - mid);
          return (
            <span
              key={app.icon}
              className="fan-icon absolute left-0 top-0 block h-11 w-11 sm:h-14 sm:w-14"
              style={{
                pointerEvents: open ? 'auto' : 'none',
                opacity: open ? 1 : 0,
                transform: open
                  ? `translate(-50%, -50%) translate(${s.x}px, ${s.y}px) rotate(${s.r}deg) scale(1)`
                  : 'translate(-50%, -50%) scale(0.25)',
                transition: open
                  ? `transform 0.7s cubic-bezier(.34,1.56,.64,1) ${fromCenter * 0.05}s, opacity 0.25s ease-out ${fromCenter * 0.05}s`
                  : `transform 0.32s cubic-bezier(.55,0,.75,.3) ${(mid - fromCenter) * 0.03}s, opacity 0.28s ease-in ${(mid - fromCenter) * 0.03}s`
              }}
            >
              <FanLink app={app}>
                <span
                  className="fan-float block h-full w-full overflow-hidden rounded-[22%] shadow-[0_10px_24px_-8px_rgba(0,0,0,0.35)] outline outline-1 -outline-offset-1 outline-black/10 dark:outline-white/15"
                  style={{
                    background: app.plate ?? '#fff',
                    animationDuration: `${1.5 + i * 0.13}s`,
                    animationDelay: `${i * 0.08}s`,
                    animationPlayState: open ? 'running' : 'paused'
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={app.icon} alt="" width={56} height={56} loading="lazy" className="h-full w-full" />
                </span>
              </FanLink>
            </span>
          );
        })}
      </span>
    </span>
  );
}

function FanLink({ app, children }: { app: FanApp; children: React.ReactNode }) {
  const cls = 'block h-full w-full transition-transform duration-200 ease-out hover:scale-110';
  if (/^https?:/.test(app.href)) {
    return (
      <a href={app.href} target="_blank" rel="noopener noreferrer" tabIndex={-1} title={app.title} className={cls}>
        {children}
      </a>
    );
  }
  return (
    <Link href={app.href} tabIndex={-1} title={app.title} className={cls}>
      {children}
    </Link>
  );
}
