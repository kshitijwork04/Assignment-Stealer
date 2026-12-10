import { ImageProblem, toImageProblem } from '../types';

const MAX_LONG_EDGE = 2480;
const JPEG_QUALITY = 0.92;

const ACCEPTED_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
]);
const ACCEPTED_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp', 'heic', 'heif']);

export interface RenderedImage {
  blob: Blob;
  url: string;
  width: number;
  height: number;
}

export function fileExtension(name: string): string {
  return name.toLowerCase().split('.').pop() ?? '';
}

export function isHeicLike(file: File): boolean {
  const type = file.type.toLowerCase();
  return type === 'image/heic' || type === 'image/heif' || ['heic', 'heif'].includes(fileExtension(file.name));
}

export function validateImageFile(file: File): ImageProblem | null {
  if (file.size === 0) {
    return new ImageProblem('empty', 'That image is empty. Try another file.');
  }
  const type = file.type.toLowerCase();
  const extension = fileExtension(file.name);
  if (!ACCEPTED_TYPES.has(type) && !ACCEPTED_EXTENSIONS.has(extension)) {
    return new ImageProblem(
      'type',
      'That file type isn’t supported. Use a JPG, PNG or WebP image.',
    );
  }
  return null;
}

/**
 * Decodes the image and applies its EXIF orientation, so photos taken on a
 * phone are not sideways.
 */
export async function decodeImage(file: File): Promise<ImageBitmap> {
  if (typeof createImageBitmap !== 'function') {
    throw new ImageProblem('decode', 'This browser can’t open images this way. Try another browser.');
  }
  try {
    return await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch (error) {
    if (isHeicLike(file)) {
      throw new ImageProblem(
        'heic',
        'HEIC photos aren’t supported by this browser yet. In your photos app, save or export it as JPG, then try again.',
      );
    }
    throw toImageProblem(error);
  }
}

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new ImageProblem('decode', 'We couldn’t prepare that image. Try another one.'));
      },
      'image/jpeg',
      JPEG_QUALITY,
    );
  });
}

/**
 * Flattens the image onto white at a sensible print resolution, applies the
 * extra rotation and returns a JPEG ready to embed in the PDF.
 */
export async function renderImage(
  source: ImageBitmap,
  rotation: number,
): Promise<RenderedImage> {
  const rotated = ((rotation % 360) + 360) % 360;
  const swap = rotated === 90 || rotated === 270;
  const scale = Math.min(1, MAX_LONG_EDGE / Math.max(source.width, source.height));
  const drawWidth = Math.max(1, Math.round(source.width * scale));
  const drawHeight = Math.max(1, Math.round(source.height * scale));

  const width = swap ? drawHeight : drawWidth;
  const height = swap ? drawWidth : drawHeight;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext('2d');
  if (!context) {
    throw new ImageProblem('decode', 'This browser can’t prepare images. Try another browser.');
  }

  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, width, height);
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  context.translate(width / 2, height / 2);
  context.rotate((rotated * Math.PI) / 180);
  context.drawImage(source, -drawWidth / 2, -drawHeight / 2, drawWidth, drawHeight);

  const blob = await canvasToBlob(canvas);
  return { blob, url: URL.createObjectURL(blob), width, height };
}
