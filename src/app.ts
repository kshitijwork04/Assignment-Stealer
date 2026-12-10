import { state } from './state';
import { createHomeView } from './views/home';
import { createWorkspaceView } from './views/workspace';
import { createDoneView } from './views/done';
import { decodeImage, renderImage, validateImageFile } from './image/process';
import { inspectPdf, preloadPdfPreview } from './pdf/thumb';
import { buildPdfInWorker, preloadPdfEngine } from './pdf/client';
import { toImageProblem, toPdfProblem, type FitMode, type Mode } from './types';
import { defaultOutputName, withPdfExtension } from './ui/format';

const appRoot = document.getElementById('app');
if (!appRoot) throw new Error('Missing #app root');

interface ActiveView {
  update?(): void;
  destroy?(): void;
}

let active: ActiveView | null = null;
let toolsPreloaded = false;

let imageToken = 0;
let rotateToken = 0;
let pdfToken = 0;
let generateToken = 0;

/* ------------------------------------------------------------------ */
/* lifecycle                                                          */
/* ------------------------------------------------------------------ */

function mount(element: HTMLElement): void {
  active?.destroy?.();
  active = null;
  appRoot!.replaceChildren(element);
  document.body.dataset.view = state.view;
  window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });

  requestAnimationFrame(() => {
    const heading = element.querySelector<HTMLElement>('h1[tabindex]');
    heading?.focus({ preventScroll: true });
  });
}

function refresh(): void {
  active?.update?.();
}

function preloadTools(): void {
  if (toolsPreloaded) return;
  toolsPreloaded = true;
  preloadPdfEngine();
  preloadPdfPreview();
}

/* ------------------------------------------------------------------ */
/* cleanup                                                            */
/* ------------------------------------------------------------------ */

function releaseImage(): void {
  const image = state.image;
  if (!image) return;
  URL.revokeObjectURL(image.url);
  image.source.close();
  state.image = null;
}

function releasePdf(): void {
  if (!state.pdf) return;
  URL.revokeObjectURL(state.pdf.thumbUrl);
  state.pdf = null;
}

function releaseOutput(): void {
  const output = state.output;
  if (!output) return;
  URL.revokeObjectURL(output.url);
  if (output.thumbUrl) URL.revokeObjectURL(output.thumbUrl);
  state.output = null;
}

/* ------------------------------------------------------------------ */
/* screens                                                            */
/* ------------------------------------------------------------------ */

function renderHome(): void {
  state.view = 'home';
  document.title = 'Assignment Stealer — Your name page, in seconds.';
  const element = createHomeView({
    choose(mode: Mode) {
      state.mode = mode;
      renderWorkspace();
    },
    preload: preloadTools,
  });
  mount(element);
}

function renderWorkspace(): void {
  state.view = 'workspace';
  document.title =
    state.mode === 'replace'
      ? 'Replace page 1 — Assignment Stealer'
      : 'Add name page — Assignment Stealer';

  preloadTools();

  const view = createWorkspaceView({
    back: renderHome,
    mode(mode: Mode) {
      if (state.busy) return;
      state.mode = mode;
      document.title =
        mode === 'replace'
          ? 'Replace page 1 — Assignment Stealer'
          : 'Add name page — Assignment Stealer';
      refresh();
    },
    fit(fit: FitMode) {
      if (state.busy) return;
      state.fit = fit;
      refresh();
    },
    selectImage,
    selectPdf,
    removeImage,
    removePdf,
    rotateImage,
    generate,
  });

  view.update();
  mount(view.el);
  active = view;
}

function renderDone(): void {
  state.view = 'done';
  document.title = 'Your PDF is ready — Assignment Stealer';
  const view = createDoneView({
    back() {
      releaseOutput();
      renderWorkspace();
    },
    rename(name: string) {
      if (state.output) state.output.fileName = name;
    },
    download,
    share,
    restart,
  });
  view.update();
  mount(view.el);
  active = view;
}

/* ------------------------------------------------------------------ */
/* image actions                                                      */
/* ------------------------------------------------------------------ */

async function selectImage(file: File): Promise<void> {
  const token = ++imageToken;
  preloadTools();
  state.imageError = null;

  const problem = validateImageFile(file);
  if (problem) {
    state.imageError = problem.message;
    refresh();
    return;
  }

  state.busy = { label: 'Opening your name page…' };
  refresh();

  try {
    const source = await decodeImage(file);
    const rendered = await renderImage(source, 0);
    if (token !== imageToken) {
      source.close();
      URL.revokeObjectURL(rendered.url);
      return;
    }
    releaseImage();
    state.image = {
      file,
      source,
      blob: rendered.blob,
      url: rendered.url,
      width: rendered.width,
      height: rendered.height,
      rotation: 0,
    };
    state.imageError = null;
  } catch (error) {
    if (token === imageToken) state.imageError = toImageProblem(error).message;
  } finally {
    if (token === imageToken) {
      state.busy = null;
      refresh();
    }
  }
}

