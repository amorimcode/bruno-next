import { useEffect, useRef } from 'react';

/*
 * A assinatura (marca do site), decalcada do rabisco do Bruno: o B e o A
 * feito como uma estrela de um traço só: a barra sobe à altura dos braços,
 * segue num laço comprido e volta como sublinhado. Dois traços, na ordem
 * da mão. O traço não escala com o desenho
 * (`non-scaling-stroke`): fica com a mesma espessura em qualquer tamanho,
 * nítido no cabeçalho e leve quando grande.
 */

export const SIGNATURE_PATHS = [
  'M 132 385 C 140 300 152 200 165 135 C 200 122 280 135 312 170 C 332 195 318 222 285 225 C 255 228 215 225 214 216 C 213 206 245 212 285 230 C 335 252 360 300 335 335 C 310 365 245 372 198 370',
  'M 345 380 C 370 290 410 190 445 138 C 462 200 478 280 495 345 C 465 300 418 252 368 230 C 480 222 650 205 760 205 C 808 205 805 248 760 270 C 680 315 480 345 350 362 C 300 370 300 395 360 402 C 470 412 620 400 715 390'
];

export default function Signature({
  className,
  stroke = 1.6,
  draw = false,
  title = 'Bruno Amorim'
}: {
  className?: string;
  /** Espessura do traço em px de tela. */
  stroke?: number;
  /** Desenha o traçado uma vez, quando aparece na tela. */
  draw?: boolean;
  title?: string;
}) {
  const svg = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const el = svg.current;
    if (!draw || !el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const paths = Array.from(el.querySelectorAll('path'));
    // O comprimento em px de tela (com non-scaling-stroke o dash é medido na tela).
    const scale = el.getBoundingClientRect().width / 690;
    const lengths = paths.map((p) => p.getTotalLength() * scale + 2);
    paths.forEach((p, i) => {
      p.style.strokeDasharray = `${lengths[i]}`;
      p.style.strokeDashoffset = `${lengths[i]}`;
    });
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        let delay = 0;
        paths.forEach((p, i) => {
          const dur = 0.5 + lengths[i] / 900;
          p.style.transition = `stroke-dashoffset ${dur}s cubic-bezier(.45,.05,.35,1) ${delay}s`;
          p.style.strokeDashoffset = '0';
          delay += dur * 0.85;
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
      viewBox="120 120 690 295"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      role="img"
      aria-label={title}
      className={className}
    >
      {SIGNATURE_PATHS.map((d) => (
        <path key={d} d={d} strokeWidth={stroke} vectorEffect="non-scaling-stroke" />
      ))}
    </svg>
  );
}
