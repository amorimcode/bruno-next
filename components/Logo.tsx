import { useEffect, useRef } from 'react';

/*
 * The BA mark. A geometric B and an A whose bar sits high and runs past both
 * legs, at the height of a star's arms: the A reads as a star without being
 * one. Four strokes on a 116 × 84 box; the weight scales with the mark, so it
 * holds the same proportions in the header, the footer and the favicon.
 */

export const LOGO_VIEWBOX = '6 8 116 84';
export const LOGO_STROKE = 8;
export const LOGO_PATHS = [
  'M 12 86 V 14 H 32 A 17 17 0 0 1 32 48 H 12',
  'M 12 48 H 36 A 19 19 0 0 1 36 86 H 12',
  'M 64 86 L 86 14 L 108 86',
  'M 60 41 H 114'
];

export default function Logo({
  className,
  draw = false,
  title = 'Bruno Amorim'
}: {
  className?: string;
  /** Draws the strokes once, when the mark scrolls into view. */
  draw?: boolean;
  title?: string;
}) {
  const svg = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const el = svg.current;
    if (!draw || !el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const paths = Array.from(el.querySelectorAll('path'));
    const lengths = paths.map((p) => p.getTotalLength() + 1);
    paths.forEach((p, i) => {
      p.style.strokeDasharray = `${lengths[i]}`;
      p.style.strokeDashoffset = `${lengths[i]}`;
    });
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        paths.forEach((p, i) => {
          p.style.transition = `stroke-dashoffset 0.7s cubic-bezier(.45,.05,.35,1) ${i * 0.14}s`;
          p.style.strokeDashoffset = '0';
        });
      },
      { threshold: 0.6 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [draw]);

  return (
    <svg
      ref={svg}
      viewBox={LOGO_VIEWBOX}
      fill="none"
      stroke="currentColor"
      strokeWidth={LOGO_STROKE}
      strokeLinecap="round"
      strokeLinejoin="round"
      role="img"
      aria-label={title}
      className={className}
    >
      {LOGO_PATHS.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
