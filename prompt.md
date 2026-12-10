# Build prompt: Assignment Stealer

You are a senior product designer and front-end engineer. Build the app below completely, to a polished, shippable standard.

## 0. Before you write code
1. Read `current_progress.md`. If work already exists, continue from "Next steps". Do not restart or redesign finished parts.
2. Update `current_progress.md` after every milestone (rules in section 10).
3. Make sensible decisions yourself. Ask me only if something blocks you.

## 1. The product
A tiny, fast, premium app that puts your name page (cover page) on an assignment PDF. It is meant for assignments the user is allowed to submit, such as their own or group work.

Two modes:
- **Replace name page:** page 1 of the PDF is removed and my name page image takes its place. Page count stays the same.
- **Add name page:** my name page image is inserted before page 1. All original pages stay. Page count goes up by one.

Inputs in both modes: one image (the name page) and one PDF (the assignment). Output: a new PDF. The original file is never changed.

## 2. Tech
- Mobile-first installable web app (PWA) that also looks great on desktop.
- Vite + TypeScript, no heavy UI framework, plain CSS with design tokens.
- `pdf-lib` for editing, run inside a Web Worker so the UI never freezes.
- `pdfjs-dist` for page thumbnails, lazy-loaded after first paint.
- 100% on-device. No backend, login, analytics or uploads. Works offline after the first visit.
- Bundle all fonts and libraries locally.

## 3. Screens and flow
**Home**
- App name and one line: "Your name page, in seconds."
- Two large cards: "Replace name page" and "Add name page", each with a small animated page-stack illustration showing what it does.
- A quiet trust line: "Files never leave your device."

**Workspace** (same layout for both modes)
- A segmented switch at the top to change mode without losing files.
- Step 1: name page image. Tap, drag and drop, paste, or take a photo. Show a thumbnail, rotate button and remove button.
- Step 2: assignment PDF. Tap or drag and drop. Show file name, size, page count and page 1 thumbnail.
- A before/after preview of the first pages, so the result is clear before creating it.
- One sticky primary button: "Replace page" or "Add page". Disabled until both files are ready, with a hint saying what is missing.

**Done**
- Preview of the new first page and the total page count.
- Editable file name (default: `<original>-with-name-page.pdf`).
- Buttons: Download, Share (Web Share API, only if supported), Start again.

## 4. Design direction
Feel: calm, sharp, expensive. Like a well-made native app, not a template.
- Dark theme by default, with a light theme that follows the system setting.
- Dark: background `#0B0C10`, surface `#15171E`, border `#262A35`, text `#F4F5F7`, muted `#9AA0AE`.
- Accent: violet `#7C6CFF` to `#9D8CFF`. Success: `#3DDC97`. Error: `#FF6B6B`.
- Light: background `#F7F7F9`, surface `#FFFFFF`, text `#14151A`.
- Type: Inter for UI, a tighter display weight for headings. Clear hierarchy, few sizes.
- 8px spacing grid, 16 to 20px corner radius, soft layered shadows, 1px hairline borders.
- Page thumbnails look like real paper with a slight stacked depth.
- Motion: 150 to 250ms, ease-out. Cards lift on hover and press in on tap. In the preview, the new page slides into place (swapping out the old one in Replace mode). A small checkmark draws on success. Respect `prefers-reduced-motion`.
- No clutter, popups, ads or fake loading delays.

## 5. PDF behaviour
- New page size = size of the original page 1 as displayed (account for its rotation). Fallback: A4.
- Fit the image inside the page, centred, keeping its aspect ratio, on white. Never stretch or silently crop.
- Offer a "Fit / Fill" toggle. Fit is the default.
- Replace: remove page index 0, insert the new page at index 0.
- Add: insert the new page at index 0.
- All other pages must stay untouched, with no re-rendering or quality loss.

## 6. Images
- Accept JPG, PNG and WebP. Convert WebP before embedding. For HEIC, try to decode, otherwise explain how to save it as JPG.
- Apply EXIF orientation so phone photos are not sideways.
- Downscale very large photos to about 2480px on the long side (roughly 300 DPI on A4), keeping text crisp.

## 7. Errors and edge cases
Show short, friendly, inline messages that say what to do next:
- Wrong file type, empty file or damaged PDF.
- Password-protected PDF: say it must be unlocked first. Do not try to bypass it.
- One-page PDF in Replace mode: allow it, and say the result will be only the name page.
- Very large file (over 50 MB): warn that it may be slow, show progress, do not crash.
- Selecting a new file replaces the old one cleanly. Free object URLs and memory.

## 8. Speed ("fast like a flash")
- First screen usable in under 1 second on a mid-range phone over 4G.
- Initial JavaScript under 100 KB gzipped. Load PDF libraries on demand and preload them when a mode card is tapped.
- A 20-page PDF should be processed in under 2 seconds.
- Render only the thumbnails that are needed.

## 9. Quality bar
- Fully usable at 360px width. Tap targets at least 44px.
- Keyboard accessible, visible focus, labelled controls, good contrast.
- Add automated tests for both modes: page counts, page order, page size, rotated pages, one-page PDF.
- Test the real flow in a browser and fix what you find before saying it is done.
- Include a short `README.md` with how to run, build and deploy to a free static host.

## 10. `current_progress.md` rules
This file lets another AI continue with no explanation from me. Keep it short, accurate and current, with these sections:
- Project summary
- Decisions made (and why)
- Done
- In progress (exact file and what is left)
- Next steps (ordered)
- File map
- How to run and test
- Known bugs

Update it after every milestone and before you stop. Never mark something done unless you tested it.

## 11. Build order
1. Project setup and design tokens.
2. PDF engine in a worker, with tests.
3. Home and workspace screens.
4. Previews and Done screen.
5. Motion, themes, error states.
6. PWA and offline.
7. Performance check, accessibility check, README.

## Done means
Both modes work end to end on phone and desktop, the output opens correctly in common PDF readers, tests pass, and it looks and feels premium.