async function rotateImage(): Promise<void> {
  const image = state.image;
  if (!image || state.busy) return;

  const token = ++rotateToken;
  state.busy = { label: 'Rotating your name page…' };
  state.imageError = null;
  refresh();

  try {
    const nextRotation = (image.rotation + 90) % 360;
    const rendered = await renderImage(image.source, nextRotation);
    if (token !== rotateToken || state.image !== image) {
      URL.revokeObjectURL(rendered.url);
      return;
    }
    URL.revokeObjectURL(image.url);
    image.rotation = nextRotation;
    image.blob = rendered.blob;
    image.url = rendered.url;
    image.width = rendered.width;
    image.height = rendered.height;
  } catch (error) {
    if (token === rotateToken) state.imageError = toImageProblem(error).message;
  } finally {
    if (token === rotateToken) {
      state.busy = null;
      refresh();
    }
  }
}

function removeImage(): void {
  imageToken += 1;
  rotateToken += 1;
  releaseImage();
  state.imageError = null;
  refresh();
}

/* ------------------------------------------------------------------ */
/* PDF actions                                                        */
/* ------------------------------------------------------------------ */

const LARGE_FILE = 50 * 1024 * 1024;

async function selectPdf(file: File): Promise<void> {
  const token = ++pdfToken;
  preloadTools();
  state.pdfError = null;
  state.pdfNotice = null;

  if (file.size === 0) {
    state.pdfError = 'That file is empty. Choose the assignment PDF again.';
    refresh();
    return;
  }

  const looksLikePdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
  if (!looksLikePdf) {
    state.pdfError = 'That isn’t a PDF. Choose the assignment’s PDF file.';
    refresh();
    return;
  }

  state.busy = { label: 'Reading your PDF…' };
  refresh();

  try {
    const info = await inspectPdf(file);
    if (token !== pdfToken) {
      URL.revokeObjectURL(info.thumbUrl);
      return;
    }
    releasePdf();
    state.pdf = { file, ...info };
    state.pdfError = null;
    if (file.size > LARGE_FILE) {
      state.pdfNotice =
        'This PDF is over 50 MB, so creating the new file may take a little longer.';
    }
  } catch (error) {
    if (token === pdfToken) state.pdfError = toPdfProblem(error).message;
  } finally {
    if (token === pdfToken) {
      state.busy = null;
      refresh();
    }
  }
}

function removePdf(): void {
  pdfToken += 1;
  releasePdf();
  state.pdfError = null;
  state.pdfNotice = null;
  refresh();
}

/* ------------------------------------------------------------------ */
/* generate                                                           */
/* ------------------------------------------------------------------ */

function progressLabel(value: number): string {
  if (value < 0.26) return 'Reading your PDF…';
  if (value < 0.52) return 'Placing your name page…';
  if (value < 0.85) return 'Writing the new PDF…';
  return 'Almost done…';
}

async function generate(): Promise<void> {
  const image = state.image;
  const pdf = state.pdf;
  if (!image || !pdf || state.busy) return;

  const token = ++generateToken;
  const mode = state.mode;
  const fit = state.fit;
  state.pdfError = null;
  state.busy = { label: 'Preparing your name page…', progress: 0.01 };
  refresh();

  try {
    const bytes = await pdf.file.arrayBuffer();
    const imageBytes = await image.blob.arrayBuffer();
    if (token !== generateToken) return;

    const blob = await buildPdfInWorker({
      bytes,
      imageBytes,
      imageType: 'jpg',
      mode,
      fit,
      onProgress(value: number) {
        if (token !== generateToken) return;
        state.busy = { label: progressLabel(value), progress: value };
        refresh();
      },
    });

    if (token !== generateToken) return;

    // The new page 1 is exactly the processed name page drawn fit/fill on the
    // original page size, so it can be previewed without re-parsing the output.
    releaseOutput();
    state.output = {
      blob,
      url: URL.createObjectURL(blob),
      fileName: defaultOutputName(pdf.file.name),
      thumbUrl: URL.createObjectURL(image.blob),
      pageCount: pdf.pageCount + (mode === 'add' ? 1 : 0),
      width: pdf.width,
      height: pdf.height,
    };
    state.busy = null;
    renderDone();
  } catch (error) {
    if (token !== generateToken) return;
    state.busy = null;
    state.pdfError = toPdfProblem(error).message;
    refresh();
  }
}

/* ------------------------------------------------------------------ */
/* done actions                                                       */
/* ------------------------------------------------------------------ */

function download(): void {
  const output = state.output;
  if (!output) return;
  const name = withPdfExtension(output.fileName);
  output.fileName = name;
  const link = document.createElement('a');
  link.href = output.url;
  link.download = name;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  link.remove();
  active?.update?.();
}

async function share(): Promise<void> {
  const output = state.output;
  if (!output || typeof navigator.share !== 'function') return;
  const name = withPdfExtension(output.fileName);
  const file = new File([output.blob], name, { type: 'application/pdf' });
  try {
    await navigator.share({ files: [file], title: name });
  } catch (error) {
    if ((error as DOMException | null)?.name === 'AbortError') return;
    download();
  }
}

function restart(): void {
  generateToken += 1;
  imageToken += 1;
  rotateToken += 1;
  pdfToken += 1;
  releaseImage();
  releasePdf();
  releaseOutput();
  state.busy = null;
  state.imageError = null;
  state.pdfError = null;
  state.pdfNotice = null;
  state.mode = 'replace';
  state.fit = 'fit';
  renderHome();
}

/* ------------------------------------------------------------------ */
/* boot                                                               */
/* ------------------------------------------------------------------ */

export function boot(): void {
  renderHome();
  state.view = 'home';
}
