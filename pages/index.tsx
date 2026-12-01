import { GetStaticProps } from 'next';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useState } from 'react';

import AppsWord, { FanApp } from '../components/AppsWord';
import Container from '../components/Container';
import PhoneShowcase, { PhoneApp } from '../components/PhoneShowcase';
import ui from '../lib/i18n';
import projects, { shippedApps, shippedElsewhere } from '../lib/projects';
import { pickLocale } from '../lib/types';

// O Mac (three.js) entra sob demanda; o espaço do trilho já fica reservado.
const WebMac = dynamic(() => import('../components/WebMac'), {
  ssr: false,
  loading: () => <div className="h-[420svh]" />
});

type WorkRow = {
  slug: string;
  title: string;
  tagline: string;
  icon: string | null;
  plate: string | null;
  company: string;
  own: boolean;
  period: string;
};

type Props = {
  fanApps: FanApp[];
  phoneApps: PhoneApp[];
  work: WorkRow[];
};

/** As abas do Safari do MacBook: sites no ar. */
function macTabs(locale: 'en' | 'pt') {
  return [
    {
      title: 'Fisio+ Web',
      host: 'web.fisiomais.app',
      url: `https://web.fisiomais.app/calendar?demo=1&lang=${locale}`,
      icon: '/projects/shots/fisiomais-icon.png',
      poster: '/devices/fisiomais-web.webp'
    },
    {
      title: 'OpenXpace AI',
      host: 'openxpace.ai',
      url: 'https://openxpace.ai',
      icon: '/devices/openxpace-icon.svg',
      poster: '/devices/openxpace.webp'
    },
    {
      // O site do MaisMei não deixa ser embutido (frame-ancestors): fica o
      // print, e o clique abre o site.
      title: 'MaisMei',
      host: 'maismei.com.br',
      url: 'https://www.maismei.com.br',
      icon: '/projects/shots/maismei-icon.png',
      poster: '/devices/maismei.webp',
      embed: false
    },
    {
      // O Postolink. Também não deixa ser embutido: print + clique abre.
      title: 'Postolink',
      host: 'postolink.com.br',
      url: 'https://postolink.com.br',
      icon: '/projects/shots/postolink-icon.png',
      poster: '/devices/postolink.webp',
      embed: false
    },
    {
      title: "Don't Idle",
      host: 'dont-idle.vercel.app',
      url: 'https://dont-idle.vercel.app',
      icon: '/projects/shots/dont-idle-icon.png',
      poster: '/projects/shots/dont-idle-1.png'
    }
  ];
}

/** Splits the title around the word "apps", which carries the icon fan. */
function splitApps(sentence: string) {
  const m = sentence.match(/^(.*?)\b(apps)\b(.*)$/);
  return m ? { lead: m[1], word: m[2], tail: m[3] } : null;
}

function SectionHead({ title, lede, center }: { title: string; lede?: string; center?: boolean }) {
  return (
    <div className={center ? 'mx-auto max-w-xl text-center' : 'max-w-xl'}>
      <h2 className="text-[28px] font-semibold leading-[1.15] tracking-[-0.025em] sm:text-[34px]">{title}</h2>
      {lede ? <p className="mt-3 text-[15px] leading-7 text-muted sm:text-base">{lede}</p> : null}
    </div>
  );
}

