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
  'M 130 390 C 146 312 164 220 182 134 C 228 116 300 124 304 166 C 307 200 272 216 240 218 C 222 219 212 214 217 207 C 223 200 250 206 272 216 C 330 238 366 282 352 324 C 338 364 270 382 208 378 C 182 376 160 368 152 358',
  'M 346 386 C 380 300 426 206 470 132 C 478 196 488 272 500 346 C 474 306 428 266 372 240 C 476 228 642 208 758 206 C 806 205 808 246 764 268 C 690 306 500 340 352 360 C 302 368 296 396 358 404 C 470 414 620 404 720 392'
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
