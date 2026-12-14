import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { GlassButton } from '@/components/liquid-glass/glass-button';
import { GlassLayer } from '@/components/liquid-glass/glass-layer';
import { COHESION, DESIGN_HEIGHT, getGlassEngine, SPRINGS, stepSpring } from '@/components/liquid-glass/engine';

// The sticky theme button must not fuse with cards scrolling underneath it.
COHESION.on = false;

const modes = ['auto', 'light', 'dark'] as const;
type Mode = typeof modes[number];
const labels = { auto: 'Auto', light: 'Light', dark: 'Dark' };
const icons = {
  auto: <><rect x="3" y="4" width="18" height="13" rx="2" /><path d="M8 21h8m-4-4v4" /></>,
  light: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5" /></>,
  dark: <path d="M20.5 14A9 9 0 0 1 10 3.5 9 9 0 1 0 20.5 14Z" />,
};

export function ThemeToggle() {
  const [mode, setMode] = useState<Mode | null>(null);
  useEffect(() => {
    const saved = document.documentElement.dataset.themeMode;
    setMode(saved === 'light' || saved === 'dark' ? saved : 'auto');
  }, []);

  useEffect(() => {
    if (!mode) return;
    const media = matchMedia('(prefers-color-scheme: dark)');
    const update = () => {
      document.documentElement.dataset.themeMode = mode;
      document.documentElement.dataset.theme = mode === 'dark' || (mode === 'auto' && media.matches) ? 'dark' : 'light';
    };
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, [mode]);

  const current = mode ?? 'auto';
  const next = modes[(modes.indexOf(current) + 1) % modes.length];
  const label = `Theme: ${labels[current]}. Switch to ${labels[next]} mode`;
  return (
    <GlassButton
      className={`theme-toggle w-10 !px-0 ${mode ? '' : 'invisible'}`}
      aria-label={label}
      title={label}
      onClick={() => {
        setMode(next);
        try { localStorage.setItem('theme', next); } catch {}
      }}
      icon={
        <svg key={current} aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          {icons[current]}
        </svg>
      }
    />
  );
}

export function ProjectLink() {
  return (
    <GlassButton
      asChild
      size="lg"
      material="tinted"
      className="bg-blue-600 text-white"
      icon={
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 18 18 6M6 6h12v12" />
        </svg>
      }
    >
      <a href="/projects/">Explore projects</a>
    </GlassButton>
  );
}

interface ActionButtonProps {
  href: string;
  label: string;
  children: ReactNode;
}

// Keep the Action Button's press-to-merge droplet on a native navigation link.
export function ActionButton({ href, label, children }: ActionButtonProps) {
  return (
    <a href={href} data-glass-host="" className="action-button">
      <GlassLayer droplet="apart" />
      {label}
      <span aria-hidden="true" data-glass-drop="">{children}</span>
    </a>
  );
}

interface CardButtonProps {
  children: ReactNode;
  href?: string;
  className?: string;
}

// The shader measures the rim in units of card height. Keep its base width
// in CSS pixels even when a project stacks vertically on a narrow screen.
const rimWidthPx = 0.92;

// GlassLayer draws most of the swell outside the DOM box. Track that extra
// distance on the same frames so the inset artwork stays inside the rim.
function bindThumbnail(host: HTMLElement | null) {
  if (!host?.querySelector('[data-card-thumbnail]')) return;
  const engine = getGlassEngine();
  if (!engine) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const horizontal = { x: 0, v: 0 };
  const vertical = { x: 0, v: 0 };
  const press = { x: 0, v: 0 };
  const scale = { x: 1, v: 0 };
  let hover = 0;
  let down = 0;
  let stop: (() => void) | undefined;

  const step = (dt: number) => {
    const w = host.offsetWidth;
    const h = host.offsetHeight;
    // Button geometry from GlassLayer: 8% of height per edge, with at
    // most 6px per side already accounted for by the host's CSS scale.
    const limit = 12 / Math.max(1, w);
    const pressScale = Math.min(0.08, limit);
    const target = 1 + (down ? pressScale : hover * Math.min(0.04, limit));
    const x = stepSpring(horizontal, hover, SPRINGS.hoverX, dt);
    const y = stepSpring(vertical, hover, SPRINGS.hoverY, dt);
    const p = stepSpring(press, down, SPRINGS.press, dt);
    const s = stepSpring(scale, target, SPRINGS.press, dt);
    const delta = (1 + pressScale * press.x - scale.x) / 2;
    const inset = (size: number, growth: number) =>
      `${(-(h * 0.08 * growth + size * delta) / scale.x).toFixed(2)}px`;
    host.style.setProperty('--art-x', inset(w, horizontal.x));
    host.style.setProperty('--art-y', inset(h, vertical.x));
    host.style.setProperty('--art-press', press.x.toFixed(4));
    host.style.setProperty('--art-hover', vertical.x.toFixed(4));
    return x || y || p || s;
  };

  const events = new AbortController();
  const update = (event: PointerEvent) => {
    if (event.type === 'pointerenter') hover = Number(event.pointerType === 'mouse');
    if (event.type === 'pointerleave') hover = 0;
    if (event.type !== 'pointerenter') down = Number(event.type === 'pointerdown');
    if (!reduced.matches) stop = engine.drive(step);
  };
  const reset = () => {
    stop?.();
    Object.assign(scale, { x: 1, v: 0 });
    for (const spring of [horizontal, vertical, press]) spring.x = spring.v = 0;
    for (const key of ['--art-x', '--art-y', '--art-press', '--art-hover']) host.style.removeProperty(key);
  };
  reduced.addEventListener('change', reset, { signal: events.signal });
  for (const name of ['pointerenter', 'pointerleave', 'pointerdown', 'pointerup', 'pointercancel'] as const) {
    host.addEventListener(name, update, { signal: events.signal });
  }
  return () => {
    events.abort();
    reset();
  };
}

// Use the button's layer directly to tune only the cards' rim. Keep project
// source links independent and leave the surrounding content selectable.
export function CardButton({ children, href, className = '' }: CardButtonProps) {
  const Host = href ? 'a' : 'div';
  const [optics, setOptics] = useState({ rimWidth: rimWidthPx });
  const bindCard = useCallback((host: HTMLElement | null) => {
    if (!host) return;
    const measure = () => {
      const rimWidth = rimWidthPx * DESIGN_HEIGHT / Math.max(1, host.offsetHeight);
      setOptics(current => current.rimWidth === rimWidth ? current : { rimWidth });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(host, { box: 'border-box' });
    const unbind = bindThumbnail(host);
    return () => {
      observer.disconnect();
      unbind?.();
    };
  }, []);
  return (
    <Host
      ref={bindCard}
      href={href}
      data-glass-host=""
      className={`card-button rounded-[24px] border border-black/10 bg-white/60 text-neutral-900 shadow-sm backdrop-blur-md dark:border-white/15 dark:bg-white/10 dark:text-white data-[glass-tone=dark]:text-white data-[glass-tone=light]:text-neutral-900 ${className}`}
    >
      <GlassLayer optics={optics} pull={Boolean(href)} />
      {children}
    </Host>
  );
}
