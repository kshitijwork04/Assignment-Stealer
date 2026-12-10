// Creates PDF fixtures used for manual browser testing.
import { mkdirSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const outDir = join(root, 'test-fixtures');
mkdirSync(outDir, { recursive: true });

const accent = rgb(0.486, 0.424, 1);
const ink = rgb(0.09, 0.1, 0.13);
const muted = rgb(0.45, 0.47, 0.52);

async function makeAssignment(path, pages, rotatedPage = 0) {
  const doc = await PDFDocument.create();
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const regular = await doc.embedFont(StandardFonts.Helvetica);

  for (let index = 1; index <= pages; index += 1) {
    const page = doc.addPage([595.28, 841.89]);
    page.drawRectangle({ x: 0, y: 790, width: 595.28, height: 52, color: accent });
    page.drawText('CS 301 · Data Structures', {
      x: 48,
      y: 808,
      size: 15,
      font: bold,
      color: rgb(1, 1, 1),
    });
    page.drawText(`Assignment 03 — Page ${index}`, {
      x: 48,
      y: 720,
      size: 26,
      font: bold,
      color: ink,
    });
    page.drawText(
      'This is a sample assignment page used to verify page order and size.',
      { x: 48, y: 686, size: 11.5, font: regular, color: muted },
    );
    for (let line = 0; line < 14; line += 1) {
      page.drawText(
        'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Integer posuere erat a ante.',
        { x: 48, y: 640 - line * 24, size: 10.5, font: regular, color: rgb(0.2, 0.21, 0.25) },
      );
    }
    page.drawText(String(index), {
      x: 285,
      y: 40,
      size: 11,
      font: regular,
      color: muted,
    });
    if (index === rotatedPage) page.setRotation(degrees(90));
  }
  await writeFile(path, await doc.save());
}

await makeAssignment(join(outDir, 'assignment.pdf'), 4);
await makeAssignment(join(outDir, 'assignment-1-page.pdf'), 1);
await makeAssignment(join(outDir, 'assignment-rotated.pdf'), 3, 1);
console.log('PDF fixtures written to test-fixtures/');
