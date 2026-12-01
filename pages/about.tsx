import Image from 'next/image';
import { useRouter } from 'next/router';

import Container from '../components/Container';
import { PageHeader, SectionTitle, TimelineList } from '../components/ui';
import ui from '../lib/i18n';
import { pickLocale } from '../lib/types';

const EMAIL = 'me@brunoamorim.dev';

export default function About() {
  const locale = pickLocale(useRouter().locale);
  const about = ui.about;

  return (
    <Container title={`${about.title[locale]} — Bruno Amorim`} description={about.lede[locale]}>
      <PageHeader title={about.title[locale]} lede={about.lede[locale]} />

      <section className="mx-auto w-full max-w-wrap px-6 pb-20 sm:pb-28">
        <div className="grid gap-14 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="max-w-[40rem] space-y-6 text-[16px] leading-8">
              {about.story.map((paragraph, i) => (
                <p key={i}>{paragraph[locale]}</p>
              ))}
            </div>

            <div className="mt-20">
              <SectionTitle>{ui.sections.experience[locale]}</SectionTitle>
              <div className="mt-6">
                <TimelineList
                  items={ui.experience.map((job) => ({
                    key: job.company,
                    period: job.period[locale],
                    title: (
                      <>
                        {job.company} <span className="font-normal text-muted">· {job.role[locale]}</span>
                      </>
                    ),
                    body: job.summary[locale]
                  }))}
                />
              </div>
            </div>

            <div className="mt-20">
              <SectionTitle>{about.education[locale]}</SectionTitle>
              <ul className="mt-6 border-t border-line">
                {about.educationItems.map((item, i) => (
                  <li key={i} className="border-b border-line py-5">
                    <h3 className="text-[15px] font-medium">{item.title[locale]}</h3>
                    <p className="mt-1 text-[14px] leading-6 text-muted">{item.detail[locale]}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <aside className="lg:col-span-4 lg:col-start-9">
            <div className="space-y-12 lg:sticky lg:top-24">
              <figure>
                <Image
                  src="/bruno.jpg"
                  alt="Bruno Amorim"
                  width={920}
                  height={920}
                  priority
                  className="w-full rounded-[20px] outline outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10"
                />
                <figcaption className="mt-3 text-[13px] text-muted">{ui.hero.location[locale]}</figcaption>
              </figure>

              <div>
                <h2 className="text-[15px] font-semibold">{about.toolbox[locale]}</h2>
                <dl className="mt-3 border-t border-line">
                  {about.toolboxGroups.map((group, i) => (
                    <div key={i} className="border-b border-line py-3">
                      <dt className="text-[13px] text-muted">{group.label[locale]}</dt>
                      <dd className="mt-0.5 text-[14px] leading-6">{group.items}</dd>
                    </div>
                  ))}
                </dl>
              </div>

              <div>
                <h2 className="text-[15px] font-semibold">{about.contact[locale]}</h2>
                <ul className="mt-3 space-y-1.5 text-[14px] leading-6">
                  <li>
                    <a href={`mailto:${EMAIL}`} className="underline decoration-line underline-offset-4 transition-colors duration-150 hover:decoration-ink">
                      {EMAIL}
                    </a>
                  </li>
                  <li>
                    <a href="https://www.linkedin.com/in/amorim-bruno/" target="_blank" rel="noopener noreferrer" className="text-muted transition-colors duration-150 hover:text-ink">
                      LinkedIn ↗
                    </a>
                  </li>
                  <li>
                    <a href="https://github.com/amorimcode" target="_blank" rel="noopener noreferrer" className="text-muted transition-colors duration-150 hover:text-ink">
                      GitHub ↗
                    </a>
                  </li>
                </ul>
              </div>
            </div>
          </aside>
        </div>
      </section>
    </Container>
  );
}
