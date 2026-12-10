# Current progress: Assignment Stealer

Last updated: 10 Dec 2026

## Project summary
A fast, premium, on-device PWA that puts a name page image on an assignment PDF the user is allowed to submit.
- Replace mode: swap PDF page 1 for the image (page count unchanged).
- Add mode: insert the image before page 1 (page count +1).

The full specification is in `prompt.md`.

## Decisions made
- Vite + TypeScript + plain CSS tokens; no UI framework, keeping the initial bundle tiny.
- `pdf-lib` runs in a module Web Worker; `pdfjs-dist` is dynamically imported for thumbnails only.
- All libraries and fonts are bundled locally. PDF.js CMaps, standard fonts and WASM are copied into `public/pdfjs/` by `scripts/copy-pdfjs.mjs`.
- Images are always flattened to a white-backed JPEG (quality 0.92, max long edge 2480) before embedding, so WebP/EXIF/rotation are handled once and output PDFs stay small.
- The new page uses the displayed size of original page 1, including quarter-turn rotation, with A4 fallback.
- Done screen previews the processed name page on the output page's aspect ratio with the same fit/fill rule, instead of re-parsing the generated PDF. This keeps a 20-page job fast; the generated blob is still validated in browser testing and by the engine tests.
- PWA: `vite-plugin-pwa` generateSW, auto-update, precache includes `.mjs` so the PDF.js worker works offline; service worker registered only in production.
- App icons and favicon are generated locally by `scripts/make-icons.mjs` (no image dependencies).
- Error copy is centralised in `src/types.ts` so the main bundle does not import `pdf-lib`.
- "College Desk" visual system: paper `#F3EEE2`, sheet `#FFFDF7`, ink `#1C1B19`, faded ink `#6B675E`, highlighter `#FFE14D`, red pen `#D9432F` and ballpoint blue `#2447B5`. Flat paper with a faint grain, 1.5 px ink rules, 4 px corners, solid offset shadows with no blur, left-aligned asymmetric layouts and at most one decoration per section.
- Bricolage Grotesque (headings), IBM Plex Sans (UI) and Caveat (three small margin notes only) are bundled locally; no network font requests.
- Dark mode is a warm "night desk": `#191815` charcoal, cream text, the same highlighter and no purple.
- Theme-aware `*--ink` tokens keep small accent/success/error text above 4.5:1 in both themes. Red-pen `#D9432F` is reserved for large marks and strokes, with `--red-ink` used for small red copy.

## Done
Everything in the spec is implemented and tested:

- Setup, College Desk design tokens, night-desk dark theme, locally bundled Bricolage Grotesque / IBM Plex Sans / Caveat, icons and favicon.
- PDF engine in a worker (`src/pdf/engine.ts`, `worker.ts`, `client.ts`) with progress events.
- Automated tests in `tests/engine.test.ts`: 10 passing (replace/add counts, order via distinct page sizes, rotated page displayed size, one-page replace, fit/fill geometry, damaged PDF).
- Home, Workspace and Done screens with uploads (tap, drag-drop, paste, camera), rotate, remove, fit/fill, before/after preview, sticky action bar, missing-file hints.
- Every screen restyled to College Desk: highlighter strokes behind key headline words, two tilted home sheets (one paper-clipped, one taped) that straighten on hover, a red-pen "press this" arrow at the Generate button, a "DONE" rubber stamp on the result, and handwritten Caveat margin notes. No violet gradients, glows, glass panels or generic icon tiles remain.
- Compact home layout still fits a 1366×650 viewport without scrolling; the 360 px layout has no horizontal overflow. Motion stays limited to short opacity/translate entrances, the preview sheet slide, the sheet tilt/straighten and button-press feedback; under `prefers-reduced-motion` animations are disabled and transitions snap.
- 50 MB notice, wrong type / empty / damaged / encrypted PDF messages, one-page replace notice, HEIC guidance.
- Keyboard focus management (headings focused on screen change), labelled controls, visible focus, 44 px targets on touch, reduced-motion support.
- PWA manifest, icons, service worker, full offline flow verified: load, inspect PDF, generate and preview offline.
- README with run/build/test/deploy instructions.
- Browser-tested in Chrome at 1366×650 desktop and 360 px mobile, dark and light themes:
  - Replace 4-page PDF → 4 pages, page 1 replaced.
  - Add to 1-page PDF → 2 pages, name page first.
  - Rotated page 1 (595×842 @90°) → new page 842×595 landscape.
  - Image rotation swaps dimensions and preview; Fit/Fill updates the new-page preview; mode switching keeps both files and updates labels and counts.
  - 20-page PDF generated in ~100–135 ms in the production build after the first inspection (well under the 2 s target).
  - Offline production build processed a PDF end to end.
