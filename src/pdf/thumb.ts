import { toPdfProblem } from '../types';

type PdfjsModule = typeof import('pdfjs-dist');

let pdfjsPromise: Promise<PdfjsModule> | null = null;

function assetUrl(path: string): string {
  return new URL(path, document.baseURI).href;
}

async function loadPdfjs(): Promise<PdfjsModule> {
  if (!pdfjsPromise) {
    pdfjsPromise = (async () => {
      const pdfjs = await import('pdfjs-dist');
      const workerUrl = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
      pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
      return pdfjs;
    })();
  }
  return pdfjsPromise;
}

/** Start loading the preview library in the background. */
export function preloadPdfPreview(): void {
  void loadPdfjs().catch(() => {
    pdfjsPromise = null;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Could not render the PDF page.'));
    }, 'image/png');
  });
}

export interface PdfInspection {
  pageCount: number;
  width: number;
  height: number;
  thumbUrl: string;
}

async function renderFirstPage(
  bytes: ArrayBuffer,
  targetWidth: number,
): Promise<PdfInspection> {
  const pdfjs = await loadPdfjs();

  const loadingTask = pdfjs.getDocument({
    data: new Uint8Array(bytes.slice(0)),
    cMapUrl: assetUrl('pdfjs/cmaps/'),
    cMapPacked: true,
    standardFontDataUrl: assetUrl('pdfjs/standard_fonts/'),
    wasmUrl: assetUrl('pdfjs/wasm/'),
    iccUrl: assetUrl('pdfjs/iccs/'),
  });

  let doc: Awaited<typeof loadingTask.promise>;
  try {
    doc = await loadingTask.promise;
  } catch (error) {
    void loadingTask.destroy();
    throw toPdfProblem(error);
  }

  try {
    const page = await doc.getPage(1);
    const base = page.getViewport({ scale: 1 });
    const scale = Math.min(3, Math.max(0.2, targetWidth / base.width));
    const viewport = page.getViewport({ scale });

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(viewport.width));
    canvas.height = Math.max(1, Math.round(viewport.height));

    await page.render({ canvas, viewport, background: '#ffffff' }).promise;

    const blob = await canvasToBlob(canvas);
    return {
      pageCount: doc.numPages,
      width: base.width,
      height: base.height,
      thumbUrl: URL.createObjectURL(blob),
    };
  } catch (error) {
    throw toPdfProblem(error);
  } finally {
    void loadingTask.destroy();
  }
}

/** Reads page count and renders page 1 as a thumbnail. */
export async function inspectPdf(file: File, targetWidth = 560): Promise<PdfInspection> {
  const bytes = await file.arrayBuffer();
  return renderFirstPage(bytes, targetWidth);
}

/** Renders the first page of an already-built PDF (used on the Done screen). */
export async function previewPdfBlob(blob: Blob, targetWidth = 720): Promise<PdfInspection> {
  const bytes = await blob.arrayBuffer();
  return renderFirstPage(bytes, targetWidth);
}
