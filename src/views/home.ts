import type { Mode } from '../types';

export interface HomeActions {
  choose(mode: Mode): void;
  preload(): void;
}

export function createHomeView(actions: HomeActions): HTMLElement {
  const root = document.createElement('div');
  root.className = 'screen screen-home';

  root.innerHTML = `
    <header class="notebook-header">
      <img src="./favicon.svg" alt="" width="28" height="28" class="notebook-logo" />
      <span class="notebook-brand">Assignment Stealer</span>
    </header>

    <main class="notebook-main">
      <section class="notebook-hero">
        <div class="sticky-note">
          <span class="sticky-tape" aria-hidden="true"></span>
          <h1 class="sticky-headline" tabindex="-1">Who did the assignment?</h1>
        </div>

        <p class="red-note">
          <span class="red-note-wavy">Let's not get into that.</span>
          <span class="emoji-shadow">🖐🏻😶</span>
        </p>

        <p class="notebook-subtext">
          Give your PDF a fresh first page. Add a new name page or replace an existing one.
          No uploads, no drama. ⚡
        </p>
      </section>

      <section class="notebook-cards" aria-label="Choose a mode">
        <article class="notebook-card notebook-card--left">
          <h2 class="notebook-card-title">Replace name page</h2>
          <p class="notebook-card-desc">Page 1 gets swapped with your image.</p>
          <button class="notebook-btn notebook-btn--ink" type="button" data-mode="replace">
            Replace page
          </button>
        </article>

        <article class="notebook-card notebook-card--right">
          <h2 class="notebook-card-title">Add name page</h2>
          <p class="notebook-card-desc">Your image goes in before page 1.</p>
          <button class="notebook-btn notebook-btn--yellow" type="button" data-mode="add">
            Add page
          </button>
        </article>
      </section>
    </main>

    <footer class="notebook-foot">
      <span>Made by Kshitij Nikhare 🛠️</span>
    </footer>
  `;

  root.querySelectorAll<HTMLButtonElement>('.notebook-btn').forEach((btn) => {
    const mode = btn.dataset.mode as Mode;
    btn.addEventListener('click', () => actions.choose(mode));
    const warm = () => actions.preload();
    btn.addEventListener('pointerenter', warm, { once: true });
    btn.addEventListener('pointerdown', warm, { once: true });
    btn.addEventListener('focus', warm, { once: true });
  });

  return root;
}
