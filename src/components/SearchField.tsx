import { useEffect, useMemo, useRef, useState } from 'react';
import { GlassSearch, type GlassSearchItem, type GlassSearchLayer } from '@/components/liquid-glass/glass-search';
import { loadBodies, normalize, snippet, type SearchPage } from '@/scripts/site-search';

const symbols: Record<string, string> = {
  Pages: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  Reviews: 'm12 2 3 6.5 7 1-5 5 1 7-6-3.5-6 3.5 1-7-5-5 7-1z',
  Notes: 'M5 3h14v14l-4 4H5zM9 8h6m-6 4h6m0 9v-5h4',
  Essays: 'M4 20h4L21 7l-4-4L4 16zM14 6l4 4',
  Archive: 'M3 4h18v5H3zM5 9v11h14V9m-9 5h4',
};

function searchLayers(pages: SearchPage[], bodies: Map<string, string>, query: string) {
  const groups = new Map<string, GlassSearchLayer & { items: GlassSearchItem[] }>();
  const tokens = normalize(query).split(/\s+/).filter(Boolean);
  for (const page of pages) {
    const { href, title, description, section, tags = [] } = page;
    let layer = groups.get(section);
    if (!layer) {
      layer = {
        value: section, label: section, items: [],
        icon: (
          <svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" fill="none">
            <path d={symbols[section]} />
          </svg>
        ),
      };
      groups.set(section, layer);
    }
    const body = bodies.get(href) ?? '';
    const meta = [section, ...tags, description ?? ''];
    // GlassSearch ranks labels and keywords. Include the whole query when its
    // separate words match across the title, tags and rendered page body.
    const text = tokens.length ? normalize([title, ...meta, body].join(' ')) : '';
    const match = tokens.length > 0 && tokens.every((token) => text.includes(token));
    layer.items.push({
      value: href, label: title, keywords: match ? [...meta, query] : meta,
      description: match && body ? snippet(body, tokens) : description ?? href,
    });
  }
  return [...groups.values()];
}

export default function SearchField({ pages, label }: { pages: SearchPage[]; label: string }) {
  const [bodies, setBodies] = useState(() => new Map<string, string>());
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState('');
  const [layer, setLayer] = useState<string | null>(null);
  const [session, setSession] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const request = useRef<AbortController | null>(null);
  const layers = useMemo(() => searchLayers(pages, bodies, query), [pages, bodies, query]);

  function index(retry = false) {
    if (request.current && !retry) return;
    request.current = new AbortController();
    const { signal } = request.current;
    setLoading(true);
    setFailed(false);
    void loadBodies(
      pages.filter(({ href }) => !bodies.has(href)),
      signal,
      (href, text) => setBodies((before) => new Map(before).set(href, text)),
      () => setFailed(true),
    ).then(() => { if (!signal.aborted) setLoading(false); });
  }

  useEffect(() => () => request.current?.abort(), []);

  // The kit manages keyboard navigation. Dismiss its inline results when
  // someone moves on to another control or taps elsewhere on the page.
  const active = Boolean(query || layer);
  useEffect(() => {
    if (!active) return;
    const dismiss = (event: Event) => {
      if (event.target instanceof Node && root.current?.contains(event.target)) return;
      setQuery('');
      setLayer(null);
      setSession((id) => id + 1);
    };
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('focusin', dismiss);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('focusin', dismiss);
    };
  }, [active]);

  return (
    <div ref={root} onFocusCapture={() => index()} onPointerDownCapture={() => index()}>
      <GlassSearch
        key={session}
        className="!w-full"
        layers={layers}
        label={label}
        placeholder={label + '…'}
        onQueryChange={setQuery}
        onLayerChange={setLayer}
        onAction={({ value }) => window.location.assign(value)}
        empty={loading ? 'Searching page and article content…' : 'No matching pages or articles found.'}
      />
      {active && failed && !loading && (
        <button type="button" className="search-retry" onClick={() => index(true)}>
          Search incomplete. Retry unavailable pages
        </button>
      )}
    </div>
  );
}
