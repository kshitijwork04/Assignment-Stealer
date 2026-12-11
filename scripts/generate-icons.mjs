// Generates PWA icons from logo.png. Runs as `node scripts/generate-icons.mjs`
// and writes to public/icons/.
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import sharp from 'sharp';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const outDir = join(root, 'public', 'icons');
mkdirSync(outDir, { recursive: true });

const sizes = [192, 512, 180]; // icon-192, icon-512, apple-touch-icon
const themeColor = '#EBDCB6'; // The brand cream color

for (const size of sizes) {
  const outPath = join(outDir, `icon-${size}.png`);

  // Create a base image with the theme color
  await sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background: themeColor
    }
  })
    .composite([{
      input: await sharp(join(root, 'public', 'logo.png'))
        // Scale to 70% to ensure it never touches edges
        .resize(Math.floor(size * 0.7), Math.floor(size * 0.7), { fit: 'contain' })
        .toBuffer(),
      gravity: 'center'
    }])
    .png({ quality: 100 })
    .toFile(outPath);
  console.log(`icon: ${outPath}`);
}

// Maskable icon: use a larger scale (85%) but still ensure padding.
const maskableSize = 512;
await sharp({
  create: {
    width: maskableSize,
    height: maskableSize,
    channels: 4,
    background: themeColor
  }
})
  .composite([{
    input: await sharp(join(root, 'public', 'logo.png'))
      .resize(Math.floor(maskableSize * 0.85), Math.floor(maskableSize * 0.85), { fit: 'contain' })
      .toBuffer(),
    gravity: 'center'
  }])
  .png({ quality: 100 })
  .toFile(join(outDir, 'icon-maskable-512.png'));
console.log(`icon: ${join(outDir, 'icon-maskable-512.png')}`);

console.log('All icons regenerated with theme background and safe padding');