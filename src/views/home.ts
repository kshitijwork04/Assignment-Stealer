import type { Mode } from '../types';
import { brandMark, icon } from '../ui/icons';

export interface HomeActions {
  choose(mode: Mode): void;
  preload(): void;
}

function sheetContent(): string {
  return `<span class="name-block"></span><span class="sheet-line"></span><span class="sheet-line short"></span>`;
}

export function createHomeView(actions: HomeActions): HTMLElement {
  const root = document.createElement('div');
  root.className = 'screen screen-home';

  root.innerHTML = `
    <header class="topbar">
      <div class="brand">
        ${brandMark(30)}
        <span class="brand-name">Assignment Stealer</span>
      </div>
      <span class="privacy-chip">${icon('lock', 15)} On-device</span>
    </header>

    <main class="home-main">
      <section class="hero">
        <h1 class="hero-title" tabindex="-1">new Name. <span class="grad-text">Same assignment.</span></h1>
        <p class="hero-lede">Replace or add your name page. Done on your device.</p>
      </section>

      <section class="mode-grid" aria-label="Choose a mode">
        <button class="mode-card" type="button" data-mode="replace">
          <span class="paper-clip" aria-hidden="true"></span>
          <span class="mode-visual" aria-hidden="true">
            <span class="stack stack-replace">
              <span class="stack-sheet stack-old">${sheetContent()}</span>
              <span class="stack-sheet stack-new">${sheetContent()}</span>
              <span class="stack-badge">${icon('swap', 16)}</span>
            </span>
          </span>
          <span class="mode-body">
            <span class="mode-title">Replace name page</span>
            <span class="mode-desc">Swap page 1 for your name page. Page count stays the same.</span>
          </span>
          <span class="mode-go" aria-hidden="true">${icon('arrow-right', 20)}</span>
        </button>

        <button class="mode-card" type="button" data-mode="add">
          <span class="tape" aria-hidden="true"></span>
          <span class="mode-visual" aria-hidden="true">
            <span class="stack stack-add">
              <span class="stack-sheet stack-old">${sheetContent()}</span>
              <span class="stack-sheet stack-new">${sheetContent()}</span>
              <span class="stack-badge stack-badge--add">+1</span>
            </span>
          </span>
          <span class="mode-body">
            <span class="mode-title">Add name page</span>
            <span class="mode-desc">Insert your name page before page 1. Every original page stays.</span>
          </span>
          <span class="mode-go" aria-hidden="true">${icon('arrow-right', 20)}</span>
        </button>
      </section>

      <p class="trust-line">${icon('lock', 16)} Files never leave your device.</p>
    </main>

    <footer class="home-foot">
      <span>Made for assignments you’re allowed to submit.</span>
      <span class="dot" aria-hidden="true">·</span>
      <span>No account. No uploads. No tracking.</span>
    </footer>
  `;

  root.querySelectorAll<HTMLButtonElement>('.mode-card').forEach((card) => {
    const mode = card.dataset.mode as Mode;
    card.addEventListener('click', () => actions.choose(mode));
    const warm = () => actions.preload();
    card.addEventListener('pointerenter', warm, { once: true });
    card.addEventListener('pointerdown', warm, { once: true });
    card.addEventListener('focus', warm, { once: true });
  });

  return root;
}
