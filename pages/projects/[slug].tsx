import { GetStaticPaths, GetStaticProps } from 'next';
import Link from 'next/link';
import { useRouter } from 'next/router';

import Container from '../../components/Container';
import { BannerShot, PhoneFrame, Showcase } from '../../components/Shots';
import { AppGlyph, PillLink } from '../../components/ui';
import ui from '../../lib/i18n';
import projects from '../../lib/projects';
import { LocalizedProject, localizeProject, pickLocale } from '../../lib/types';

type Props = {
  project: LocalizedProject;
  next: { slug: string; title: string; tagline: string; icon: string | null; plate: string | null };
};

const STORE_ICON: Record<string, JSX.Element> = {
  'App Store': (
    <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4" aria-hidden>
      <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z" />
    </svg>
  ),
  'Google Play': (
    <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4" aria-hidden>
      <path d="M3 20.5V3.5c0-.59.34-1.11.84-1.35L13.69 12l-9.85 9.85c-.5-.25-.84-.76-.84-1.35m13.81-5.38L6.05 21.34l8.49-8.49 2.27 2.27m3.35-4.31c.34.27.59.69.59 1.19s-.22.9-.57 1.18l-2.29 1.32-2.5-2.5 2.5-2.5 2.27 1.31M6.05 2.66l10.76 6.22-2.27 2.27-8.49-8.49z" />
    </svg>
  ),
  Website: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} className="h-4 w-4" aria-hidden>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.5 2.6 3.9 5.7 3.9 9S14.5 18.4 12 21c-2.5-2.6-3.9-5.7-3.9-9S9.5 5.6 12 3z" />
    </svg>
  ),
  GitHub: (
    <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4" aria-hidden>
      <path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.45-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.9 1.52 2.34 1.08 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.02a9.58 9.58 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02.55 1.38.2 2.4.1 2.65.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.68-4.57 4.93.36.31.68.92.68 1.85v2.74c0 .27.18.58.69.48A10 10 0 0 0 12 2z" />
    </svg>
  )
};

