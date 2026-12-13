// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://aydrthn.github.io',
  output: 'static',
  trailingSlash: 'always',
  integrations: [react()],
  vite: {
    plugins: [tailwindcss()],
    // Keep a build from replacing the running dev server's React JSX runtime.
    cacheDir: process.env.NODE_ENV === 'production' ? 'node_modules/.vite-build' : 'node_modules/.vite',
    // Astro 7.3's dev server otherwise serves React's CommonJS client directly.
    optimizeDeps: { include: ['react-dom/client'] },
  },
  image: {
    layout: 'constrained',
    responsiveStyles: true,
  },
});
