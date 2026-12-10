import type { FitMode, Mode } from './types';

export type View = 'home' | 'workspace' | 'done';

export interface ImageAsset {
  file: File;
  source: ImageBitmap;
  blob: Blob;
  url: string;
  width: number;
  height: number;
  rotation: number;
}

export interface PdfAsset {
  file: File;
  pageCount: number;
  width: number;
  height: number;
  thumbUrl: string;
}

export interface OutputAsset {
  blob: Blob;
  url: string;
  fileName: string;
  thumbUrl: string;
  pageCount: number;
  width: number;
  height: number;
}

export interface BusyState {
  label: string;
  /** 0–1 when a real progress value exists, otherwise undefined. */
  progress?: number;
}

export interface AppState {
  view: View;
  mode: Mode;
  fit: FitMode;
  image: ImageAsset | null;
  pdf: PdfAsset | null;
  output: OutputAsset | null;
  busy: BusyState | null;
  imageError: string | null;
  pdfError: string | null;
  pdfNotice: string | null;
}

export const state: AppState = {
  view: 'home',
  mode: 'replace',
  fit: 'fit',
  image: null,
  pdf: null,
  output: null,
  busy: null,
  imageError: null,
  pdfError: null,
  pdfNotice: null,
};
