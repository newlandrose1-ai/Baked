/**
 * Public-asset paths that work from any base path.
 *
 * The same build is served from different roots — the domain root
 * on Netlify, /Baked/ on GitHub Pages, a local folder server for
 * the playtest zip — so no asset path may assume '/'. Vite's
 * `base: './'` makes import.meta.env.BASE_URL the served base
 * ('./' for a relative build, '/Baked/' on Pages, '/' at the root),
 * and `asset()` joins it with a public-dir path (public/art/…,
 * public/video/…).
 *
 * Use it for every public asset referenced in code:
 * `asset('/art/map.webp')`. Under the node test runner
 * import.meta.env has no BASE_URL, so the fallback is '/' — the
 * tests never load the assets, they only need the path strings.
 *
 * Route paths are NOT assets — those stay '/garage', '/map', etc.
 * and are resolved by the HashRouter.
 */
export function asset(path: string): string {
  const env = (import.meta as { env?: Record<string, string | undefined> }).env;
  const base = env?.BASE_URL ?? '/';
  const clean = path.replace(/^\/+/, '');
  return `${base.endsWith('/') ? base : `${base}/`}${clean}`;
}
