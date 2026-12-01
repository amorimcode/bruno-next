import Link from 'next/link';
import { useEffect, useRef, useState, type ReactNode } from 'react';

/*
 * Um iPhone 17 Pro desenhado em HTML (moldura de titânio, Dynamic Island,
 * botões laterais) com uma tela inicial de verdade: os ícones são os apps que
 * eu publiquei. Tocar num ícone abre uma página no estilo da App Store, com os
 * prints da loja num carrossel; a barra de baixo (toque ou deslize para cima)
 * volta para o início, como no iOS.
 *
 * A tela é montada em pontos do iPhone (402 × 874) e a moldura inteira escala
 * por `--k`: assim tipografia e espaçamentos seguem as medidas do iOS.
 */

export type PhoneApp = {
  key: string;
  title: string;
  icon: string;
  plate?: string;
  tagline?: string;
  summary?: string;
  company?: string;
  platforms?: string[];
  period?: string;
  screens: { src: string; aspect: string }[];
  caseHref?: string;
  store?: string;
};

export type PhoneLabels = {
  back: string;
  company: string;
  platforms: string;
  period: string;
  readCase: string;
  store: string;
  role: string;
  schedule: string;
  search: string;
  about: string;
  aboutApp: string;
};

const SCREEN = { w: 402, h: 874 };
const BEZEL = 7;
const FRAME = 4;
const OUTER = { w: SCREEN.w + 2 * (BEZEL + FRAME), h: SCREEN.h + 2 * (BEZEL + FRAME) };
const BLUE = '#0a84ff';

