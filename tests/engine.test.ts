import { describe, expect, it } from 'vitest';
import { PDFDocument, degrees } from 'pdf-lib';
import { A4, buildPdf, displayedPageSize, layoutImage } from '../src/pdf/engine';
import { PdfProblem } from '../src/types';

// A valid 1x1 transparent PNG.
const PNG_1X1 = Uint8Array.from(
  atob(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  ),
  (char) => char.charCodeAt(0),
);

type PageSpec = { width: number; height: number; rotation?: number };

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

async function makePdf(pages: PageSpec[]): Promise<ArrayBuffer> {
  const doc = await PDFDocument.create();
  for (const spec of pages) {
    const page = doc.addPage([spec.width, spec.height]);
    if (spec.rotation) page.setRotation(degrees(spec.rotation));
  }
  return toArrayBuffer(await doc.save());
}

interface InspectedPage {
  width: number;
  height: number;
  rotation: number;
}

async function inspect(bytes: ArrayBuffer): Promise<InspectedPage[]> {
  const doc = await PDFDocument.load(bytes);
  return doc.getPages().map((page) => {
    const { width, height } = page.getSize();
    return { width, height, rotation: page.getRotation().angle };
  });
}

function build(
  pdfBytes: ArrayBuffer,
  mode: 'replace' | 'add',
  fit: 'fit' | 'fill' = 'fit',
): Promise<ArrayBuffer> {
  return buildPdf({
    bytes: pdfBytes,
    imageBytes: PNG_1X1,
    imageType: 'png',
    mode,
    fit,
  }).then(toArrayBuffer);
}

describe('displayedPageSize', () => {
  it('swaps width and height for quarter turns', async () => {
    const doc = await PDFDocument.create();
    const page = doc.addPage([400, 700]);
    expect(displayedPageSize(page)).toEqual({ width: 400, height: 700 });
    page.setRotation(degrees(90));
    expect(displayedPageSize(page)).toEqual({ width: 700, height: 400 });
    page.setRotation(degrees(180));
    expect(displayedPageSize(page)).toEqual({ width: 400, height: 700 });
    page.setRotation(degrees(270));
    expect(displayedPageSize(page)).toEqual({ width: 700, height: 400 });
    page.setRotation(degrees(-90));
    expect(displayedPageSize(page)).toEqual({ width: 700, height: 400 });
  });

  it('falls back to A4 for an invalid page size', async () => {
    const doc = await PDFDocument.create();
    const page = doc.addPage([0, 0]);
    expect(displayedPageSize(page)).toEqual(A4);
  });
});

describe('layoutImage', () => {
  it('fits a landscape image inside a portrait page without stretching', () => {
    const rect = layoutImage({ width: 800, height: 400 }, { width: 600, height: 800 }, 'fit');
    expect(rect.width / rect.height).toBeCloseTo(2, 5);
    expect(rect.width).toBeCloseTo(600, 5);
    expect(rect.height).toBeCloseTo(300, 5);
    expect(rect.x).toBeCloseTo(0, 5);
    expect(rect.y).toBeCloseTo(250, 5);
  });

  it('fills a portrait page with a landscape image by cropping in the centre', () => {
    const rect = layoutImage({ width: 800, height: 400 }, { width: 600, height: 800 }, 'fill');
    expect(rect.width / rect.height).toBeCloseTo(2, 5);
    expect(rect.width).toBeCloseTo(1600, 5);
    expect(rect.height).toBeCloseTo(800, 5);
    expect(rect.x).toBeCloseTo((600 - 1600) / 2, 5);
    expect(rect.y).toBeCloseTo(0, 5);
  });
});

describe('replace mode', () => {
  it('swaps page 1 and keeps the page count and the other pages', async () => {
    const source = await makePdf([
      { width: 400, height: 600 },
      { width: 500, height: 700 },
      { width: 600, height: 800 },
    ]);

    const output = await inspect(await build(source, 'replace'));
    expect(output).toHaveLength(3);
    expect(output[0]).toEqual({ width: 400, height: 600, rotation: 0 });
    expect(output[1]).toEqual({ width: 500, height: 700, rotation: 0 });
    expect(output[2]).toEqual({ width: 600, height: 800, rotation: 0 });
  });

  it('uses the displayed size of a rotated first page', async () => {
    const source = await makePdf([
      { width: 595, height: 842, rotation: 90 },
      { width: 500, height: 700, rotation: 180 },
    ]);

    const output = await inspect(await build(source, 'replace'));
    expect(output).toHaveLength(2);
    expect(output[0]).toEqual({ width: 842, height: 595, rotation: 0 });
    // The untouched page keeps its own rotation.
    expect(output[1]).toEqual({ width: 500, height: 700, rotation: 180 });
  });

  it('allows a one-page PDF and returns only the name page', async () => {
    const source = await makePdf([{ width: 420, height: 595, rotation: 270 }]);
    const output = await inspect(await build(source, 'replace'));
    expect(output).toHaveLength(1);
    expect(output[0]).toEqual({ width: 595, height: 420, rotation: 0 });
  });
});

describe('add mode', () => {
  it('inserts the name page before page 1 and keeps every original page', async () => {
    const source = await makePdf([
      { width: 400, height: 600 },
      { width: 500, height: 700 },
      { width: 600, height: 800 },
    ]);

    const output = await inspect(await build(source, 'add'));
    expect(output).toHaveLength(4);
    expect(output[0]).toEqual({ width: 400, height: 600, rotation: 0 });
    expect(output[1]).toEqual({ width: 400, height: 600, rotation: 0 });
    expect(output[2]).toEqual({ width: 500, height: 700, rotation: 0 });
    expect(output[3]).toEqual({ width: 600, height: 800, rotation: 0 });
  });

  it('keeps the original rotation on the page that becomes page 2', async () => {
    const source = await makePdf([{ width: 400, height: 600, rotation: 90 }]);
    const output = await inspect(await build(source, 'add'));
    expect(output).toHaveLength(2);
    expect(output[0]).toEqual({ width: 600, height: 400, rotation: 0 });
    expect(output[1]).toEqual({ width: 400, height: 600, rotation: 90 });
  });
});

describe('errors', () => {
  it('reports a damaged PDF as a friendly problem', async () => {
    const garbage = new TextEncoder().encode('this is not a pdf').buffer as ArrayBuffer;
    await expect(
      buildPdf({
        bytes: garbage,
        imageBytes: PNG_1X1,
        imageType: 'png',
        mode: 'add',
        fit: 'fit',
      }),
    ).rejects.toBeInstanceOf(PdfProblem);

    await expect(
      buildPdf({
        bytes: garbage,
        imageBytes: PNG_1X1,
        imageType: 'png',
        mode: 'add',
        fit: 'fit',
      }),
    ).rejects.toMatchObject({ code: 'damaged' });
  });
});
