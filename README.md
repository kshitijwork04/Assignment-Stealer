# Assignment Stealer

Put your name page on an assignment PDF, entirely on your device. Replace page 1 or add a new page before it. No account, no uploads, no tracking.

- **Replace name page** — page 1 is swapped for your image. Page count stays the same.
- **Add name page** — your image becomes page 1. Every original page stays.

## Stack

- Vite + TypeScript, plain CSS with design tokens, no UI framework.
- [`pdf-lib`](https://pdf-lib.js.org/) inside a Web Worker, so the interface never freezes.
- [`pdfjs-dist`](https://mozilla.github.io/pdf.js/) for page thumbnails, lazy-loaded after first paint.
- `vite-plugin-pwa` / Workbox for an installable, offline app. Fonts, PDF libraries and PDF.js runtime files are bundled locally.

## Run locally

Requires Node.js 20.19+ or 22.12+ (Vite 8).

```bash
npm install
npm run dev
```

`npm run dev` also regenerates the local assets (PDF.js CMaps/fonts/WASM and the app icons) before starting Vite. Open the printed URL.

## Test

```bash
npm test          # engine tests (Vitest)
npm run test:watch
```

The tests build real PDFs with `pdf-lib` and cover both modes: page counts, page order, page size, rotated pages, one-page PDFs, and the fit/fill geometry.

Optional realistic fixtures for manual testing:

```bash
node scripts/make-fixtures.mjs
```

## Build and preview

```bash
npm run build     # assets + typecheck + production build
npm run preview
```

The build writes `dist/`. Relative asset paths (`base: './'`) mean it works from a subdirectory too.

## Deploy

Upload the **contents of `dist/`** to any free static host:

- **Netlify** — build command `npm run build`, publish directory `dist`.
- **Vercel** — framework preset “Vite”, output directory `dist`.
- **Cloudflare Pages** — build command `npm run build`, output directory `dist`.
- **GitHub Pages** — publish `dist` (for example with `gh-pages`). Relative paths already support project sites.

Use HTTPS: service workers (offline support and installability) only run on HTTPS or `localhost`. It is a single-page app with no server routes; no rewrite rules are needed.

## How it works

```
src/
  app.ts            screen controller, file lifecycle, generation actions
  main.ts           boot + service worker registration (production only)
  state.ts          tiny shared app state and asset types
  types.ts          friendly error types shared by the UI and the worker
  pdf/
    engine.ts       pure pdf-lib logic (tested): page order, page size, layout
    worker.ts       Web Worker wrapper around the engine
    client.ts       main-thread client, progress events, preload
    thumb.ts        PDF.js inspection/render, lazy loaded
  image/
    process.ts      decode (EXIF-aware), downscale, flatten to white JPEG
  views/
    home.ts         landing screen and mode cards
    workspace.ts    uploads, preview, fit/fill, sticky action bar
    done.ts         result preview, rename, download, share, restart
  styles/app.css    design tokens, dark/light themes, responsive layout
  ui/               icons and small formatting helpers
```

Key behaviour:

- New page size matches page 1 **as displayed** (rotation accounted for), falling back to A4.
- The image is fitted or filled without stretching, centred on white. Fit is the default.
- In replace mode the new page is inserted at index 0 after removing page 1; all other pages are copied untouched.
- Images are decoded with EXIF orientation, downscaled to 2480 px on the long edge and re-encoded as a high-quality JPEG on white before embedding.
- Object URLs and bitmaps are freed when files are replaced or removed, and stale work is cancelled with tokens.

## Privacy

Files never leave the browser. There is no backend, login, analytics, remote font or CDN request. After the first visit the app is cached by the service worker and works fully offline, including PDF previews and generation.

## Known limits

- Password-protected PDFs must be unlocked first; the app explains this and never tries to bypass protection.
- HEIC photos work only where the browser can decode them (currently Safari). Elsewhere the app tells the user to export the photo as JPG.
- PDFs over 50 MB are allowed but show a notice that creation may take longer.
- Web Share is shown only when the browser supports sharing files.

---

Made by Kshitij Nikhare 🛠️

## Deploy on Vercel

- **Framework Preset**: Vite
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
