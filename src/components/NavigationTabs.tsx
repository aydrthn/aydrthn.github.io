import { useState } from 'react';
import { GlassLens } from '@/components/liquid-glass/glass-lens';

interface Props {
  links: { href: string; label: string }[];
  activeHref: string;
  path: string;
}

export default function NavigationTabs({ links, activeHref, path }: Props) {
  const [hovered, setHovered] = useState<string | null>(null);
  const [focused, setFocused] = useState<string | null>(null);
  const selected = hovered ?? focused ?? activeHref;

  return (
    <div className="nav-tabs" data-glass-host="" onPointerLeave={() => setHovered(null)}>
      <GlassLens value={selected} orientation="horizontal" />
      {links.map(({ href, label }) => (
        <a
          key={href}
          href={href}
          aria-label={label}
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
            {label === 'Back' && <span className="material-icon">arrow_back</span>}
            <span>{label}</span>
            {label === 'Blog' && <span className="material-icon">north_east</span>}
          </span>
        </a>
      ))}
    </div>
  );
}
