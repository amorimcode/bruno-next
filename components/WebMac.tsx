import { useEffect, useRef, useState, type ReactNode } from 'react';

import { ScrollTrigger } from '../lib/gsap';
import type { MacStage } from './mac-stage';

/*
 * O MacBook Pro da home, preso à rolagem:
 *   1. sobe de baixo com a tampa fechada e abre;
 *   2. o título sai subindo com desfoque;
 *   3. a câmera mergulha até a tela encher a área útil;
 *   4. a tela é o Safari com os sites de verdade (iframes), um por aba: um
 *      clique na tela e dá para usar; sair do retângulo devolve a rolagem.
 *
 * O three.js e os iframes só carregam quando a seção chega perto. Sem WebGL ou
 * com movimento reduzido fica o `fallback`.
 */

export type MacTab = {
  title: string;
  host: string;
  url: string;
  icon: string;
  poster: string;
  /** false = o site não deixa ser embutido (frame-ancestors): a tela mostra o print e o clique abre o site. */
  embed?: boolean;
};

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// Linha do tempo (fração do trilho preso).
const T = {
  rise: [0, 0.2],
  lid: [0.06, 0.34],
  yaw: [0.02, 0.4],
  title: [0.15, 0.27],
  dive: [0.42, 0.72],
  cta: [0.72, 0.78]
} as const;

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

