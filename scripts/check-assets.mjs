import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const srcRoot = join(root, 'src');
const publicRoot = join(root, 'public');
const paths = new Set();

function visit(dir) {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) visit(path);
    else if (/\.(tsx?|css)$/.test(entry)) {
      const text = readFileSync(path, 'utf8');
      for (const match of text.matchAll(/(?:asset\(|url\()[`'\"]\/(art|video|audio)\/([^`'\")]+)[`'\"]\)?/g)) {
        paths.add(`${match[1]}/${match[2]}`);
      }
    }
  }
}

visit(srcRoot);
const missing = [...paths].filter((path) => !existsSync(join(publicRoot, path)));
if (missing.length) {
  console.error('Missing public assets:');
  for (const path of missing) console.error(`- ${path}`);
  process.exit(1);
}
console.log(`Asset check passed: ${paths.size} referenced media files exist in public/.`);
for (const path of [...paths].sort()) console.log(`- ${path}`);
