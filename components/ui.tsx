import Link from 'next/link';
import type { ReactNode } from 'react';

/*
 * Peças tipográficas do site inteiro. Hierarquia por tamanho e peso, uma
 * família só, listas com linhas finas: o que a home usa, as outras páginas
 * também usam, para tudo parecer um site só.
 */

export function PageHeader({ title, lede, children }: { title: ReactNode; lede?: ReactNode; children?: ReactNode }) {
  return (
    <section className="mx-auto w-full max-w-wrap px-6 pb-16 pt-16 sm:pb-20 sm:pt-24">
      <div className="max-w-[42rem]">
        <h1 className="rise text-[34px] font-semibold leading-[1.08] tracking-[-0.035em] sm:text-[52px]">{title}</h1>
        {lede ? (
          <p
            className="rise mt-5 text-[16px] leading-7 text-muted sm:text-[17px] sm:leading-8"
            style={{ ['--d' as string]: '0.08s' }}
          >
            {lede}
          </p>
        ) : null}
        {children ? (
          <div className="rise mt-6" style={{ ['--d' as string]: '0.16s' }}>
            {children}
          </div>
        ) : null}
      </div>
    </section>
  );
}

export function SectionTitle({ children, aside, hint }: { children: ReactNode; aside?: ReactNode; hint?: ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-6">
      <div className="max-w-xl">
        <h2 className="text-[22px] font-semibold leading-tight tracking-[-0.02em] sm:text-[26px]">{children}</h2>
        {hint ? <p className="mt-2 text-[15px] leading-7 text-muted">{hint}</p> : null}
      </div>
      {aside}
    </div>
  );
}

export function MoreLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="shrink-0 text-[14px] text-muted transition-colors duration-150 hover:text-ink">
      {children} →
    </Link>
  );
}

export type WorkItem = {
  slug: string;
  title: string;
  tagline: string;
  icon: string | null;
  plate: string | null;
  meta: string;
  year: string;
};

export function AppGlyph({ icon, plate, title, size = 40 }: { icon: string | null; plate?: string | null; title: string; size?: number }) {
  const radius = Math.round(size * 0.25);
  if (!icon) {
    return (
      <span
        className="flex shrink-0 items-center justify-center bg-surface2 font-semibold"
        style={{ width: size, height: size, borderRadius: radius, fontSize: size * 0.38 }}
      >
        {title.charAt(0)}
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={icon}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      className="shrink-0 object-cover outline outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10"
      style={{ width: size, height: size, borderRadius: radius, background: plate ?? '#fff' }}
    />
  );
}

/** Lista de trabalhos: ícone, nome e uma linha, e à direita quem e quando. */
export function WorkList({ items }: { items: WorkItem[] }) {
  return (
    <ul className="border-t border-line">
      {items.map((row) => (
        <li key={row.slug} className="border-b border-line">
          <Link
            href={`/projects/${row.slug}`}
            className="-mx-3 grid grid-cols-[auto_1fr] items-center gap-x-4 rounded-xl px-3 py-4 transition-colors duration-150 hover:bg-surface2 sm:grid-cols-[auto_1fr_12rem_4rem]"
          >
            <AppGlyph icon={row.icon} plate={row.plate} title={row.title} />
            <span className="min-w-0">
              <span className="block text-[15px] font-medium">{row.title}</span>
              <span className="block truncate text-[14px] text-muted">{row.tagline}</span>
            </span>
            <span className="hidden truncate text-[14px] text-muted sm:block">{row.meta}</span>
            <span className="hidden text-right text-[14px] tabular-nums text-muted sm:block">{row.year}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Linhas de experiência: período à esquerda, empresa, cargo e resumo à direita. */
export function TimelineList({
  items
}: {
  items: { key: string; period: string; title: ReactNode; body?: ReactNode }[];
}) {
  return (
    <ol className="border-t border-line">
      {items.map((it) => (
        <li key={it.key} className="grid gap-1 border-b border-line py-5 sm:grid-cols-[12rem_1fr] sm:gap-6">
          <span className="text-[14px] tabular-nums text-muted">{it.period}</span>
          <div>
            <h3 className="text-[15px] font-medium">{it.title}</h3>
            {it.body ? <p className="mt-1 max-w-2xl text-[14px] leading-6 text-muted">{it.body}</p> : null}
          </div>
        </li>
      ))}
    </ol>
  );
}

/** Botão secundário (links externos, lojas). */
export function PillLink({ href, children, external }: { href: string; children: ReactNode; external?: boolean }) {
  const cls =
    'inline-flex h-10 items-center gap-2 rounded-full bg-surface px-4 text-[14px] font-medium text-ink shadow-[0_0_0_1px_var(--line)] transition-[transform,box-shadow] duration-150 ease-out hover:shadow-[0_0_0_1px_var(--muted)] active:scale-[0.96]';
  return external ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={cls}>
      {children}
    </a>
  ) : (
    <Link href={href} className={cls}>
      {children}
    </Link>
  );
}