export default function WebMac({
  locale,
  tabs,
  labels,
  head,
  fallback
}: {
  locale: 'pt' | 'en';
  tabs: MacTab[];
  labels: { tryIt: string; exit: string; openTab: string; newTab: string };
  head: ReactNode;
  fallback: ReactNode;
}) {
  const track = useRef<HTMLElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const screenRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLDivElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);
  const tryRef = useRef<HTMLButtonElement>(null);
  const sheenRef = useRef<HTMLDivElement>(null);
  const framesLayer = useRef<HTMLDivElement>(null);
  const frames = useRef<(HTMLIFrameElement | null)[]>([]);
  const [mode, setMode] = useState<'pending' | '3d' | 'static'>('pending');
  const [live, setLive] = useState(false);
  const [touch, setTouch] = useState(false);
  const [active, setActive] = useState(0);
  const [loaded, setLoaded] = useState<boolean[]>(() => tabs.map(() => false));
  const near = useRef(false);
  const liveRef = useRef(false);

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setTouch(window.matchMedia('(hover: none)').matches);
    setMode(reduce || !hasWebGL() ? 'static' : '3d');
  }, []);

  // Cada aba carrega o seu site na primeira vez que fica ativa (e só depois
  // que a seção chegou perto).
  const ensureLoaded = (i: number) => {
    const f = frames.current[i];
    if (near.current && f && !f.getAttribute('src')) f.src = tabs[i].url;
  };
  // Fora do modo de uso os iframes ficam `inert`: assim nenhum site embutido
  // consegue pegar o foco sozinho (o que faria a página pular até ele).
  const syncInert = () => {
    frames.current.forEach((f) => f?.toggleAttribute('inert', !liveRef.current));
  };
  // A seção entra depois do primeiro render (import dinâmico): os gatilhos de
  // rolagem do resto da página precisam ser recalculados com a altura final.
  useEffect(() => {
    if (mode === 'pending') return;
    const id = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => cancelAnimationFrame(id);
  }, [mode]);

  useEffect(() => {
    ensureLoaded(active);
    syncInert();
  });

  useEffect(() => {
    liveRef.current = live;
    syncInert();
    const el = screenRef.current;
    if (el) el.style.pointerEvents = live ? 'auto' : 'none';
    if (live) frames.current[active]?.focus();
  }, [live, active]);

  // Em uso, a página não rola: quando o site embutido chega ao fim, o navegador
  // repassaria a rolagem para a página e a tela sairia do lugar.
  useEffect(() => {
    if (!live) return;
    const html = document.documentElement;
    html.style.overflow = 'hidden';
    return () => {
      html.style.overflow = '';
    };
  }, [live]);

  useEffect(() => {
    if (mode !== '3d') return;
    const root = track.current;
    const el = host.current;
    const screenEl = screenRef.current;
    if (!root || !el || !screenEl) return;
    let stage: MacStage | null = null;
    let disposed = false;
    let target = 0;
    let current = -1;
    let last = 0;
    let headerH = 0;
    let wide = true;
    let shownEnd: boolean | null = null;

    const measure = () => {
      const r = root.getBoundingClientRect();
      target = clamp01(-r.top / Math.max(1, r.height - window.innerHeight));
    };
    const measureLayout = () => {
      const header = document.querySelector<HTMLElement>('.site-header');
      headerH = header ? header.offsetHeight : 0;
      wide = window.innerWidth >= 768;
      measure();
      current = -1; // depois de um resize, sem arrasto: vai direto à posição certa
    };

    const frame = (now: number) => {
      if (!stage) return;
      // Amortecimento por tempo (e não por quadro): a mesma suavidade a 60 ou 120 Hz.
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      if (current < 0) current = target;
      else current += (target - current) * (1 - Math.exp(-dt * 11));
      if (Math.abs(target - current) < 0.0002) current = target;
      if (current === target && stage.idle) return; // parado: nem toca no DOM
      const p = current;
      stage.insetTop = headerH;
      stage.insetBottom = wide ? 92 : 0;
      stage.setPose({
        rise: smooth(T.rise[0], T.rise[1], p),
        lid: lerp(0, 108, smooth(T.lid[0], T.lid[1], p)),
        yaw: lerp(-7, 0, smooth(T.yaw[0], T.yaw[1], p)),
        dive: smooth(T.dive[0], T.dive[1], p)
      });
      stage.render();

      const h = headRef.current;
      if (h) {
        const k = smooth(T.title[0], T.title[1], p);
        h.style.opacity = String(1 - k);
        h.style.transform = `translate3d(0, ${(-32 * k).toFixed(2)}px, 0)`;
        h.style.visibility = k > 0.999 ? 'hidden' : 'visible';
      }
      const sh = sheenRef.current;
      if (sh) sh.style.opacity = String(1 - smooth(T.dive[0], T.dive[1] - 0.08, p));
      const atEnd = p >= T.dive[1] - 0.001;
      if (!atEnd && liveRef.current) setLive(false);
      // Os sites de verdade só aparecem com a câmera parada de frente; durante a
      // animação a tela é o print (uma imagem custa bem menos para transformar).
      if (atEnd !== shownEnd) {
        shownEnd = atEnd;
        const fl = framesLayer.current;
        if (fl) fl.style.visibility = atEnd ? 'inherit' : 'hidden';
      }
      const c = ctaRef.current;
      if (c) {
        const k = smooth(T.cta[0], T.cta[1], p);
        c.style.opacity = String(k);
        c.style.transform = `translate3d(-50%, ${(16 * (1 - k)).toFixed(2)}px, 0)`;
        c.style.pointerEvents = k > 0.5 ? 'auto' : 'none';
      }
      const b = tryRef.current;
      const r = stage.contentRect();
      if (b && r) {
        b.style.transform = `translate3d(${r.x}px, ${r.y}px, 0)`;
        b.style.width = `${r.width}px`;
        b.style.height = `${r.height}px`;
        b.style.visibility = atEnd && !liveRef.current ? 'visible' : 'hidden';
      }
    };

    const io = new IntersectionObserver(
      async ([entry]) => {
        if (entry.isIntersecting && !stage) {
          near.current = true;
          ensureLoaded(0);
          const { MacStage } = await import('./mac-stage');
          if (disposed) return;
          stage = new MacStage(el, screenEl, locale);
          root.dataset.ready = '1';
        }
        if (!stage) return;
        if (entry.isIntersecting) stage.start(frame);
        else stage.stop();
      },
      { rootMargin: '800px 0px' }
    );
    io.observe(root);
    measureLayout();
    window.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('resize', measureLayout);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLive(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      disposed = true;
      io.disconnect();
      window.removeEventListener('scroll', measure);
      window.removeEventListener('resize', measureLayout);
      window.removeEventListener('keydown', onKey);
      stage?.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, locale]);

  if (mode === 'static') return <>{fallback}</>;

  const tab = tabs[active];

  return (
    <section ref={track} id="web" className="relative h-[420svh]">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <div
          ref={headRef}
          className="relative z-10 mx-auto w-full max-w-wrap px-6 pt-[calc(56px+8vh)]"
          style={{ willChange: 'transform, opacity' }}
        >
          {head}
        </div>
        <div ref={host} className="absolute inset-0">
          {/* A tela: janela do Safari. Fica ABAIXO do canvas, que a recorta. */}
          <div
            ref={screenRef}
            onMouseLeave={() => setLive(false)}
            className="absolute left-0 top-0 flex h-[900px] w-[1440px] flex-col overflow-hidden bg-white"
            style={{
              transformOrigin: '0 0',
              visibility: 'hidden',
              pointerEvents: 'none',
              borderRadius: '0 0 26px 26px'
            }}
          >
            <SafariChrome
              tabs={tabs}
              active={active}
              onPick={setActive}
              host={tab.host}
            />
            <div className="relative flex-1 bg-white">
              {tabs.map((t, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={t.url}
                  src={t.poster}
                  alt=""
                  decoding="async"
                  className="absolute inset-0 h-full w-full object-cover object-top"
                  // 'inherit', e não 'visible': senão aparece mesmo com a tela escondida.
                  style={{ visibility: i === active ? 'inherit' : 'hidden' }}
                />
              ))}
              <div ref={framesLayer} className="absolute inset-0" style={{ visibility: 'hidden' }}>
                {tabs.map((t, i) =>
                  t.embed === false ? null : (
                    <iframe
                      key={t.url}
                      ref={(f) => {
                        frames.current[i] = f;
                      }}
                      title={t.title}
                      className="absolute inset-0 h-full w-full border-0 bg-transparent"
                      style={{
                        visibility: i === active ? 'inherit' : 'hidden',
                        opacity: loaded[i] ? 1 : 0,
                        transition: 'opacity .3s ease-out'
                      }}
                      onLoad={(e) => {
                        if (!e.currentTarget.getAttribute('src')) return;
                        setLoaded((l) => l.map((v, j) => (j === i ? true : v)));
                      }}
                    />
                  )
                )}
              </div>
            </div>
            <div
              ref={sheenRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                borderRadius: 'inherit',
                background:
                  'linear-gradient(118deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.07) 32%, rgba(255,255,255,0) 46%)',
                boxShadow: 'inset 0 0 60px rgba(0,0,0,0.10)'
              }}
            />
          </div>
        </div>
        <button
          ref={tryRef}
          type="button"
          onClick={() =>
            touch || tab.embed === false ? window.open(tab.url, '_blank', 'noopener') : setLive(true)
          }
          className="group absolute left-0 top-0 z-10 cursor-pointer"
          style={{ visibility: 'hidden' }}
          aria-label={touch || tab.embed === false ? labels.openTab : labels.tryIt}
        >
          <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-black/75 px-5 py-2.5 text-[15px] font-semibold text-white opacity-0 shadow-2xl backdrop-blur-xl transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100">
            {touch || tab.embed === false ? labels.openTab : labels.tryIt}
          </span>
        </button>
        {live ? (
          <button
            type="button"
            onClick={() => setLive(false)}
            className="absolute right-4 top-[calc(56px+12px)] z-20 inline-flex h-10 items-center rounded-full bg-ink px-4 text-[14px] font-medium text-bg shadow-[0_8px_24px_-8px_rgba(0,0,0,0.35)] transition-transform duration-150 ease-out active:scale-[0.96]"
          >
            {labels.exit}
          </button>
        ) : null}
        {/* Abaixo da tela: troca de site (as mesmas abas do Safari) e abrir de verdade. */}
        <div
          ref={ctaRef}
          className="absolute bottom-5 left-1/2 z-20 flex w-max max-w-[94vw] items-center gap-2 opacity-0"
          style={{ visibility: live ? 'hidden' : 'visible' }}
        >
          <div className="flex max-w-[94vw] items-center gap-0.5 overflow-x-auto rounded-full bg-surface p-1 shadow-[0_0_0_1px_rgba(0,0,0,0.06),0_10px_30px_-12px_rgba(0,0,0,0.3)] [scrollbar-width:none]">
            {tabs.map((t, i) => (
              <button
                key={t.url}
                type="button"
                onClick={() => setActive(i)}
                className={`flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-3 text-[13px] font-medium transition-colors duration-150 sm:px-3.5 ${
                  i === active ? 'bg-ink text-bg' : 'text-muted hover:text-ink'
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={t.icon} alt="" className="h-4 w-4 rounded-[4px]" />
                {t.title}
              </button>
            ))}
          </div>
          <a
            href={tab.url}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden h-11 items-center whitespace-nowrap rounded-full bg-surface px-4 text-[13px] font-medium text-ink shadow-[0_0_0_1px_rgba(0,0,0,0.06),0_10px_30px_-12px_rgba(0,0,0,0.3)] transition-transform duration-150 ease-out active:scale-[0.96] sm:inline-flex"
          >
            {labels.newTab} ↗
          </a>
        </div>
      </div>
    </section>
  );
}

/** Barra do Safari (macOS Tahoe), desenhada em HTML, com as abas de verdade. */
function SafariChrome({
  tabs,
  active,
  onPick,
  host
}: {
  tabs: MacTab[];
  active: number;
  onPick: (i: number) => void;
  host: string;
}) {
  return (
    <div className="shrink-0 border-b border-black/10 bg-[#f4f4f5] text-[#6b6b70]">
      <div className="flex h-[52px] items-center gap-4 px-5" aria-hidden="true">
        <div className="flex gap-2">
          <span className="h-3 w-3 rounded-full bg-[#ff5f57] ring-1 ring-black/10" />
          <span className="h-3 w-3 rounded-full bg-[#febc2e] ring-1 ring-black/10" />
          <span className="h-3 w-3 rounded-full bg-[#28c840] ring-1 ring-black/10" />
        </div>
        <svg width="20" height="16" viewBox="0 0 20 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="ml-3">
          <rect x="1" y="1.5" width="18" height="13" rx="3" />
          <path d="M7 1.5v13" />
        </svg>
        <svg width="34" height="16" viewBox="0 0 34 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <path d="M8 2 2 8l6 6" />
          <path d="M26 2l6 6-6 6" opacity=".4" />
        </svg>
        <div className="mx-auto flex h-[34px] w-[560px] items-center justify-center gap-1.5 rounded-[10px] bg-black/[0.06] text-[14px] font-medium text-[#3a3a3c]">
          <svg width="11" height="13" viewBox="0 0 11 13" fill="#8e8e93">
            <path d="M2 6V4a3.5 3.5 0 0 1 7 0v2h.5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-8a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1H2zm1.3 0h4.4V4a2.2 2.2 0 0 0-4.4 0v2z" />
          </svg>
          {host}
        </div>
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
          <path d="M9 2v10M5 6l4-4 4 4M3 10v5h12v-5" />
        </svg>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
          <path d="M8 2v12M2 8h12" />
        </svg>
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5">
          <rect x="2" y="5" width="11" height="11" rx="2" />
          <path d="M5 2h9a2 2 0 0 1 2 2v9" />
        </svg>
      </div>
      <div className="flex h-[34px] gap-1 px-2 pb-1.5">
        {tabs.map((t, i) => (
          <button
            key={t.url}
            type="button"
            onClick={() => onPick(i)}
            className={`flex flex-1 items-center justify-center gap-2 rounded-[8px] text-[13px] font-medium ${
              i === active
                ? 'bg-white text-[#1d1d1f] shadow-[0_0_0_0.5px_rgba(0,0,0,0.12),0_1px_2px_rgba(0,0,0,0.06)]'
                : 'text-[#6b6b70] hover:bg-black/[0.04]'
            }`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={t.icon} alt="" className="h-4 w-4 rounded-[4px]" />
            {t.title}
          </button>
        ))}
      </div>
    </div>
  );
}