export default function Home({ fanApps, phoneApps, work }: Props) {
  const locale = pickLocale(useRouter().locale);
  const [fanOpen, setFanOpen] = useState(false);
  const title = splitApps(ui.home.title[locale]);
  const home = ui.home;
  const phone = ui.devices.phone;
  const mac = ui.devices.mac;

  return (
    <Container>
      {/* Topo */}
      <section className="mx-auto w-full max-w-wrap px-6 pb-24 pt-16 sm:pb-32 sm:pt-24">
        <div className="max-w-[40rem]">
          <div
            className="rise flex items-center gap-3 transition-opacity duration-300"
            style={{ ['--d' as string]: '0s', opacity: fanOpen ? 0.3 : 1 }}
          >
            <Image
              src="/bruno.jpg"
              alt=""
              width={88}
              height={88}
              priority
              className="h-11 w-11 rounded-full object-cover outline outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10"
            />
            <div className="leading-tight">
              <p className="text-[15px] font-medium">Bruno Amorim</p>
              <p className="text-[13px] text-muted">{home.role[locale]}</p>
            </div>
          </div>
          <h1
            className="rise mt-8 text-[34px] font-semibold leading-[1.08] tracking-[-0.035em] sm:text-[52px]"
            style={{ ['--d' as string]: '0.08s' }}
          >
            {title ? (
              <>
                {title.lead}
                <AppsWord word={title.word} apps={fanApps} onOpenChange={setFanOpen} />
                {/* The second half in muted ink: the sentence leans on "apps". */}
                <span className="text-muted">{title.tail}</span>
              </>
            ) : (
              home.title[locale]
            )}
          </h1>
          <p
            className="rise mt-6 max-w-[34rem] text-[16px] leading-7 text-muted sm:text-[17px] sm:leading-8"
            style={{ ['--d' as string]: '0.16s' }}
          >
            {home.intro[locale]}
          </p>
          <div className="rise mt-8 flex flex-wrap items-center gap-x-6 gap-y-4" style={{ ['--d' as string]: '0.24s' }}>
            <Link
              href="/schedule"
              className="inline-flex h-11 items-center rounded-full bg-ink px-5 text-[15px] font-medium text-bg transition-transform duration-150 ease-out active:scale-[0.96]"
            >
              {home.book[locale]}
            </Link>
            <a
              href="mailto:me@brunoamorim.dev"
              className="text-[15px] font-medium underline decoration-line decoration-1 underline-offset-4 transition-colors duration-150 hover:decoration-ink"
            >
              me@brunoamorim.dev
            </a>
          </div>
        </div>
      </section>

      {/* MacBook: os apps web, ao vivo na tela */}
      <WebMac
        locale={locale}
        tabs={macTabs(locale)}
        labels={{
          tryIt: mac.tryIt[locale],
          exit: mac.exit[locale],
          openTab: mac.openTab[locale],
          newTab: mac.newTab[locale]
        }}
        head={<SectionHead center title={home.macTitle[locale]} lede={home.macLede[locale]} />}
        fallback={
          <section className="mx-auto w-full max-w-wrap px-6 py-24">
            <SectionHead center title={home.macTitle[locale]} lede={home.macLede[locale]} />
            <a
              href={macTabs(locale)[0].url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-12 block overflow-hidden rounded-2xl outline outline-1 -outline-offset-1 outline-black/10"
            >
              <Image src="/devices/fisiomais-web.webp" alt="Fisio+ Web" width={1440} height={900} className="w-full" />
            </a>
          </section>
        }
      />

      {/* iPhone: a tela inicial com os apps publicados */}
      <PhoneShowcase
        apps={phoneApps}
        photo="/bruno.jpg"
        name="Bruno Amorim"
        head={<SectionHead title={home.phoneTitle[locale]} lede={home.phoneLede[locale]} />}
        labels={{
          back: phone.back[locale],
          company: phone.company[locale],
          platforms: phone.platforms[locale],
          period: phone.period[locale],
          readCase: phone.readCase[locale],
          store: phone.store[locale],
          role: phone.role[locale],
          schedule: phone.schedule[locale],
          search: phone.search[locale],
          about: phone.about[locale],
          aboutApp: phone.aboutApp[locale]
        }}
      />

      {/* Trabalhos: lista tipográfica, cada linha leva ao case */}
      <section className="mx-auto w-full max-w-wrap px-6 py-24 sm:py-32">
        <div className="flex items-end justify-between gap-6">
          <SectionHead title={home.workTitle[locale]} />
          <Link
            href="/projects"
            className="shrink-0 text-[14px] text-muted transition-colors duration-150 hover:text-ink"
          >
            {home.workAll[locale]} →
          </Link>
        </div>
        <ul className="mt-10 border-t border-line">
          {work.map((row) => (
            <li key={row.slug} className="border-b border-line">
              <Link
                href={`/projects/${row.slug}`}
                className="group -mx-3 grid grid-cols-[auto_1fr] items-center gap-x-4 rounded-xl px-3 py-4 transition-colors duration-150 hover:bg-surface2 sm:grid-cols-[auto_1fr_11rem_8rem]"
              >
                {row.icon ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={row.icon}
                    alt=""
                    width={40}
                    height={40}
                    loading="lazy"
                    className="h-10 w-10 rounded-[10px] object-cover outline outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10"
                    style={{ background: row.plate ?? '#fff' }}
                  />
                ) : (
                  <span className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-surface2 text-[15px] font-semibold">
                    {row.title.charAt(0)}
                  </span>
                )}
                <span className="min-w-0">
                  <span className="block text-[15px] font-medium">{row.title}</span>
                  <span className="block truncate text-[14px] text-muted">{row.tagline}</span>
                </span>
                <span className="hidden truncate text-[14px] text-muted sm:block">
                  {row.own ? home.own[locale] : row.company}
                </span>
                <span className="hidden text-right text-[14px] tabular-nums text-muted sm:block">{row.period}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Experiência */}
      <section className="mx-auto w-full max-w-wrap px-6 pb-24 sm:pb-32">
        <div className="flex items-end justify-between gap-6">
          <SectionHead title={home.experienceTitle[locale]} />
          <Link
            href="/about"
            className="shrink-0 text-[14px] text-muted transition-colors duration-150 hover:text-ink"
          >
            {home.experienceMore[locale]} →
          </Link>
        </div>
        <ol className="mt-10 border-t border-line">
          {ui.experience.map((job) => (
            <li
              key={job.company}
              className="grid gap-1 border-b border-line py-5 sm:grid-cols-[12rem_1fr] sm:gap-6"
            >
              <span className="text-[14px] tabular-nums text-muted">{job.period[locale]}</span>
              <div>
                <h3 className="text-[15px] font-medium">
                  {job.company} <span className="font-normal text-muted">· {job.role[locale]}</span>
                </h3>
                <p className="mt-1 max-w-2xl text-[14px] leading-6 text-muted">{job.summary[locale]}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </Container>
  );
}

export const getStaticProps: GetStaticProps<Props> = async ({ locale }) => {
  const l = pickLocale(locale);
  const featured = projects.filter((p) => p.featured);
  return {
    props: {
      fanApps: shippedApps,
      work: featured.map((p) => ({
        slug: p.slug,
        title: p.title,
        tagline: p.tagline[l],
        icon: p.icon ?? null,
        plate: p.iconPlate ?? null,
        company: p.company,
        own: p.kind === 'personal',
        // O ano de início basta na lista ("Mar 2022 – Apr 2024" → "2022").
        period: (p.period[l].match(/\d{4}/) ?? [''])[0]
      })),
      phoneApps: [
        ...projects
          .filter((p) => p.icon && p.platforms.some((x) => x === 'iOS' || x === 'Android'))
          .map((p) => {
            const store = p.links.find((x) => x.label === 'App Store' || x.label === 'Google Play');
            const app: PhoneApp = {
              key: p.slug,
              title: p.title,
              icon: p.icon as string,
              tagline: p.tagline[l],
              summary: p.summary[l],
              company: p.kind === 'personal' ? ui.home.own[l] : p.company,
              platforms: p.platforms,
              period: p.period[l],
              // Só os prints em pé (os da loja); os largos ficam no case.
              screens: p.screens
                .filter((sc) => {
                  const [w, h] = (sc.aspect ?? '392/696').split('/').map(Number);
                  return w < h;
                })
                .map((sc) => ({ src: sc.src, aspect: sc.aspect ?? '392/696' })),
              caseHref: `/projects/${p.slug}`
            };
            if (p.iconPlate) app.plate = p.iconPlate;
            if (store) app.store = store.href;
            return app;
          }),
        ...shippedElsewhere.map((a) => ({
          key: a.title,
          title: a.title,
          icon: a.icon,
          screens: [],
          store: a.href
        }))
      ]
    }
  };
};
