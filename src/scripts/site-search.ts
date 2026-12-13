export type SearchPage = { href: string; title: string; section: string; description?: string; tags?: string[] };

export const normalize = (text: string) => text.normalize('NFKC').toLocaleLowerCase();

// Index rendered content, so edits to pages and Markdown are searchable without
// maintaining another copy of their text or interpreting Astro source files.
function pageText(document: Document): string {
  const main = document.querySelector('#main')?.cloneNode(true) as HTMLElement | undefined;
  if (!main) throw new Error('The page has no searchable main content.');
  main.querySelectorAll('script, style, noscript, template, canvas, svg, [hidden], [aria-hidden="true"], .site-search').forEach((node) => node.remove());
  main.querySelectorAll('br, p, div, section, article, h1, h2, h3, h4, h5, h6, li, dt, dd, tr, pre, blockquote, span, a, time').forEach((node) => node.append(' '));
  return (main.textContent ?? '').replace(/\s+/g, ' ').trim();
}

export function snippet(text: string, tokens: string[]): string {
  const folded = normalize(text);
  const positions = tokens.map((token) => folded.indexOf(token)).filter((index) => index >= 0);
  const match = positions.length ? Math.min(...positions) : 0;
  let start = Math.max(0, match - 42);
  if (start > 0) {
    const boundary = text.indexOf(' ', start);
    if (boundary >= 0 && boundary < match) start = boundary + 1;
  }
  const end = Math.min(text.length, Math.max(start + 150, match + (tokens[0]?.length ?? 0)));
  return `${start ? '…' : ''}${text.slice(start, end)}${end < text.length ? '…' : ''}`;
}

// Populate the full-text index on demand, keeping page requests bounded on mobile.
export async function loadBodies(
  pages: SearchPage[],
  signal: AbortSignal,
  loaded: (href: string, text: string) => void,
  failed: (href: string) => void,
) {
  let cursor = 0;
  async function worker() {
    while (!signal.aborted && cursor < pages.length) {
      const { href } = pages[cursor++];
      const controller = new AbortController();
      const cancel = () => controller.abort();
      signal.addEventListener('abort', cancel, { once: true });
      const timeout = window.setTimeout(cancel, 10000);
      try {
        if (href === location.pathname) {
          loaded(href, pageText(document));
          continue;
        }
        const response = await fetch(href, { credentials: 'same-origin', signal: controller.signal });
        if (!response.ok || new URL(response.url).origin !== location.origin) throw new Error('The page is unavailable.');
        const parsed = new DOMParser().parseFromString(await response.text(), 'text/html');
        loaded(href, pageText(parsed));
      } catch {
        if (!signal.aborted) failed(href);
      } finally {
        clearTimeout(timeout);
        signal.removeEventListener('abort', cancel);
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(3, pages.length) }, worker));
}
