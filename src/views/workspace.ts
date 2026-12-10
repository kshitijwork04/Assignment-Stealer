import type { FitMode, Mode } from '../types';
import { state, type ImageAsset, type PdfAsset } from '../state';
import { escapeHtml, formatBytes } from '../ui/format';
import { brandMark, icon } from '../ui/icons';

export interface WorkspaceActions {
  back(): void;
  mode(mode: Mode): void;
  fit(fit: FitMode): void;
  selectImage(file: File): void;
  selectPdf(file: File): void;
  removeImage(): void;
  removePdf(): void;
  rotateImage(): void;
  generate(): void;
}

export interface WorkspaceView {
  el: HTMLElement;
  update(): void;
  destroy(): void;
}

function hasFiles(event: DragEvent): boolean {
  return Array.from(event.dataTransfer?.types ?? []).includes('Files');
}

function modeNote(mode: Mode): string {
  return mode === 'replace'
    ? 'Page 1 is swapped for your name page. Every other page stays exactly as it is.'
    : 'Your name page is inserted before page 1. All original pages stay in the file.';
}

export function createWorkspaceView(actions: WorkspaceActions): WorkspaceView {
  const root = document.createElement('div');
  root.className = 'screen screen-workspace';

  root.innerHTML = `
    <header class="topbar topbar--workspace">
      <button class="icon-btn" type="button" data-action="back" aria-label="Back to home">
        ${icon('arrow-left', 20)}
      </button>
      <div class="brand brand--compact">
        ${brandMark(24)}
        <span class="brand-name">Assignment Stealer</span>
      </div>
      <span class="privacy-chip">${icon('lock', 15)} On-device</span>
    </header>

    <main class="workspace-main">
      <div class="workspace-intro">
        <h1 class="workspace-title" tabindex="-1">Make the first page <span class="grad-text">yours.</span></h1>
        <div class="segmented" role="group" aria-label="Name page mode">
          <button type="button" data-mode="replace" aria-pressed="true">Replace <span>page 1</span></button>
          <button type="button" data-mode="add" aria-pressed="false">Add <span>before page 1</span></button>
        </div>
        <p class="mode-note" data-ref="mode-note"></p>
      </div>

      <div class="workspace-grid">
        <div class="step-list">
          <section class="card step-card" aria-labelledby="step-image-title">
            <div class="step-head">
              <span class="step-no" aria-hidden="true">1</span>
              <div class="step-copy">
                <h2 id="step-image-title">Name page</h2>
                <p>Your cover page image.</p>
              </div>
              <span class="step-state" data-ref="image-state"></span>
            </div>
            <div class="slot" data-ref="image-slot"></div>
            <p class="field-note field-note--error" role="alert" data-ref="image-error" hidden></p>
          </section>

          <section class="card step-card" aria-labelledby="step-pdf-title">
            <div class="step-head">
              <span class="step-no" aria-hidden="true">2</span>
              <div class="step-copy">
                <h2 id="step-pdf-title">Assignment PDF</h2>
                <p>The file to stamp.</p>
              </div>
              <span class="step-state" data-ref="pdf-state"></span>
            </div>
            <div class="slot" data-ref="pdf-slot"></div>
            <p class="field-note field-note--error" role="alert" data-ref="pdf-error" hidden></p>
            <p class="field-note field-note--info" data-ref="pdf-note" hidden></p>
          </section>

          <p class="local-note">${icon('lock', 15)} Everything happens on this device. Nothing is uploaded.</p>
        </div>

        <aside class="preview-wrap">
          <section class="card preview-card" aria-labelledby="preview-title">
            <div class="preview-head">
              <h2 id="preview-title">Preview</h2>
              <span class="preview-counts" data-ref="counts"></span>
            </div>
            <div class="before-after" data-ref="preview"></div>
            <div class="preview-foot">
              <div class="fit-toggle" role="group" aria-label="How the image sits on the page">
                <span class="fit-label">Image</span>
                <button type="button" data-fit="fit" aria-pressed="true">Fit</button>
                <button type="button" data-fit="fill" aria-pressed="false">Fill</button>
              </div>
              <p class="preview-hint">Fit keeps the whole image on white. Fill covers the page.</p>
            </div>
            <span class="hand-note hand-note--preview" aria-hidden="true">looks right?</span>
          </section>
        </aside>
      </div>
    </main>

    <div class="action-bar">
      <div class="action-inner">
        <div class="action-copy">
          <p class="action-hint" role="status" data-ref="hint"></p>
          <div class="progress" data-ref="progress" hidden>
            <div class="progress-track">
              <div class="progress-fill" data-ref="progress-fill"></div>
            </div>
            <span class="progress-label" data-ref="progress-label" aria-hidden="true"></span>
          </div>
        </div>
        <span class="pen-arrow" aria-hidden="true">
          <span class="pen-arrow-text">press this</span>
          <svg viewBox="0 0 58 24" width="58" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M2 16c13 3 26 3 40 1" />
            <path d="M35 11l8 6-9 4" />
          </svg>
        </span>
        <button class="btn btn-primary action-go" type="button" data-action="generate" disabled>
          Replace page
        </button>
      </div>
    </div>

    <input type="file" hidden data-input="image"
      accept="image/jpeg,image/png,image/webp,image/heic,image/heif,image/*" />
    <input type="file" hidden data-input="camera" accept="image/*" capture="environment" />
    <input type="file" hidden data-input="pdf" accept="application/pdf,.pdf" />
  `;

  const $ = <T extends HTMLElement>(ref: string) =>
    root.querySelector<T>(`[data-ref="${ref}"]`) as T;

  const imageSlot = $<HTMLDivElement>('image-slot');
  const pdfSlot = $<HTMLDivElement>('pdf-slot');
  const imageError = $<HTMLParagraphElement>('image-error');
  const pdfError = $<HTMLParagraphElement>('pdf-error');
  const pdfNote = $<HTMLParagraphElement>('pdf-note');
  const preview = $<HTMLDivElement>('preview');
  const counts = $<HTMLSpanElement>('counts');
  const hint = $<HTMLParagraphElement>('hint');
  const progress = $<HTMLDivElement>('progress');
  const progressFill = $<HTMLDivElement>('progress-fill');
  const progressLabel = $<HTMLSpanElement>('progress-label');
  const actionButton = root.querySelector<HTMLButtonElement>('[data-action="generate"]')!;

  const modeButtons = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-mode]'));
  const fitButtons = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-fit]'));
  const imageInput = root.querySelector<HTMLInputElement>('[data-input="image"]')!;
  const cameraInput = root.querySelector<HTMLInputElement>('[data-input="camera"]')!;
  const pdfInput = root.querySelector<HTMLInputElement>('[data-input="pdf"]')!;
  const inputs: Record<string, HTMLInputElement> = {
    image: imageInput,
    camera: cameraInput,
    pdf: pdfInput,
  };

  function emptyImageMarkup(): string {
    return `
      <button type="button" class="dropzone" data-open="image">
        <span class="dz-icon dz-icon--image">${icon('image', 22)}</span>
        <span class="dz-title">Add your name page</span>
        <span class="dz-sub">JPG, PNG or WebP · tap, drop or paste</span>
        <span class="dz-cta">Choose image</span>
      </button>
      <div class="dropzone-foot">
        <button type="button" class="link-btn" data-action="camera">
          ${icon('camera', 16)} Take a photo
        </button>
      </div>
    `;
  }

  function emptyPdfMarkup(): string {
    return `
      <button type="button" class="dropzone dropzone--pdf" data-open="pdf">
        <span class="dz-icon dz-icon--pdf">${icon('pdf', 22)}</span>
        <span class="dz-title">Add your assignment PDF</span>
        <span class="dz-sub">PDF · tap or drop the file</span>
        <span class="dz-cta">Choose PDF</span>
      </button>
    `;
  }

  function imageMarkup(image: ImageAsset): string {
    const name = escapeHtml(image.file.name);
    const dimensions = `${image.width.toLocaleString()} × ${image.height.toLocaleString()} px`;
    const rotated = image.rotation
      ? `<span class="asset-tag">${image.rotation}°</span>`
      : '';
    return `
      <div class="asset">
        <button class="asset-thumb" type="button" data-open="image" aria-label="Change name page image"
          style="height:132px;aspect-ratio:${image.width}/${image.height}">
          <img src="${image.url}" alt="Your name page" />
          ${rotated}
        </button>
        <div class="asset-info">
          <p class="asset-name" title="${name}">${name}</p>
          <p class="asset-sub">${formatBytes(image.file.size)} · ${dimensions}</p>
          <div class="asset-actions">
            <button type="button" class="chip" data-action="rotate">${icon('rotate', 15)} Rotate</button>
            <button type="button" class="chip" data-open="image">${icon('swap', 15)} Change</button>
            <button type="button" class="chip chip--danger" data-action="remove-image">${icon('trash', 15)} Remove</button>
          </div>
        </div>
      </div>
    `;
  }

  function pdfMarkup(pdf: PdfAsset): string {
    const name = escapeHtml(pdf.file.name);
    const pages = `${pdf.pageCount} page${pdf.pageCount === 1 ? '' : 's'}`;
    return `
      <div class="asset">
        <button class="asset-thumb" type="button" data-open="pdf" aria-label="Change assignment PDF"
          style="height:132px;aspect-ratio:${pdf.width}/${pdf.height}">
          <img src="${pdf.thumbUrl}" alt="First page of ${name}" />
        </button>
        <div class="asset-info">
          <p class="asset-name" title="${name}">${name}</p>
          <p class="asset-sub">${formatBytes(pdf.file.size)} · ${pages}</p>
          <div class="asset-actions">
            <button type="button" class="chip" data-open="pdf">${icon('swap', 15)} Change</button>
            <button type="button" class="chip chip--danger" data-action="remove-pdf">${icon('trash', 15)} Remove</button>
          </div>
        </div>
      </div>
    `;
  }

  function ghostMarkup(aspect: string, message: string): string {
    return `<div class="paper paper--ghost" style="aspect-ratio:${aspect}"><span>${message}</span></div>`;
  }

  function paperMarkup(src: string, aspect: string, fit: FitMode): string {
    return `
      <div class="paper" style="aspect-ratio:${aspect}">
        <img class="paper-img paper-img--${fit}" src="${src}" alt="" />
      </div>
    `;
  }

  function renderPreview(): void {
    const { image, pdf, mode, fit } = state;
    const aspect = pdf ? `${pdf.width}/${pdf.height}` : '210/297';
    counts.textContent = pdf
      ? mode === 'add'
        ? `${pdf.pageCount} → ${pdf.pageCount + 1} pages`
        : `${pdf.pageCount} page${pdf.pageCount === 1 ? '' : 's'}`
      : '';

    if (!pdf && !image) {
      preview.innerHTML = `
        <div class="preview-empty">
          <span class="preview-empty-icon">${icon('image', 22)}</span>
          <span>Add both files to see the new first page.</span>
        </div>
      `;
      return;
    }

    const before = pdf
      ? paperMarkup(pdf.thumbUrl, aspect, 'fit')
      : ghostMarkup(aspect, 'Add the PDF');
    const after = image
      ? paperMarkup(image.url, aspect, fit)
      : ghostMarkup(aspect, 'Add the image');

    preview.innerHTML = `
      <figure class="preview-pane">
        <figcaption>${mode === 'add' ? 'Original page 1' : 'Page 1 now'}</figcaption>
        <div class="paper-wrap">${before}</div>
      </figure>
      <div class="preview-arrow" aria-hidden="true">${icon('arrow-right', 18)}</div>
      <figure class="preview-pane">
        <figcaption>${mode === 'add' ? 'Your new page 1' : 'Page 1 after'}</figcaption>
        <div class="paper-wrap paper-wrap--new">${after}</div>
      </figure>
    `;
  }

  let imageKey = '\u0000';
  let pdfKey = '\u0000';
  let previewKey = '';

  function update(): void {
    const { image, pdf, mode, fit, busy } = state;

    modeButtons.forEach((button) => {
      const active = button.dataset.mode === mode;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
      button.disabled = Boolean(busy);
    });
    $('mode-note').textContent = modeNote(mode);

    fitButtons.forEach((button) => {
      const active = button.dataset.fit === fit;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
      button.disabled = Boolean(busy) || !image || !pdf;
    });

    $('image-state').innerHTML = image ? `${icon('check', 14)} Ready` : '';
    $('pdf-state').innerHTML = pdf ? `${icon('check', 14)} Ready` : '';
    $('image-state').classList.toggle('is-ready', Boolean(image));
    $('pdf-state').classList.toggle('is-ready', Boolean(pdf));

    const nextImageKey = image ? `${image.url}|${image.file.name}|${image.width}x${image.height}` : '';
    if (nextImageKey !== imageKey) {
      imageKey = nextImageKey;
      imageSlot.innerHTML = image ? imageMarkup(image) : emptyImageMarkup();
    }

    const nextPdfKey = pdf ? `${pdf.thumbUrl}|${pdf.file.name}|${pdf.pageCount}` : '';
    if (nextPdfKey !== pdfKey) {
      pdfKey = nextPdfKey;
      pdfSlot.innerHTML = pdf ? pdfMarkup(pdf) : emptyPdfMarkup();
    }

    const nextPreviewKey = `${image?.url ?? ''}|${pdf?.thumbUrl ?? ''}|${fit}|${mode}`;
    if (nextPreviewKey !== previewKey) {
      previewKey = nextPreviewKey;
      renderPreview();
    }

    imageError.textContent = state.imageError ?? '';
    imageError.hidden = !state.imageError;
    pdfError.textContent = state.pdfError ?? '';
    pdfError.hidden = !state.pdfError;

    const notes: string[] = [];
    if (pdf?.pageCount === 1 && mode === 'replace') {
      notes.push('This PDF has one page, so the result will be only your name page.');
    }
    if (state.pdfNotice) notes.push(state.pdfNotice);
    pdfNote.textContent = notes.join(' ');
    pdfNote.hidden = notes.length === 0;

    const ready = Boolean(image && pdf);
    actionButton.textContent = '';
    if (busy) {
      actionButton.innerHTML = `<span class="spinner" aria-hidden="true"></span> Working…`;
    } else {
      actionButton.textContent = mode === 'replace' ? 'Replace page' : 'Add page';
    }
    actionButton.disabled = !ready || Boolean(busy);
    actionButton.classList.toggle('is-busy', Boolean(busy));

    if (busy) {
      hint.textContent = busy.label;
    } else if (!image && !pdf) {
      hint.textContent = 'Add your name page and the assignment PDF to continue.';
    } else if (!image) {
      hint.textContent = 'Add your name page image to continue.';
    } else if (!pdf) {
      hint.textContent = 'Add your assignment PDF to continue.';
    } else if (mode === 'replace') {
      hint.textContent = 'Page 1 will be replaced. The other pages stay untouched.';
    } else {
      hint.textContent = 'Your name page will be added before page 1.';
    }

    progress.hidden = !busy;
    if (busy) {
      const determinate = typeof busy.progress === 'number';
      progress.classList.toggle('is-indeterminate', !determinate);
      progressFill.style.width = determinate ? `${Math.round((busy.progress ?? 0) * 100)}%` : '';
      progressLabel.textContent = determinate ? `${Math.round((busy.progress ?? 0) * 100)}%` : '';
    }

    root.classList.toggle('is-busy', Boolean(busy));
  }

  /* ---------------- interactions ---------------- */

  function openInput(key: string | undefined): void {
    if (!key) return;
    const input = inputs[key];
    if (!input) return;
    input.value = '';
    input.click();
  }

  imageInput.addEventListener('change', () => {
    const file = imageInput.files?.[0];
    imageInput.value = '';
    if (file) actions.selectImage(file);
  });
  cameraInput.addEventListener('change', () => {
    const file = cameraInput.files?.[0];
    cameraInput.value = '';
    if (file) actions.selectImage(file);
  });
  pdfInput.addEventListener('change', () => {
    const file = pdfInput.files?.[0];
    pdfInput.value = '';
    if (file) actions.selectPdf(file);
  });

  function routeFile(file: File, fallback: 'image' | 'pdf'): void {
    const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
    const isImage =
      file.type.startsWith('image/') || /\.(jpe?g|png|webp|heic|heif)$/i.test(file.name);
    if (isPdf) actions.selectPdf(file);
    else if (isImage) actions.selectImage(file);
    else if (fallback === 'pdf') actions.selectPdf(file);
    else actions.selectImage(file);
  }

  function wireDrop(slot: HTMLElement, fallback: 'image' | 'pdf'): void {
    let depth = 0;
    slot.addEventListener('dragenter', (event) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      depth += 1;
      slot.classList.add('is-dragover');
    });
    slot.addEventListener('dragover', (event) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
    });
    slot.addEventListener('dragleave', () => {
      depth = Math.max(0, depth - 1);
      if (depth === 0) slot.classList.remove('is-dragover');
    });
    slot.addEventListener('drop', (event) => {
      if (!event.dataTransfer?.files.length) return;
      event.preventDefault();
      depth = 0;
      slot.classList.remove('is-dragover');
      routeFile(event.dataTransfer.files[0], fallback);
    });
  }

  wireDrop(imageSlot, 'image');
  wireDrop(pdfSlot, 'pdf');

  root.addEventListener('click', (event) => {
    const target = event.target as HTMLElement;

    const open = target.closest<HTMLElement>('[data-open]');
    if (open) {
      openInput(open.dataset.open);
      return;
    }

    const modeButton = target.closest<HTMLElement>('[data-mode]');
    if (modeButton) {
      actions.mode(modeButton.dataset.mode as Mode);
      return;
    }

    const fitButton = target.closest<HTMLElement>('[data-fit]');
    if (fitButton) {
      actions.fit(fitButton.dataset.fit as FitMode);
      return;
    }

    const action = target.closest<HTMLElement>('[data-action]')?.dataset.action;
    switch (action) {
      case 'back':
        actions.back();
        break;
      case 'camera':
        openInput('camera');
        break;
      case 'rotate':
        actions.rotateImage();
        break;
      case 'remove-image':
        actions.removeImage();
        break;
      case 'remove-pdf':
        actions.removePdf();
        break;
      case 'generate':
        actions.generate();
        break;
    }
  });

  function onPaste(event: ClipboardEvent): void {
    if (!root.isConnected || !event.clipboardData) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest('input, textarea, [contenteditable="true"]')) return;

    const items = Array.from(event.clipboardData.items);
    const imageItem = items.find((item) => item.kind === 'file' && item.type.startsWith('image/'));
    const file = imageItem?.getAsFile();
    if (!file) return;
    event.preventDefault();
    actions.selectImage(file);
  }
  window.addEventListener('paste', onPaste);

  return {
    el: root,
    update,
    destroy() {
      window.removeEventListener('paste', onPaste);
    },
  };
}
