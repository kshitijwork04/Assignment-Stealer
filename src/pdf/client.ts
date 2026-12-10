import { PdfProblem, type FitMode, type Mode, type PdfErrorCode } from '../types';

interface Pending {
  resolve: (pdf: Blob) => void;
  reject: (error: PdfProblem) => void;
  onProgress?: (progress: number) => void;
}

interface DoneMessage {
  id: number;
  kind: 'done';
  pdf: ArrayBuffer;
}

interface ProgressMessage {
  id: number;
  kind: 'progress';
  value: number;
}

interface ErrorMessage {
  id: number;
  kind: 'error';
  code: PdfErrorCode;
  message: string;
}

type Outgoing = DoneMessage | ProgressMessage | ErrorMessage;

let worker: Worker | null = null;
let sequence = 0;
const pending = new Map<number, Pending>();

function failAll(message: string): void {
  const error = new PdfProblem('unknown', message);
  for (const request of pending.values()) request.reject(error);
  pending.clear();
}

function getWorker(): Worker {
  if (worker) return worker;

  const instance = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
  instance.onmessage = (event: MessageEvent<Outgoing>) => {
    const message = event.data;
    const request = pending.get(message.id);
    if (!request) return;

    if (message.kind === 'progress') {
      request.onProgress?.(message.value);
      return;
    }

    pending.delete(message.id);

    if (message.kind === 'done') {
      request.resolve(new Blob([message.pdf], { type: 'application/pdf' }));
      return;
    }

    request.reject(new PdfProblem(message.code, message.message));
  };

  instance.onerror = () => {
    worker = null;
    instance.terminate();
    failAll('Something went wrong while creating the PDF. Please try again.');
  };

  instance.onmessageerror = () => {
    failAll('Something went wrong while creating the PDF. Please try again.');
  };

  worker = instance;
  return worker;
}

/** Warm up the worker so the first real job starts instantly. */
export function preloadPdfEngine(): void {
  getWorker();
}

export interface BuildPdfRequest {
  bytes: ArrayBuffer;
  imageBytes: ArrayBuffer;
  imageType: 'jpg' | 'png';
  mode: Mode;
  fit: FitMode;
  onProgress?: (progress: number) => void;
}

export function buildPdfInWorker(request: BuildPdfRequest): Promise<Blob> {
  const instance = getWorker();
  const id = ++sequence;

  return new Promise<Blob>((resolve, reject) => {
    pending.set(id, { resolve, reject, onProgress: request.onProgress });
    instance.postMessage(
      {
        id,
        kind: 'build',
        bytes: request.bytes,
        imageBytes: request.imageBytes,
        imageType: request.imageType,
        mode: request.mode,
        fit: request.fit,
      },
      [request.bytes, request.imageBytes],
    );
  });
}