- Theme verification: all screens and states checked at 1366×650 and 360 px in both themes; no horizontal overflow; home fits 1366×650 without scrolling; reduced-motion disables the screen/hero entrances and snaps the sheet transitions. Small-text contrast is at least 4.87:1 on paper and 5.67:1 in dark mode; the highlighter keeps dark ink on yellow in both themes.
- The regenerated PWA icons use only the paper/ink/highlighter/red palette (verified by sampling the PNGs), and the manifest/favicon/theme colours match the new theme.
- Bundle sizes: initial JS 11.17 kB gzip + CSS 6.50 kB gzip; PDF.js is a lazy 142.44 kB gzip chunk. Well under the 100 kB initial-JS budget.
- Fixed a mobile bug found in testing: the screen entrance used a lingering transform, which made the fixed action bar anchor to the page instead of the viewport. Entrance is now opacity-only.

## In progress
- Nothing. Ready for review.

## Next steps
1. Optional: run Lighthouse/axe for a final second opinion on the production build.
2. Optional: add a Playwright smoke test if browser automation is desired in CI.

## File map
- `prompt.md`: original specification.
- `README.md`: run, test, build and deploy instructions.
- `index.html`: shell, meta, inline theme background.
- `vite.config.ts`: build, worker, PWA and Vitest config.
- `scripts/copy-pdfjs.mjs`: copies PDF.js runtime assets and the Bricolage Grotesque, IBM Plex Sans and Caveat woff2 files into the project.
- `scripts/make-icons.mjs`: generates PNG app icons.
- `scripts/make-fixtures.mjs`: creates optional manual-test PDFs in `test-fixtures/`.
- `src/main.ts`: boot, global drop guard, production service-worker registration.
- `src/app.ts`: screen routing, file selection/cleanup, generation, download/share/restart.
- `src/state.ts`: shared state and asset types.
- `src/types.ts`: modes, friendly `PdfProblem` / `ImageProblem` and message mapping.
- `src/pdf/engine.ts`: pure pdf-lib build logic (tested).
- `src/pdf/worker.ts`: worker message protocol.
- `src/pdf/client.ts`: worker client, progress, preload.
- `src/pdf/thumb.ts`: PDF.js inspection and first-page rendering.
- `src/image/process.ts`: validation, EXIF-aware decode, downscale/rotate/flatten to JPEG.
- `src/views/home.ts`, `workspace.ts`, `done.ts`: screens.
- `src/ui/icons.ts`, `format.ts`: inline SVG icons and formatting helpers.
- `src/styles/app.css`: College Desk tokens, paper grain, themes, layout, motion and responsive rules.
- `src/assets/fonts/`: locally bundled Bricolage Grotesque, IBM Plex Sans and Caveat woff2 files.
- `public/pdfjs/`, `public/icons/`, `public/favicon.svg`: static assets.
- `tests/engine.test.ts`: Vitest PDF engine tests.

## How to run and test
```bash
npm install
npm run dev       # http://localhost:5173, regenerates local assets first
npm test          # 10 engine tests
npm run build     # typecheck + production build + PWA precache
npm run preview   # serve dist/ (test offline here)
```

## Known bugs
None known. Password-protected PDFs and most HEIC files are intentionally rejected with guidance, as required by the spec.
