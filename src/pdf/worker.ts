import { buildPdf } from './engine';
import { toPdfProblem, type FitMode, type Mode } from '../types';

interface BuildRequest {
  id: number;
  kind: 'build';
  bytes: ArrayBuffer;
  imageBytes: ArrayBuffer;
  imageType: 'jpg' | 'png';
  mode: Mode;
  fit: FitMode;
}

type Incoming = BuildRequest;

interface WorkerScope {
  onmessage: ((event: MessageEvent<Incoming>) => void) | null;
  postMessage(message: unknown, transfer?: Transferable[]): void;
}

const scope = self as unknown as WorkerScope;

scope.onmessage = async (event) => {
  const message = event.data;
  if (!message || message.kind !== 'build') return;
  const { id } = message;

  try {
    const result = await buildPdf({
      bytes: message.bytes,
      imageBytes: message.imageBytes,
      imageType: message.imageType,
      mode: message.mode,
      fit: message.fit,
      onProgress: (value) => scope.postMessage({ id, kind: 'progress', value }),
    });

    const pdf = result.buffer.slice(
      result.byteOffset,
      result.byteOffset + result.byteLength,
    ) as ArrayBuffer;
    scope.postMessage({ id, kind: 'done', pdf }, [pdf]);
  } catch (error) {
    const problem = toPdfProblem(error);
    scope.postMessage({
      id,
      kind: 'error',
      code: problem.code,
      message: problem.message,
    });
  }
};