export default function ProjectPage({ project, next }: Props) {
  const locale = pickLocale(useRouter().locale);
  const labels = ui.project;
  const banners = project.screens.filter((s) => s.kind === 'banner');
  const raws = project.screens.filter((s) => s.kind === 'raw');
  const meta = [
    [labels.role[locale], project.role],
    [labels.company[locale], project.company],
    [labels.period[locale], project.period],
    [labels.platforms[locale], project.platforms.join(' · ')]
  ] as const;

  return (
    <Container title={`${project.title} — Bruno Amorim`} description={project.summary}>
      {/* Topo */}
      <section className="mx-auto w-full max-w-wrap px-6 pt-12 sm:pt-16">
        <Link href="/projects" className="text-[14px] text-muted transition-colors duration-150 hover:text-ink">
          ← {labels.backToWork[locale]}
        </Link>
        <div className="rise mt-10 flex items-center gap-4">
          <AppGlyph icon={project.icon ?? null} plate={project.iconPlate} title={project.title} size={56} />
          <h1 className="text-[34px] font-semibold leading-none tracking-[-0.035em] sm:text-[52px]">{project.title}</h1>
        </div>
        <p
          className="rise mt-5 max-w-[40rem] text-[17px] leading-8 text-muted sm:text-[19px]"
          style={{ ['--d' as string]: '0.08s' }}
        >
          {project.tagline}
        </p>
        {project.links.length > 0 ? (
          <div className="rise mt-7 flex flex-wrap gap-2.5" style={{ ['--d' as string]: '0.16s' }}>
            {project.links.map((link) => (
              <PillLink key={link.label} href={link.href} external>
                {STORE_ICON[link.label]}
                {link.label}
              </PillLink>
            ))}
          </div>
        ) : null}

        <dl className="mt-12 grid grid-cols-2 gap-x-6 gap-y-5 border-t border-line pt-5 lg:grid-cols-4">
          {meta.map(([label, value]) => (
            <div key={label}>
              <dt className="text-[13px] text-muted">{label}</dt>
              <dd className="mt-1 text-[14px] leading-6">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Arte do produto */}
      <section className="mx-auto mt-12 w-full max-w-wrap px-6">
        <div className="overflow-hidden rounded-[20px] outline outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10">
          <Showcase project={project} priority />
        </div>
      </section>

      {/* Texto */}
      <section className="mx-auto w-full max-w-wrap px-6 pt-16 sm:pt-24">
        <div className="grid gap-14 lg:grid-cols-12">
          <article className="max-w-[40rem] lg:col-span-8">
            <h2 className="text-[22px] font-semibold tracking-[-0.02em]">{labels.context[locale]}</h2>
            <p className="mt-4 text-[16px] leading-8">{project.context}</p>

            <h2 className="mt-14 text-[22px] font-semibold tracking-[-0.02em]">{labels.decisions[locale]}</h2>
            <ol className="mt-5 border-t border-line">
              {project.decisions.map((decision, i) => (
                <li key={i} className="grid grid-cols-[2rem_1fr] border-b border-line py-6">
                  <span className="text-[15px] tabular-nums text-muted">{i + 1}</span>
                  <div>
                    <h3 className="text-[16px] font-medium leading-6">{decision.title}</h3>
                    <p className="mt-2 text-[15px] leading-7 text-muted">{decision.body}</p>
                  </div>
                </li>
              ))}
            </ol>

            <h2 className="mt-14 text-[22px] font-semibold tracking-[-0.02em]">{labels.outcome[locale]}</h2>
            <p className="mt-4 text-[16px] leading-8">{project.outcome}</p>
          </article>

          <aside className="lg:col-span-3 lg:col-start-10">
            <div className="lg:sticky lg:top-24">
              <h2 className="text-[13px] text-muted">{labels.stack[locale]}</h2>
              <p className="mt-2 text-[14px] leading-7">{project.tags.join(', ')}</p>
              {project.links.length === 0 ? (
                <p className="mt-8 text-[14px] leading-6 text-muted">{labels.whiteLabelNote[locale]}</p>
              ) : null}
            </div>
          </aside>
        </div>
      </section>

      {/* Telas */}
      {project.screens.length > 1 && (
        <section className="mx-auto w-full max-w-wrap px-6 pt-16 sm:pt-24">
          <h2 className="text-[22px] font-semibold tracking-[-0.02em]">{labels.screens[locale]}</h2>
          <div className="mt-8 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {banners.map((screen) => (
              <BannerShot
                key={screen.src}
                src={screen.src}
                alt={screen.alt}
                // A grade recorta todas no mesmo formato; o print largo fica com o dele.
                aspect={screen.wide ? screen.aspect : undefined}
                sizes={screen.wide ? '(min-width: 1024px) 36rem, 90vw' : '(min-width: 1024px) 17rem, 45vw'}
                className={screen.wide ? 'col-span-2' : undefined}
              />
            ))}
            {raws.map((screen) => (
              <PhoneFrame key={screen.src} src={screen.src} alt={screen.alt} sizes="(min-width: 1024px) 17rem, 45vw" />
            ))}
          </div>
        </section>
      )}

      {/* Próximo case */}
      <section className="mx-auto w-full max-w-wrap px-6 py-20 sm:py-28">
        <Link
          href={`/projects/${next.slug}`}
          className="group -mx-3 flex items-center gap-4 rounded-xl border-y border-line px-3 py-6 transition-colors duration-150 hover:bg-surface2"
        >
          <AppGlyph icon={next.icon} plate={next.plate} title={next.title} size={48} />
          <span className="min-w-0">
            <span className="block text-[13px] text-muted">{labels.nextProject[locale]}</span>
            <span className="block text-[20px] font-semibold tracking-[-0.02em]">{next.title}</span>
            <span className="block truncate text-[14px] text-muted">{next.tagline}</span>
          </span>
          <span className="ml-auto text-[20px] text-muted transition-transform duration-150 group-hover:translate-x-1" aria-hidden="true">
            →
          </span>
        </Link>
      </section>
    </Container>
  );
}

export const getStaticPaths: GetStaticPaths = async ({ locales = ['en', 'pt'] }) => {
  return {
    paths: locales.flatMap((locale) =>
      projects.map((project) => ({ params: { slug: project.slug }, locale }))
    ),
    fallback: false
  };
};

export const getStaticProps: GetStaticProps<Props> = async ({ params, locale }) => {
  const resolved = pickLocale(locale);
  const index = projects.findIndex((p) => p.slug === params?.slug);
  const project = projects[index];
  const nextProject = projects[(index + 1) % projects.length];

  return {
    props: {
      project: localizeProject(project, resolved),
      next: {
        slug: nextProject.slug,
        title: nextProject.title,
        tagline: nextProject.tagline[resolved],
        icon: nextProject.icon ?? null,
        plate: nextProject.iconPlate ?? null
      }
    }
  };
};