export default function PhoneShowcase({
  apps,
  labels,
  head,
  photo,
  name
}: {
  apps: PhoneApp[];
  labels: PhoneLabels;
  head: ReactNode;
  photo: string;
  name: string;
}) {
  const section = useRef<HTMLElement>(null);
  const device = useRef<HTMLDivElement>(null);
  const screenRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState<number | null>(null);
  const [shown, setShown] = useState(false);
  const [origin, setOrigin] = useState('50% 50%');
  const closeTimer = useRef<number>();

  // Entrada presa à rolagem: o aparelho chega girado e termina de frente.
  // Um laço de rAF só enquanto a seção está na tela, com amortecimento por
  // tempo; parado de frente, a transformação vira `none` (camada nítida).
  useEffect(() => {
    const host = section.current;
    const el = device.current;
    if (!host || !el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0;
    let last = 0;
    let target = 0;
    let current = -1;
    const measure = () => {
      const r = host.getBoundingClientRect();
      const vh = window.innerHeight;
      // 0 quando o topo da seção entra pela base da tela, 1 quando chega a 15% do topo.
      target = Math.min(1, Math.max(0, (vh - r.top) / (vh * 0.85)));
    };
    const apply = (p: number) => {
      if (p >= 0.999) {
        el.style.transform = 'none';
        el.style.willChange = 'auto';
        return;
      }
      const e = 1 - Math.pow(1 - p, 3);
      el.style.willChange = 'transform';
      el.style.transform = `translate3d(0, ${(1 - e) * 120}px, 0) rotateX(${(1 - e) * 14}deg) rotateY(${(e - 1) * 28}deg) scale(${0.9 + 0.1 * e})`;
    };
    const loop = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      const prev = current;
      if (current < 0) current = target;
      else current += (target - current) * (1 - Math.exp(-dt * 10));
      if (Math.abs(target - current) < 0.0005) current = target;
      if (current !== prev) apply(current);
      raf = requestAnimationFrame(loop);
    };
    const io = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(raf);
      raf = 0;
      last = 0;
      if (entry.isIntersecting) raf = requestAnimationFrame(loop);
    });
    measure();
    apply(target);
    io.observe(host);
    window.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('resize', measure);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener('scroll', measure);
      window.removeEventListener('resize', measure);
    };
  }, []);

  const launch = (i: number, from?: HTMLElement | null) => {
    window.clearTimeout(closeTimer.current);
    const s = screenRef.current;
    if (s && from) {
      const a = s.getBoundingClientRect();
      const b = from.getBoundingClientRect();
      const x = ((b.left + b.width / 2 - a.left) / a.width) * 100;
      const y = ((b.top + b.height / 2 - a.top) / a.height) * 100;
      setOrigin(`${x.toFixed(1)}% ${y.toFixed(1)}%`);
    } else {
      setOrigin('50% 50%');
    }
    setOpen(i);
    setShown(false);
    requestAnimationFrame(() => requestAnimationFrame(() => setShown(true)));
  };

  const home = () => {
    setShown(false);
    closeTimer.current = window.setTimeout(() => setOpen(null), 420);
  };

  const iconEls = useRef<(HTMLButtonElement | null)[]>([]);
  const openFromList = (i: number) => {
    // No celular, a lista fica abaixo do aparelho: traz o aparelho de volta à vista.
    const d = device.current;
    if (d) {
      const r = d.getBoundingClientRect();
      if (r.top < 0 || r.bottom > window.innerHeight) d.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    if (open !== null) {
      setShown(false);
      window.setTimeout(() => launch(i, iconEls.current[i]), 260);
    } else launch(i, iconEls.current[i]);
  };

  const dock = apps.slice(0, 4);
  const grid = apps.slice(4);

  return (
    <section ref={section} id="apps" className="relative overflow-hidden">
      <div className="mx-auto grid w-full max-w-wrap items-center gap-14 px-6 py-24 sm:py-32 lg:grid-cols-12">
        <div className="lg:col-span-6">
          {head}
          <ul className="mt-10 hidden border-t border-line lg:block">
            {apps.map((app, i) => (
              <li key={app.key} className="border-b border-line">
                <button
                  type="button"
                  onClick={() => openFromList(i)}
                  aria-pressed={open === i}
                  className={`group -mx-3 flex w-[calc(100%+1.5rem)] items-center gap-3.5 rounded-xl px-3 py-2.5 text-left transition-colors duration-150 ${
                    open === i ? 'bg-surface2' : 'hover:bg-surface2'
                  }`}
                >
                  <AppIcon app={app} size={32} />
                  <span className="text-[15px] font-medium">{app.title}</span>
                  <span className="ml-auto truncate pl-4 text-[13px] text-muted">
                    {app.company ?? labels.store}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex justify-center lg:col-span-6" style={{ perspective: 1600 }}>
          <div ref={device}>
            <div
              className="[--k:0.74] sm:[--k:0.82] lg:[--k:0.86]"
              style={{
                width: `calc(${OUTER.w}px * var(--k))`,
                height: `calc(${OUTER.h}px * var(--k))`
              }}
            >
              <div
                style={{
                  width: OUTER.w,
                  height: OUTER.h,
                  transform: 'scale(var(--k))',
                  transformOrigin: '0 0'
                }}
              >
                <Frame>
                  <div
                    ref={screenRef}
                    className="absolute overflow-hidden bg-black"
                    style={{
                      left: FRAME + BEZEL,
                      top: FRAME + BEZEL,
                      width: SCREEN.w,
                      height: SCREEN.h,
                      borderRadius: 55,
                      fontFamily: '-apple-system, "SF Pro Text", "Helvetica Neue", Arial, sans-serif'
                    }}
                  >
                    <HomeScreen
                      apps={apps}
                      dock={dock}
                      grid={grid}
                      labels={labels}
                      photo={photo}
                      name={name}
                      dim={open !== null && shown}
                      onOpen={launch}
                      iconRef={(i, el) => (iconEls.current[i] = el)}
                    />
                    {open !== null ? (
                      <div
                        className="absolute inset-0 overflow-hidden bg-white"
                        style={{
                          transformOrigin: origin,
                          transform: shown ? 'none' : 'scale(0.14)',
                          opacity: shown ? 1 : 0,
                          borderRadius: shown ? 55 : 90,
                          transition:
                            'transform .46s cubic-bezier(.2,.9,.25,1), opacity .3s ease, border-radius .46s ease'
                        }}
                      >
                        <AppPage app={apps[open]} labels={labels} onBack={home} />
                      </div>
                    ) : null}
                    <StatusBar dark={open !== null && shown} />
                    {/* Dynamic Island */}
                    <div
                      className="absolute left-1/2 -translate-x-1/2 rounded-full bg-black"
                      style={{ top: 11, width: 126, height: 37 }}
                    >
                      <span
                        className="absolute rounded-full"
                        style={{ right: 14, top: 12, width: 13, height: 13, background: 'radial-gradient(circle at 35% 35%, #2b3550, #0b0f1a 60%)' }}
                      />
                    </div>
                    <HomeBar dark={open !== null && shown} onHome={open !== null ? home : undefined} />
                    {/* Reflexo do vidro */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background:
                          'linear-gradient(125deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0.04) 28%, rgba(255,255,255,0) 40%)'
                      }}
                    />
                  </div>
                </Frame>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Moldura de titânio, borda preta e os botões laterais. */
function Frame({ children }: { children: ReactNode }) {
  const btn = (style: React.CSSProperties) => (
    <span
      aria-hidden="true"
      className="absolute rounded-[2px]"
      style={{ background: 'linear-gradient(90deg, #8d8f94, #d9dbdf 45%, #7c7e83)', ...style }}
    />
  );
  return (
    <div className="relative" style={{ width: OUTER.w, height: OUTER.h }}>
      {btn({ left: -3, top: 196, width: 4, height: 34 })}
      {btn({ left: -3, top: 252, width: 4, height: 62 })}
      {btn({ left: -3, top: 326, width: 4, height: 62 })}
      {btn({ right: -3, top: 268, width: 4, height: 96 })}
      {btn({ right: -2, top: 560, width: 3, height: 74, opacity: 0.8 })}
      <div
        className="absolute inset-0"
        style={{
          borderRadius: 66,
          background: 'linear-gradient(140deg, #e2e3e6 0%, #9a9ca1 22%, #f1f2f4 48%, #8c8e93 76%, #d6d7da 100%)',
          boxShadow:
            '0 50px 100px -30px rgba(20,14,6,0.45), 0 30px 60px -40px rgba(20,14,6,0.5), inset 0 0 0 1px rgba(255,255,255,0.5)'
        }}
      />
      <div className="absolute bg-black" style={{ inset: FRAME, borderRadius: 62 }} />
      {children}
    </div>
  );
}

function AppIcon({ app, size, radius }: { app: PhoneApp; size: number; radius?: number }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={app.icon}
      alt=""
      width={size}
      height={size}
      draggable={false}
      className="shrink-0 object-cover"
      style={{
        width: size,
        height: size,
        borderRadius: radius ?? size * 0.225,
        background: app.plate ?? '#fff',
        boxShadow: '0 0 0 0.5px rgba(0,0,0,0.12)'
      }}
    />
  );
}

function StatusBar({ dark }: { dark: boolean }) {
  const c = dark ? '#000' : '#fff';
  return (
    <div
      className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between"
      style={{ height: 54, padding: '4px 34px 0 52px', color: c, transition: 'color .3s' }}
    >
      <span style={{ fontSize: 17, fontWeight: 600, letterSpacing: -0.2 }}>9:41</span>
      <span className="flex items-center" style={{ gap: 7 }}>
        <svg width="19" height="12" viewBox="0 0 19 12" fill={c}>
          <rect x="0" y="8" width="3.2" height="4" rx="1" />
          <rect x="5" y="5.5" width="3.2" height="6.5" rx="1" />
          <rect x="10" y="3" width="3.2" height="9" rx="1" />
          <rect x="15" y="0" width="3.2" height="12" rx="1" />
        </svg>
        <svg width="17" height="12" viewBox="0 0 17 12" fill={c}>
          <path d="M8.5 2.3c2.4 0 4.6.9 6.3 2.5l1.2-1.3A10.6 10.6 0 0 0 8.5.5 10.6 10.6 0 0 0 1 3.5l1.2 1.3a8.9 8.9 0 0 1 6.3-2.5zm0 3.6c1.4 0 2.7.5 3.7 1.4l1.2-1.3a7.2 7.2 0 0 0-9.8 0l1.2 1.3c1-.9 2.3-1.4 3.7-1.4zm0 3.5c.5 0 1 .2 1.3.5L8.5 11.3 7.2 9.9c.3-.3.8-.5 1.3-.5z" />
        </svg>
        <svg width="27" height="13" viewBox="0 0 27 13" fill="none">
          <rect x="0.5" y="0.5" width="23" height="12" rx="3.8" stroke={c} strokeOpacity="0.4" />
          <rect x="2" y="2" width="20" height="9" rx="2.5" fill={c} />
          <path d="M25 4.5v4c.8-.3 1.3-1.1 1.3-2s-.5-1.7-1.3-2z" fill={c} fillOpacity="0.45" />
        </svg>
      </span>
    </div>
  );
}

function HomeBar({ dark, onHome }: { dark: boolean; onHome?: () => void }) {
  const start = useRef<number | null>(null);
  return (
    <button
      type="button"
      aria-label="Home"
      disabled={!onHome}
      onClick={onHome}
      onPointerDown={(e) => (start.current = e.clientY)}
      onPointerUp={(e) => {
        if (start.current !== null && start.current - e.clientY > 24) onHome?.();
        start.current = null;
      }}
      className="absolute inset-x-0 bottom-0 flex items-end justify-center disabled:cursor-default"
      style={{ height: 34, paddingBottom: 8, cursor: onHome ? 'pointer' : 'default' }}
    >
      <span
        className="block rounded-full"
        style={{ width: 139, height: 5, background: dark ? '#000' : '#fff', transition: 'background .3s' }}
      />
    </button>
  );
}

function HomeScreen({
  apps,
  dock,
  grid,
  labels,
  photo,
  name,
  dim,
  onOpen,
  iconRef
}: {
  apps: PhoneApp[];
  dock: PhoneApp[];
  grid: PhoneApp[];
  labels: PhoneLabels;
  photo: string;
  name: string;
  dim: boolean;
  onOpen: (i: number, from?: HTMLElement | null) => void;
  iconRef: (i: number, el: HTMLButtonElement | null) => void;
}) {
  // Vidro sem backdrop-filter: o papel de parede é fixo, então um branco
  // translúcido com brilho na borda dá o mesmo efeito sem custo de GPU.
  const glass: React.CSSProperties = {
    background: 'linear-gradient(180deg, rgba(255,255,255,0.26), rgba(255,255,255,0.14))',
    boxShadow: 'inset 0 0 0 0.5px rgba(255,255,255,0.4), inset 0 1px 0 rgba(255,255,255,0.35)'
  };
  const tile = (app: PhoneApp, label: boolean) => {
    const i = apps.indexOf(app);
    return (
      <button
        key={app.key}
        ref={(el) => iconRef(i, el)}
        type="button"
        onClick={(e) => onOpen(i, e.currentTarget)}
        className="flex flex-col items-center transition-transform active:scale-90"
        style={{ gap: 6, width: 72 }}
      >
        <AppIcon app={app} size={64} radius={15} />
        {label ? (
          <span
            className="w-full truncate text-center text-white"
            style={{ fontSize: 12, fontWeight: 500, textShadow: '0 1px 2px rgba(0,0,0,0.35)' }}
          >
            {app.title}
          </span>
        ) : null}
      </button>
    );
  };

  return (
    <div
      className="absolute inset-0"
      style={{
        transform: dim ? 'scale(0.92)' : 'none',
        opacity: dim ? 0 : 1,
        visibility: dim ? 'hidden' : 'visible',
        transition: 'transform .46s cubic-bezier(.2,.9,.25,1), opacity .46s ease-out, visibility .46s',
        // Papel de parede discreto (grafite com um brilho quente): quem dá cor são os ícones.
        background:
          'radial-gradient(90% 55% at 80% 8%, rgba(255,160,110,0.55) 0%, rgba(255,160,110,0) 60%), radial-gradient(80% 60% at 0% 60%, rgba(120,140,190,0.35) 0%, rgba(120,140,190,0) 65%), linear-gradient(180deg, #4a4c55 0%, #2a2c33 55%, #17181c 100%)'
      }}
    >
      {/* Widget: cartão de contato */}
      <div className="absolute" style={{ left: 24, right: 24, top: 72 }}>
        <div className="flex items-center" style={{ ...glass, borderRadius: 26, padding: 16, gap: 14 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo} alt="" className="object-cover" style={{ width: 64, height: 64, borderRadius: 999 }} />
          <div className="min-w-0 text-white">
            <div style={{ fontSize: 18, fontWeight: 700, letterSpacing: -0.3 }}>{name}</div>
            <div style={{ fontSize: 13, opacity: 0.85 }}>{labels.role}</div>
            <Link
              href="/schedule"
              className="mt-2 inline-flex items-center rounded-full bg-white text-black"
              style={{ fontSize: 13, fontWeight: 600, padding: '5px 12px' }}
            >
              {labels.schedule}
            </Link>
          </div>
        </div>
        <div className="text-center text-white" style={{ fontSize: 12, fontWeight: 500, marginTop: 6, opacity: 0.9 }}>
          {labels.about}
        </div>
      </div>

      {/* Grade de apps */}
      <div className="absolute grid grid-cols-4" style={{ left: 22, right: 22, top: 226, rowGap: 22, justifyItems: 'center' }}>
        {grid.map((app) => tile(app, true))}
      </div>

      {/* Busca */}
      <div
        className="absolute left-1/2 flex -translate-x-1/2 items-center text-white"
        style={{ ...glass, bottom: 134, height: 30, padding: '0 14px', gap: 5, borderRadius: 99, fontSize: 13, fontWeight: 600 }}
      >
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round">
          <circle cx="5" cy="5" r="3.8" />
          <path d="M8 8l3 3" />
        </svg>
        {labels.search}
      </div>

      {/* Dock */}
      <div
        className="absolute flex items-center justify-around"
        style={{ ...glass, left: 14, right: 14, bottom: 22, height: 96, borderRadius: 38, padding: '0 12px' }}
      >
        {dock.map((app) => tile(app, false))}
      </div>
    </div>
  );
}

// Vidro líquido do iOS. O desfoque fica só nestes controles pequenos (e só
// com um app aberto), então custa pouco.
const GLASS: React.CSSProperties = {
  background: 'rgba(255,255,255,0.7)',
  backdropFilter: 'blur(14px) saturate(1.8)',
  WebkitBackdropFilter: 'blur(14px) saturate(1.8)',
  boxShadow:
    '0 0 0 0.5px rgba(0,0,0,0.08), 0 8px 24px -6px rgba(0,0,0,0.18), inset 0 1px 0 rgba(255,255,255,0.9), inset 0 -1px 0 rgba(0,0,0,0.04)'
};

function Glyph({ d, size = 22, color = 'currentColor', w = 1.9 }: { d: string; size?: number; color?: string; w?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

const ICONS = {
  back: 'M15 5l-7 7 7 7',
  share: 'M12 3v12M8 7l4-4 4 4M6 11v8a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-8',
  today: 'M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM8 9h8M8 13h5',
  games: 'M7 9h10a4 4 0 0 1 0 8l-2-2H9l-2 2a4 4 0 0 1 0-8zM8 13h2M9 12v2M15.5 12.5h.01',
  apps: 'M5 4h5v5H5zM14 4h5v5h-5zM5 15h5v5H5zM14 15h5v5h-5z',
  arcade: 'M12 3l2.5 5 5.5.8-4 3.9.9 5.5-4.9-2.6-4.9 2.6.9-5.5-4-3.9 5.5-.8z',
  search: 'M10.5 4a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13zM20 20l-4.8-4.8'
};

function AppPage({ app, labels, onBack }: { app: PhoneApp; labels: PhoneLabels; onBack: () => void }) {
  const strip = useRef<HTMLDivElement>(null);
  // Arrastar com o mouse rola os prints (no toque, a rolagem é nativa).
  const drag = useRef<{ x: number; left: number } | null>(null);
  const info = [
    app.company ? [labels.company, app.company] : null,
    app.platforms?.length ? [labels.platforms, app.platforms.join(' · ')] : null,
    app.period ? [labels.period, app.period] : null
  ].filter(Boolean) as [string, string][];
  const endDrag = () => {
    drag.current = null;
    if (strip.current) strip.current.style.scrollSnapType = 'x mandatory';
  };

  return (
    <div className="absolute inset-0 bg-white text-black">
      <div className="absolute inset-0 overflow-y-auto overscroll-contain" style={{ paddingTop: 108, paddingBottom: 120, scrollbarWidth: 'none' }}>
        {/* Cabeçalho do produto */}
        <div className="flex" style={{ padding: '0 20px', gap: 16 }}>
          <AppIcon app={app} size={118} radius={27} />
          <div className="flex min-w-0 flex-col justify-center">
            <div style={{ fontSize: 24, fontWeight: 700, letterSpacing: -0.5, lineHeight: 1.1 }}>{app.title}</div>
            {app.tagline ? (
              <div
                className="overflow-hidden"
                style={{ color: '#8a8a8e', fontSize: 14, lineHeight: 1.3, marginTop: 4, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}
              >
                {app.tagline}
              </div>
            ) : null}
            <div className="flex items-center" style={{ gap: 10, marginTop: 12 }}>
              {app.caseHref ? (
                <Link
                  href={app.caseHref}
                  className="rounded-full text-white transition-transform duration-150 active:scale-[0.96]"
                  style={{ background: BLUE, fontSize: 15, fontWeight: 600, padding: '7px 18px' }}
                >
                  {labels.readCase}
                </Link>
              ) : null}
              {app.store ? (
                <a
                  href={app.store}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full transition-transform duration-150 active:scale-[0.96]"
                  style={
                    app.caseHref
                      ? { background: 'rgba(10,132,255,0.12)', color: BLUE, fontSize: 15, fontWeight: 600, padding: '7px 16px' }
                      : { background: BLUE, color: '#fff', fontSize: 15, fontWeight: 600, padding: '7px 18px' }
                  }
                >
                  {labels.store}
                </a>
              ) : null}
            </div>
          </div>
        </div>

        {/* Faixa de informações, como na App Store */}
        {info.length ? (
          <div className="flex" style={{ margin: '22px 0 0', padding: '12px 0', borderTop: '0.5px solid #e3e3e6', borderBottom: '0.5px solid #e3e3e6' }}>
            {info.map(([k, v], i) => (
              <div key={k} className="min-w-0 flex-1 text-center" style={{ borderLeft: i ? '0.5px solid #e3e3e6' : undefined, padding: '0 8px' }}>
                <div className="truncate" style={{ color: '#8a8a8e', fontSize: 11, fontWeight: 600, letterSpacing: 0.2, textTransform: 'uppercase' }}>
                  {k}
                </div>
                <div className="truncate" style={{ color: '#3c3c43', fontSize: 15, fontWeight: 700, marginTop: 4 }}>
                  {v}
                </div>
              </div>
            ))}
          </div>
        ) : null}

        {app.screens.length ? (
          <div
            ref={strip}
            className="flex overflow-x-auto"
            style={{ gap: 10, padding: '18px 20px 4px', scrollSnapType: 'x mandatory', scrollPadding: 20, scrollbarWidth: 'none', cursor: 'grab' }}
            onPointerDown={(e) => {
              if (e.pointerType !== 'mouse' || !strip.current) return;
              drag.current = { x: e.clientX, left: strip.current.scrollLeft };
              strip.current.style.scrollSnapType = 'none';
            }}
            onPointerMove={(e) => {
              if (!drag.current || !strip.current) return;
              strip.current.scrollLeft = drag.current.left - (e.clientX - drag.current.x) * 1.2;
            }}
            onPointerUp={endDrag}
            onPointerLeave={endDrag}
          >
            {app.screens.map((sc) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={sc.src}
                src={sc.src}
                alt=""
                draggable={false}
                loading="lazy"
                className="shrink-0 select-none object-cover"
                style={{ height: 420, aspectRatio: sc.aspect, borderRadius: 22, scrollSnapAlign: 'start', boxShadow: '0 0 0 0.5px rgba(0,0,0,0.1)' }}
              />
            ))}
          </div>
        ) : null}

        {app.summary ? (
          <div style={{ padding: '22px 20px 0' }}>
            <div style={{ fontSize: 20, fontWeight: 700, letterSpacing: -0.3 }}>{labels.aboutApp}</div>
            <p style={{ fontSize: 15, lineHeight: 1.45, color: '#3c3c43', marginTop: 8 }}>{app.summary}</p>
          </div>
        ) : null}
      </div>

      {/* Esmaecimento nas bordas, como o scroll edge effect do iOS */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0"
        style={{ height: 112, background: 'linear-gradient(180deg, #fff 55%, rgba(255,255,255,0))' }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0"
        style={{ height: 150, background: 'linear-gradient(0deg, #fff 35%, rgba(255,255,255,0))' }}
      />

      {/* Botões de vidro flutuantes: voltar e compartilhar */}
      <button
        type="button"
        onClick={onBack}
        aria-label={labels.back}
        className="absolute flex items-center justify-center rounded-full transition-transform duration-150 active:scale-[0.96]"
        style={{ ...GLASS, left: 16, top: 58, width: 44, height: 44, color: '#1c1c1e' }}
      >
        <Glyph d={ICONS.back} size={22} w={2.4} />
      </button>
      {app.store ? (
        <a
          href={app.store}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={labels.store}
          className="absolute flex items-center justify-center rounded-full transition-transform duration-150 active:scale-[0.96]"
          style={{ ...GLASS, right: 16, top: 58, width: 44, height: 44, color: '#1c1c1e' }}
        >
          <Glyph d={ICONS.share} size={20} w={2} />
        </a>
      ) : null}

      {/* Barra de abas flutuante (App Store), com a busca num círculo à parte */}
      <div className="pointer-events-none absolute inset-x-0 flex items-center justify-between" style={{ bottom: 30, padding: '0 16px' }}>
        <div className="flex items-center rounded-full" style={{ ...GLASS, height: 62, padding: '0 6px', gap: 2 }}>
          {(
            [
              ['today', 'Today'],
              ['games', 'Games'],
              ['apps', 'Apps'],
              ['arcade', 'Arcade']
            ] as const
          ).map(([k, label]) => {
            const on = k === 'apps';
            return (
              <span
                key={k}
                className="flex flex-col items-center justify-center rounded-full"
                style={{ width: 66, height: 52, gap: 2, color: on ? BLUE : '#1c1c1e', background: on ? 'rgba(0,0,0,0.06)' : 'transparent' }}
              >
                <Glyph d={ICONS[k]} size={22} w={on ? 2.2 : 1.8} />
                <span style={{ fontSize: 10, fontWeight: 600 }}>{label}</span>
              </span>
            );
          })}
        </div>
        <span className="flex items-center justify-center rounded-full" style={{ ...GLASS, width: 62, height: 62, color: '#1c1c1e' }}>
          <Glyph d={ICONS.search} size={24} w={2} />
        </span>
      </div>
    </div>
  );
}
