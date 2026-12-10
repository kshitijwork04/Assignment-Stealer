// Copies the static PDF.js runtime assets (standard fonts, CMaps, WASM and
// ICC profiles) plus the local heading, UI and handwriting fonts into
// `public/` so everything is bundled locally and works offline.
import { cpSync, existsSync, mkdirSync, copyFileSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const pdfjs = join(root, 'node_modules', 'pdfjs-dist');
const publicDir = join(root, 'public');

const dirs = ['standard_fonts', 'cmaps', 'wasm', 'iccs'];
for (const dir of dirs) {
  const from = join(pdfjs, dir);
  const to = join(publicDir, 'pdfjs', dir);
  if (!existsSync(from)) continue;
  mkdirSync(to, { recursive: true });
  cpSync(from, to, { recursive: true });
}

const fontDir = join(root, 'src', 'assets', 'fonts');
mkdirSync(fontDir, { recursive: true });

// Remove the previous theme's font files if they are still around.
for (const stale of ['inter-latin-wght-normal.woff2', 'inter-latin-ext-wght-normal.woff2']) {
  rmSync(join(fontDir, stale), { force: true });
}

const fontSets = [
  {
    pkg: 'bricolage-grotesque',
    files: [
      'bricolage-grotesque-latin-wght-normal.woff2',
      'bricolage-grotesque-latin-ext-wght-normal.woff2',
    ],
  },
  {
    pkg: 'ibm-plex-sans',
    files: ['ibm-plex-sans-latin-wght-normal.woff2', 'ibm-plex-sans-latin-ext-wght-normal.woff2'],
  },
  {
    pkg: 'caveat',
    files: ['caveat-latin-wght-normal.woff2', 'caveat-latin-ext-wght-normal.woff2'],
  },
];

for (const { pkg, files } of fontSets) {
  const fontSource = join(root, 'node_modules', '@fontsource-variable', pkg, 'files');
  for (const file of files) {
    const from = join(fontSource, file);
    if (existsSync(from)) copyFileSync(from, join(fontDir, file));
  }
}

console.log(
  'Bundled local assets: pdfjs runtime files and Bricolage Grotesque, IBM Plex Sans, Caveat fonts.',
);
