// Generates PWA icons from logo.png so the install label displays the full
// "Assignment Stealer" brand image instead of the hand-drawn tile. Runs as
// `node scripts/generate-icons.mjs` and writes to public/icons/.
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import sharp from 'sharp';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const outDir = join(root, 'public', 'icons');
mkdirSync(outDir, { recursive: true });

const sizes = [192, 512, 180]; // icon-192, icon-512, apple-touch-icon

for (const size of sizes) {
  const outPath = join(outDir, `icon-${size}.png`);
  await sharp(join(root, 'public', 'logo.png'))
    .resize(size, size, { withoutEnlargement: true })
    .png({ quality: 100 })
    .toFile(outPath);
  console.log(`icon: ${outPath}`);
}

// Also write a maskable-512 variant for Add to Home Screen
await sharp(join(root, 'public', 'logo.png'))
  .resize(512, 512, { withoutEnlargement: true })
  .png({ quality: 100 })
  .toFile(join(outDir, 'icon-maskable-512.png'));
console.log(`icon: ${join(outDir, 'icon-maskable-512.png')}`);

console.log('All icons generated from logo.png');