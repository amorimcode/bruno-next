import { GetStaticProps } from 'next';
import { useRouter } from 'next/router';

import Container from '../../components/Container';
import { PageHeader, SectionTitle, WorkItem, WorkList } from '../../components/ui';
import ui from '../../lib/i18n';
import projects, { lab } from '../../lib/projects';
import { Project, pickLocale } from '../../lib/types';

type Props = {
  personal: WorkItem[];
  company: WorkItem[];
};

export default function Projects({ personal, company }: Props) {
  const locale = pickLocale(useRouter().locale);

  return (
    <Container title={`${ui.projectsPage.title[locale]} — Bruno Amorim`} description={ui.projectsPage.lede[locale]}>
      <PageHeader title={ui.projectsPage.title[locale]} lede={ui.projectsPage.lede[locale]} />

      <section className="mx-auto w-full max-w-wrap px-6">
        <SectionTitle hint={ui.sections.ownProductsHint[locale]}>{ui.sections.ownProducts[locale]}</SectionTitle>
        <div className="mt-8">
          <WorkList items={personal} />
        </div>
      </section>

      <section className="mx-auto w-full max-w-wrap px-6 pt-20 sm:pt-28">
        <SectionTitle hint={ui.sections.companyWorkHint[locale]}>{ui.sections.companyWork[locale]}</SectionTitle>
        <div className="mt-8">
          <WorkList items={company} />
        </div>
      </section>

      {/* Lab: repositórios de fim de semana */}
      <section className="mx-auto w-full max-w-wrap px-6 py-20 sm:py-28">
        <SectionTitle hint={ui.sections.labHint[locale]}>{ui.sections.lab[locale]}</SectionTitle>
        <ul className="mt-8 border-t border-line">
          {lab.map((repo) => (
            <li key={repo.name} className="border-b border-line">
              <a
                href={repo.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group -mx-3 grid gap-1 rounded-xl px-3 py-4 transition-colors duration-150 hover:bg-surface2 sm:grid-cols-[14rem_1fr_auto] sm:items-baseline sm:gap-6"
              >
                <span className="text-[15px] font-medium">{repo.name}</span>
                <span className="text-[14px] leading-6 text-muted">
                  {repo.description[locale]}
                  <span className="mt-1 block text-[13px] opacity-80">{repo.tags.join(' · ')}</span>
                </span>
                <span className="hidden text-muted transition-colors duration-150 group-hover:text-ink sm:block" aria-hidden="true">
                  ↗
                </span>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </Container>
  );
}

function toItem(p: Project, l: 'en' | 'pt'): WorkItem {
  return {
    slug: p.slug,
    title: p.title,
    tagline: p.tagline[l],
    icon: p.icon ?? null,
    plate: p.iconPlate ?? null,
    meta: p.kind === 'company' ? p.company : p.platforms.join(' · '),
    year: (p.period[l].match(/\d{4}/) ?? [''])[0]
  };
}

export const getStaticProps: GetStaticProps<Props> = async ({ locale }) => {
  const l = pickLocale(locale);
  return {
    props: {
      personal: projects.filter((p) => p.kind === 'personal').map((p) => toItem(p, l)),
      company: projects.filter((p) => p.kind === 'company').map((p) => toItem(p, l))
    }
  };
};
