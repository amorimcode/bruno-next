import Link from 'next/link';
import { useRouter } from 'next/router';

import ui from '../lib/i18n';
import Signature from './Signature';
import { pickLocale } from '../lib/types';

const EMAIL = 'me@brunoamorim.dev';

const links = [
  { label: 'GitHub', href: 'https://github.com/amorimcode' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/amorim-bruno/' }
];

const RESUME = 'https://docs.google.com/document/d/1ytfk3mYalVlSdQmBxfuDNgCVc_b7sFVFLLJVDNZWI74/edit?usp=sharing';

export default function Footer() {
  const locale = pickLocale(useRouter().locale);
  const home = ui.home;

  return (
    <footer className="border-t border-line">
      <div className="mx-auto w-full max-w-wrap px-6 pb-10 pt-20 sm:pt-28">
        <div className="max-w-xl">
          <Signature draw className="mb-10 h-16 w-auto sm:h-20" stroke={1.8} />
          <h2 className="text-[28px] font-semibold leading-tight tracking-[-0.025em] sm:text-[34px]">
            {home.contactTitle[locale]}
          </h2>
          <p className="mt-3 text-[15px] leading-7 text-muted">{home.contactLede[locale]}</p>
          <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-4">
            <Link
              href="/schedule"
              className="inline-flex h-11 items-center rounded-full bg-ink px-5 text-[15px] font-medium text-bg transition-transform duration-150 ease-out active:scale-[0.96]"
            >
              {ui.footer.book[locale]}
            </Link>
            <a
              href={`mailto:${EMAIL}`}
              className="text-[15px] font-medium underline decoration-line decoration-1 underline-offset-4 transition-colors duration-150 hover:decoration-ink"
            >
              {EMAIL}
            </a>
          </div>
        </div>

        <div className="mt-20 flex flex-col gap-4 border-t border-line pt-6 text-[13px] text-muted sm:flex-row sm:items-center sm:justify-between">
          <span>© {new Date().getFullYear()} Bruno Amorim · Campinas, SP</span>
          <span className="flex gap-5">
            {links.map((link) => (
              <a
                key={link.label}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="transition-colors duration-150 hover:text-ink"
              >
                {link.label}
              </a>
            ))}
            <a
              href={RESUME}
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors duration-150 hover:text-ink"
            >
              {ui.footer.resume[locale]}
            </a>
          </span>
        </div>
      </div>
    </footer>
  );
}
