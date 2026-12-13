import { useState } from 'react';
import { GlassLayer } from '@/components/liquid-glass/glass-layer';
import { GlassLens } from '@/components/liquid-glass/glass-lens';

interface Props {
  links: { href: string; label: string }[];
  activeHref: string;
  path: string;
}

const icons: Record<string, string> = {
  Home: 'M3 10 12 3l9 7v9a2 2 0 0 1-2 2h-5v-7h-4v7H5a2 2 0 0 1-2-2z',
  About: 'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21a8 7 0 0 1 16 0Z',
  Projects: 'M4 4h6v6H4zm10 0h6v6h-6zM4 14h6v6H4zm10 0h6v6h-6z',
  Experience: 'M5 7h14q2 0 2 2v9q0 2-2 2H5q-2 0-2-2V9q0-2 2-2Zm4 0V4h6v3M3 12q9 4 18 0m-9 1v3',
  Blog: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  Essays: 'M4 16 17 3l4 4L8 20l-5 1Zm10-10 4 4',
  Notes: 'M5 3h14v18H5zM3 8h4m-4 4h4m-4 4h4m4-8h5m-5 4h5',
  Reviews: 'm12 2 3 6.5 7 1-5 5 1.2 7-6.2-3.4-6.2 3.4L7 14.5l-5-5 7-1Z',
  Archive: 'M3 4h18v5H3zM5 9v11h14V9m-9 4h4',
  Back: 'M20 12H4m7-7-7 7 7 7',
};

export default function NavigationTabs({ links, activeHref, path }: Props) {
  const [hovered, setHovered] = useState<string | null>(null);
  const [focused, setFocused] = useState<string | null>(null);
  const selected = hovered ?? focused ?? activeHref;

  return (
    <div className="nav-tabs" data-glass-host="" onPointerLeave={() => setHovered(null)}>
      <GlassLens value={selected} orientation="horizontal" />
      {/* Only the shell swells. The sliding lens needs unscaled link positions. */}
      <div className="nav-glass" aria-hidden="true" data-glass-host="">
        <GlassLayer trigger=".nav-tabs" pull={false} blur={8} />
      </div>
      {links.map(({ href, label }) => (
        <a
          key={href}
          href={href}
          aria-label={label}
          title={label}
          aria-current={href === activeHref ? (href === path ? 'page' : 'location') : undefined}
          onPointerEnter={(event) => {
            if (event.pointerType === 'mouse' && !event.buttons) setHovered(href);
          }}
          onFocus={(event) => {
            if (event.currentTarget.matches(':focus-visible')) {
              setHovered(null);
              setFocused(href);
            }
          }}
          onBlur={() => setFocused(null)}
        >
          {/* GlassLens measures tab faces. The accessible controls remain native links. */}
          <span role="tab" aria-hidden="true" className="nav-tab">
            {href === selected && <span data-glass-highlight="" />}
            <svg className="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d={icons[label]} />
            </svg>
            <span className="nav-label">
              {label === 'Back' && <span className="material-icon">arrow_back</span>}
              {label}
              {label === 'Blog' && <span className="material-icon">north_east</span>}
            </span>
          </span>
        </a>
      ))}
    </div>
  );
}
