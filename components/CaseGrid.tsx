import Link from 'next/link';
import { useState } from 'react';

import { LocalizedProject } from '../lib/types';
import { Showcase } from './Shots';

type Filter = 'all' | 'personal' | 'company';

/**
 * Os cases numa grade só, com filtro: produtos próprios e trabalho em empresa
 * deixam de ser duas listas longas e viram cartões no mesmo idioma visual do
 * MacBook e do iPhone (cantos grandes, a arte do produto em destaque).
 * O primeiro cartão do filtro ocupa a largura inteira.
 */
export default function CaseGrid({
  projects,
  labels
}: {
  projects: LocalizedProject[];
  labels: { all: string; personal: string; company: string; readCase: string; own: string };
}) {
  const [filter, setFilter] = useState<Filter>('all');
  const shown = projects.filter((p) => filter === 'all' || p.kind === filter);
  const pills: [Filter, string, number][] = [
    ['all', labels.all, projects.length],
    ['personal', labels.personal, projects.filter((p) => p.kind === 'personal').length],
    ['company', labels.company, projects.filter((p) => p.kind === 'company').length]
  ];

  return (
    <div>
      <div className="flex flex-wrap gap-2" role="tablist">
        {pills.map(([key, label, count]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={filter === key}
            onClick={() => setFilter(key)}
            className={`rounded-full border px-4 py-2 font-mono text-[11px] uppercase tracking-[0.16em] transition-colors ${
              filter === key
                ? 'border-ink bg-ink text-bg'
                : 'border-line text-muted hover:border-accent hover:text-ink'
            }`}
          >
            {label} <span className="opacity-60">{count}</span>
          </button>
        ))}
      </div>

      <ul className="mt-10 grid gap-5 md:grid-cols-2">
        {shown.map((project, i) => {
          // O primeiro ocupa a largura toda; se sobrar um sozinho no fim, ele também.
          const wide = i === 0 || (i === shown.length - 1 && (shown.length - 1) % 2 === 1);
          return (
          <li
            key={project.slug}
            className={`case-in ${wide ? 'md:col-span-2' : ''}`}
            style={{ animationDelay: `${Math.min(i, 6) * 0.05}s` }}
          >
            <Link
              href={`/projects/${project.slug}`}
              className={`group flex h-full flex-col overflow-hidden rounded-[32px] border border-line bg-surface p-2.5 transition-[transform,box-shadow] duration-500 ease-out hover:-translate-y-1 hover:shadow-[0_30px_60px_-30px_rgba(33,29,23,0.35)] ${
                wide ? 'md:grid md:grid-cols-12 md:items-center md:gap-4' : ''
              }`}
            >
              <div className={`overflow-hidden rounded-[24px] ${wide ? 'md:col-span-7' : ''}`}>
                <Showcase project={project} priority={i === 0} />
              </div>
              <div className={`flex flex-1 flex-col p-5 sm:p-6 ${wide ? 'md:col-span-5 md:p-8' : ''}`}>
                <div className="flex items-center gap-3">
                  {project.icon ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={project.icon}
                      alt=""
                      className="h-9 w-9 rounded-[22%] object-cover ring-1 ring-line"
                      style={{ background: project.iconPlate ?? '#fff' }}
                    />
                  ) : null}
                  <p className="min-w-0 truncate font-mono text-[10px] uppercase tracking-[0.18em] text-muted">
                    {project.kind === 'personal' ? <span className="text-accent">{labels.own}</span> : project.company}
                    {' · '}
                    {project.period}
                  </p>
                </div>
                <h3 className="mt-4 font-display text-2xl tracking-tight transition-colors group-hover:text-accent sm:text-3xl">
                  {project.title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-muted">{project.tagline}</p>
                <ul className="mt-4 flex flex-wrap gap-1.5">
                  {project.platforms.map((p) => (
                    <li
                      key={p}
                      className="rounded-full bg-surface2 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-muted"
                    >
                      {p}
                    </li>
                  ))}
                </ul>
                <span className="mt-auto pt-6 font-mono text-[11px] uppercase tracking-[0.22em] text-ink">
                  <span className="und">{labels.readCase}</span>{' '}
                  <span className="inline-block transition-transform duration-300 group-hover:translate-x-1">→</span>
                </span>
              </div>
            </Link>
          </li>
          );
        })}
      </ul>
    </div>
  );
}
