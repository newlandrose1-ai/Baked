import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';

// One app, one Vite config. This replaces the two identical AI Studio
// configs that shipped inside the Flour Pouring and Salt Bagging zips
// (same deps, same scripts, same alias). Those zips are preserved in
// docs/incoming/ — do not reintroduce a second app for a minigame.
//
// Alias: `@/` is `./src/` in this repo. The supplied Menu.tsx and
// World_Map.tsx used `@/lib/...` and `@/components/...`, which only
// resolves if `@` points at src. The AI Studio vite.config pointed `@`
// at the project root instead — that is one of the conflicts listed in
// docs/OPEN-QUESTIONS.md, resolved here in favour of src.
// Base path: relative ('./') so the same build works from any
// served root — domain root on Netlify, /Baked/ on GitHub Pages,
// a local folder server for the playtest zip. All built asset
// references (JS, CSS, favicon, entry script) become relative, and
// public assets referenced in code go through src/lib/asset.ts,
// which joins import.meta.env.BASE_URL. See docs/ARCHITECTURE.md.
export default defineConfig({
  base: './',
  server: {
    allowedHosts: ['3000-isqd5ulhr1u8n5uzicnew-0da5511c.sg1.manus.computer'],
  },
  plugins: [react(), tailwindcss()],
  // The sandbox exposes the dev server through a per-port forwarded
  // subdomain. Keep the allow-list scoped to that host family so the
  // live vertical-slice playtest works without opening Vite to every
  // arbitrary Host header.
  server: {
    allowedHosts: ['.manus.computer'],
  },
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
});
