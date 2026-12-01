import { useEffect, useRef } from 'react';

/*
 * A assinatura (marca do site), desenhada com o Codex a partir de um rabisco
 * do Bruno: um B, um A e a pincelada que corta os dois e volta no sublinhado.
 * Dois traços, na ordem em que a mão desenha. O traço não escala com o
 * desenho (`non-scaling-stroke`): fica com a mesma espessura em qualquer
 * tamanho, nítido no cabeçalho e leve quando grande.
 */

export const SIGNATURE_PATHS = [
  'M 30 111 C 34 84 37 45 43 15 C 58 6 95 16 101 35 C 106 48 94 54 76 53 C 65 52 59 48 62 46 C 67 42 84 48 93 53 C 108 59 114 70 113 78 C 114 98 85 104 55 105',
  'M 112 109 C 119 75 133 39 151 15 C 161 37 160 66 168 94 C 177 99 181 89 173 78 C 162 69 144 65 128 65 C 161 61 220 51 269 48 C 291 47 289 62 273 74 C 249 92 166 93 114 103 C 98 107 96 114 110 115 C 150 120 209 121 255 113'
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
    const scale = el.getBoundingClientRect().width / 294;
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
      viewBox="0 0 294 124"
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
