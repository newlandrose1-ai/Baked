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
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
});
