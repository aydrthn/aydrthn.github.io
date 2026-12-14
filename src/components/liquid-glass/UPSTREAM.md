# Liquid Glass UI

The TypeScript files in this directory come from the
[official registry](https://liquidglass.onemorethink.dev/r/liquid-glass.json)
retrieved on 2026-12-13. The [upstream project](https://github.com/bilalgursen/liquid-glass)
is MIT licensed. See LICENSE.

To update, copy the Badge, Button and Search sources, the Tabs lens, and their shared modules
together, and check the exact UI SDK versions in the registry. Reapply these local changes:

- `glass-badge.tsx` uses a wrapping DOM label and refracts it for one pass on hover.
- `glass-badge.tsx`, `glass-layer.tsx` and `glass-lens.tsx` set `shadow: 0`.
- `engine.ts` reads `--glass-press-light` to soften dark navigation presses.

Keep other site customizations outside this directory. Verify both WebGL2 and CSS rendering.
