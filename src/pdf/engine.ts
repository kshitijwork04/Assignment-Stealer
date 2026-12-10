import { PDFDocument, type PDFPage } from 'pdf-lib';
import { PdfProblem, toPdfProblem, type FitMode, type Mode } from '../types';

export interface Size {
  width: number;
  height: number;
}

export const A4: Size = { width: 595.28, height: 841.89 };

export interface Rect extends Size {
  x: number;
  y: number;
}

/** Rotation in degrees, normalised to 0, 90, 180 or 270. */
export function normalizedRotation(angle: number): number {
  const value = Math.round(angle / 90) * 90;
  return ((value % 360) + 360) % 360;
}

/**
 * The size of a PDF page as a viewer displays it: a page with a quarter-turn
 * rotation shows its width and height swapped.
 */
export function displayedPageSize(page: PDFPage): Size {
  const { width, height } = page.getSize();
  const rotation = normalizedRotation(page.getRotation().angle);
  const valid = Number.isFinite(width) && Number.isFinite(height) && width > 0 && height > 0;
  if (!valid) return { ...A4 };
  return rotation === 90 || rotation === 270 ? { width: height, height: width } : { width, height };
}

/**
 * Where to place an image on a page. `fit` shows the whole image on white,
 * `fill` covers the page and crops the overflow from the centre. Neither
 * stretches the image.
 */
export function layoutImage(image: Size, page: Size, fit: FitMode): Rect {
  const imageRatio = image.width / image.height;
  const pageRatio = page.width / page.height;
  const useWidth =
    fit === 'fill' ? imageRatio < pageRatio : imageRatio > pageRatio;

  const width = useWidth ? page.width : page.height * imageRatio;
  const height = useWidth ? page.width / imageRatio : page.height;

  return {
    x: (page.width - width) / 2,
    y: (page.height - height) / 2,
    width,
    height,
  };
}

export interface BuildPdfInput {
  bytes: ArrayBuffer | Uint8Array;
  imageBytes: ArrayBuffer | Uint8Array;
  imageType: 'jpg' | 'png';
  mode: Mode;
  fit: FitMode;
  onProgress?: (progress: number) => void;
}

/**
 * Builds the new PDF. Replace mode removes page 1 before inserting the name
 * page; add mode inserts it before page 1. Every other page is left untouched.
 */
export async function buildPdf(input: BuildPdfInput): Promise<Uint8Array> {
  const { mode, fit, onProgress } = input;
  const report = (value: number) => onProgress?.(Math.min(1, Math.max(0, value)));

  report(0.05);

  let doc: PDFDocument;
  try {
    doc = await PDFDocument.load(input.bytes);
  } catch (error) {
    throw toPdfProblem(error);
  }

  report(0.25);

  if (doc.getPageCount() === 0) {
    throw new PdfProblem('damaged', 'That PDF has no pages. Try another file.');
  }

  const image =
    input.imageType === 'png'
      ? await doc.embedPng(input.imageBytes)
      : await doc.embedJpg(input.imageBytes);

  report(0.5);

  const originalFirst = doc.getPage(0);
  const size = displayedPageSize(originalFirst);

  if (mode === 'replace') {
    doc.removePage(0);
  }

  const page = doc.insertPage(0, [size.width, size.height]);
  const rect = layoutImage(
    { width: image.width, height: image.height },
    size,
    fit,
  );
  page.drawImage(image, rect);

  report(0.7);

  const result = await doc.save();
  report(1);
  return result;
}
