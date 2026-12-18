# ResumeSuper

[Development handoff](ULTRA.md) · [Current build and checks](docs/product/DELIVERY.md) · [Product roadmap](ROADMAP.md) · [Research](docs/product/RESEARCH.md) · [Usability protocol](docs/product/VALIDATION.md)

ResumeSuper is a local-first resume editor under development. Choose a layout, type on the page, and download a PDF with selectable text. There is no account, export fee, page quota or watermark. The public release, license choice and donation setup are pending.

## Run the editor

Use Node.js 22.13 or newer and npm. The tested version is pinned in `.nvmrc`. The editor needs JavaScript and a secure browser context. Localhost works for development.

```sh
npm ci
npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

Open [the editor](http://127.0.0.1:5173/) or [start a new resume](http://127.0.0.1:5173/?start=blank). Keep the same host and port to see previous drafts. The production preview on a different port has separate storage. Use an editable backup to move between them.

## Make a resume

1. Select **Start yours** on the example or **My resumes → New resume**. Change template if desired. Choose a first-job, experienced or default section order. A new personal draft has no example text or photo.
2. Click a field on the page. On a phone, tap one to open a larger editor. **Done** and the arrows save the current field. **Cancel** discards the current field change. The three-dot menu opens entry or section controls.
3. Use **Content** to jump between sections, the eye to change visibility and the six-dot handle to move or manage a section. Jobs, projects and degrees each have their own menu. Press Enter in a bullet to split it. Keyboard undo and redo use Ctrl or Command with Z and Shift Z. History resets on switching drafts or reloading.
4. Use **Design** to try Classic, Compact, Graduate, Editorial or Studio. Apply a design to keep it, or cancel the preview. Change colors, spacing, margins, type size or A4 and US Letter paper. Personal photos are optional.
5. **Review** links to missing details and shows the expected text order. **Preview** hides empty fields and controls. **Download PDF** generates a local file. Some scripts need your device’s fonts. If prompted, choose **Print or save as PDF** and check the result in print preview.

## Keep and recover drafts

The editor stores drafts in this browser’s IndexedDB. Clearing site data or losing the browser profile can remove them. There is no online copy or account recovery. People with access to this browser profile can see the drafts.

- **My resumes** opens the library. Copy a resume for a new role or move it to Trash. Trash can be restored until permanently deleted. **Clear device** removes this editor’s local data after confirmation. It cannot remove downloaded files.
- The save indicator and **Document options** offer an editable JSON backup. **Back up all** includes Trash. Backups contain private text, photos and hidden entries. Keep them private and send the PDF to employers. Files can contain up to 500 drafts and 20 MB of data.
- **Restore backup** shows a summary before importing separate copies. Existing drafts keep their IDs. When two tabs disagree, save the edits as another copy or back them up before discarding changes. If saving fails, keep the tab open and download a backup.
- Phase 1 data at the same origin is migrated automatically. The original key remains until the new record is verified. If verification fails, **Save original Phase 1 file** preserves the old input. A valid original JSON file can also be restored manually. See [migration and rollback notes](docs/product/DELIVERY.md#recovery-and-rollback).

## Development

Vite builds static HTML, CSS and TypeScript. No backend is required. The app uses self-hosted fonts and has no analytics. The editor requests the PDF module only on export.

| Files | Responsibility |
|---|---|
| [model](src/model.ts), [backup](src/backup.ts) | Document types, examples, history, backup validation and migration |
| [storage](src/storage.ts), [session](src/session.ts), [library](src/library.ts) | IndexedDB transactions, revision checks, autosaving, recovery and library commands |
| [app](src/app.ts), [ui](src/ui.ts), [touch](src/touch.ts), [review](src/review.ts) | Editing commands, controls, phone fields and review |
| [templates](src/templates.ts), [layout](src/layout.ts), [pdf](src/pdf.ts) | Template definitions, measured page breaks, reading order and PDF generation |

## Verify changes

```sh
npm run build
npm run preview
```

For a fresh checkout, install the Playwright browsers once after `npm ci`. The local development server can stay on 5173. Leave port 4180 free for the test preview.

```sh
npx playwright install chromium webkit firefox
npm run verify
```

`npm run verify` checks formatting, builds once with strict TypeScript checks, runs the main Playwright suite, then runs the portable workflows in WebKit and Firefox. Run `npm test` or `npm run test:engines` to repeat either suite separately. The main suite uses installed Chromium or the local Chrome channel. Set `BROWSER_CHANNEL=chrome` to select Chrome. The WebKit and Firefox runner honors `PLAYWRIGHT_BROWSERS_PATH` and can use the existing project cache in `tmp/browsers/`.

With the development server on port 5173, `npm run previews` rebuilds the template thumbnails from fictional data in an isolated profile. See [asset notes](ASSETS.md) for the sample portrait and font notices. The [original sample PDF](output/pdf/resume-super-sample.pdf) is the Phase 1 reference.
