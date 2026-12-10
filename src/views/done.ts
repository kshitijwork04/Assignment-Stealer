import { state } from '../state';
import { escapeHtml, withPdfExtension } from '../ui/format';
import { brandMark, icon } from '../ui/icons';

export interface DoneActions {
  back(): void;
  rename(name: string): void;
  download(): void;
  share(): void;
  restart(): void;
}

export interface DoneView {
  el: HTMLElement;
  update(): void;
}

export function createDoneView(actions: DoneActions): DoneView {
  const output = state.output;
  const root = document.createElement('div');
  root.className = 'screen screen-done';

  const pageCount = output?.pageCount ?? 0;
  const aspect =
    output && output.width && output.height ? `${output.width}/${output.height}` : '210/297';

  root.innerHTML = `
    <header class="topbar topbar--workspace">
      <button class="icon-btn" type="button" data-action="back" aria-label="Back to adjust the files">
        ${icon('arrow-left', 20)}
      </button>
      <div class="brand brand--compact">
        ${brandMark(24)}
        <span class="brand-name">Assignment Stealer</span>
      </div>
      <span class="privacy-chip">${icon('lock', 15)} On-device</span>
    </header>

    <main class="done-main">
      <section class="done-hero">
        <span class="stamp" aria-hidden="true">Done</span>
        <h1 class="done-title" tabindex="-1">Your PDF is <span class="grad-text">ready.</span></h1>
        <p class="done-sub">${state.mode === 'replace' ? 'Page 1 now carries your name page. Every other page is untouched.' : 'Your name page is now page 1. Every original page is still there.'}</p>
      </section>

      <div class="done-grid">
        <section class="card done-preview" aria-label="Preview of the new first page">
          <div class="done-paper-wrap">
            <div class="paper paper--lifted" style="aspect-ratio:${aspect}">
              ${
                output?.thumbUrl
                  ? `<img src="${output.thumbUrl}" alt="The new first page of your PDF" style="object-fit:${state.fit === 'fill' ? 'cover' : 'contain'}" />`
                  : ''
              }
            </div>
          </div>
          <p class="done-meta"><strong>${pageCount} page${pageCount === 1 ? '' : 's'}</strong> · ${state.mode === 'replace' ? 'page 1 replaced' : 'name page added'}</p>
        </section>

        <section class="card done-panel">
          <label class="field-label" for="output-name">File name</label>
          <input
            id="output-name"
            class="text-input"
            type="text"
            value="${escapeHtml(output?.fileName ?? '')}"
            spellcheck="false"
            autocomplete="off"
            autocapitalize="off"
            enterkeyhint="done"
          />
          <p class="field-hint">Downloads as a new PDF. Your original file is never changed.</p>
          <span class="hand-note hand-note--done" aria-hidden="true">yours to keep</span>

          <div class="done-actions">
            <button class="btn btn-primary" type="button" data-action="download">
              ${icon('download', 19)} Download
            </button>
            <button class="btn btn-ghost" type="button" data-action="share" hidden>
              ${icon('share', 19)} Share
            </button>
          </div>

          <button class="link-btn link-btn--quiet" type="button" data-action="restart">
            ${icon('restart', 16)} Start again
          </button>
        </section>
      </div>
    </main>
  `;

  const nameInput = root.querySelector<HTMLInputElement>('#output-name')!;
  const shareButton = root.querySelector<HTMLButtonElement>('[data-action="share"]')!;
  const hint = root.querySelector<HTMLParagraphElement>('.field-hint')!;

  nameInput.addEventListener('input', () => {
    actions.rename(nameInput.value);
    const cleaned = withPdfExtension(nameInput.value);
    hint.textContent =
      cleaned === nameInput.value.trim()
        ? 'Downloads as a new PDF. Your original file is never changed.'
        : `Will be saved as “${cleaned}”.`;
  });

  nameInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      nameInput.blur();
      actions.download();
    }
  });

  root.addEventListener('click', (event) => {
    const action = (event.target as HTMLElement).closest<HTMLElement>('[data-action]')?.dataset.action;
    switch (action) {
      case 'back':
        actions.back();
        break;
      case 'download':
        actions.download();
        break;
      case 'share':
        actions.share();
        break;
      case 'restart':
        actions.restart();
        break;
    }
  });

  function update(): void {
    if (!state.output) return;
    if (nameInput.value !== state.output.fileName) {
      nameInput.value = state.output.fileName;
    }
    const file = new File([state.output.blob], withPdfExtension(state.output.fileName), {
      type: 'application/pdf',
    });
    const shareable =
      typeof navigator.share === 'function' &&
      typeof navigator.canShare === 'function' &&
      navigator.canShare({ files: [file] });
    shareButton.hidden = !shareable;
  }

  return { el: root, update };
}
