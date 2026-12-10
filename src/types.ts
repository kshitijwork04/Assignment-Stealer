export type Mode = 'replace' | 'add';
export type FitMode = 'fit' | 'fill';

export type PdfErrorCode = 'encrypted' | 'damaged' | 'empty' | 'unknown';

/** A friendly, user-facing PDF problem raised by the engine or the previewer. */
export class PdfProblem extends Error {
  readonly code: PdfErrorCode;

  constructor(code: PdfErrorCode, message: string) {
    super(message);
    this.name = 'PdfProblem';
    this.code = code;
  }
}

export function toPdfProblem(error: unknown): PdfProblem {
  if (error instanceof PdfProblem) return error;

  const name = (error as { name?: string } | null)?.name ?? '';
  const message = (error as { message?: string } | null)?.message ?? String(error);
  const combined = `${name} ${message}`.toLowerCase();

  if (combined.includes('password') || combined.includes('encrypt')) {
    return new PdfProblem(
      'encrypted',
      'This PDF is password-protected. Unlock it first, then add it again.',
    );
  }
  if (combined.includes('is empty')) {
    return new PdfProblem('empty', 'That PDF looks empty. Try another file.');
  }
  return new PdfProblem(
    'damaged',
    "We couldn't open that PDF. It may be damaged or not a real PDF. Try another file.",
  );
}

export class ImageProblem extends Error {
  readonly code: 'type' | 'heic' | 'decode' | 'empty';

  constructor(code: ImageProblem['code'], message: string) {
    super(message);
    this.name = 'ImageProblem';
    this.code = code;
  }
}

export function toImageProblem(error: unknown): ImageProblem {
  if (error instanceof ImageProblem) return error;
  return new ImageProblem(
    'decode',
    "We couldn't open that image. Try a JPG, PNG or WebP, or save it again.",
  );
}
