# Development

[Contributor guide](../CONTRIBUTING.md) · [Verification](#verify-changes) · [Self-hosting](SELF-HOSTING.md) · [Local release procedure](RELEASE.md)

With [Vite running locally](http://127.0.0.1:5173/), use `node scripts/layout-guides.mjs` for the first 40 designs and `node scripts/specialty-guides.mjs` for the other 63. Append a template ID to either command to regenerate just that design. The [shared generator](../scripts/layout-guides.mjs) measures neutral prompts in an isolated browser using the editor's default A4 layout. It checks that each English and Indonesian resume and letter fits one page and that the resulting SVG loads.

Vite builds static HTML, CSS and TypeScript. No backend is required. The app uses self-hosted fonts. Only the official online Pages build sends [aggregate counts](../PRIVACY.md#hosted-usage-counts). The client in [usage.ts](../src/usage.ts) accepts fixed events without payloads. The [Pages checks](../scripts/check-pages.mjs) intercept all requests offline. The [editor icons](../src/editor-icons.ts) are included in the editor and dashboard HTML. The dashboard loads either starter templates or the document list. Editing inputs load when starting or opening work. The editor’s Indonesian labels use a versioned JSON file from the same origin. Guided creation, the studio, the profile tools, document readers, style presets, download options, and the PDF and Word generators load on demand. Vite serves the homepage separately. The [Vite configuration](../vite.config.ts) serves the same application shell at `/dashboard/` and `/editor/` in development and emits both static paths in production. They share migration, recovery and one editing session. Home checks for work without writing drafts.

| Files | Responsibility |
|---|---|
| [Interface guide](product/DESIGN.md), [shared styles](../src/system.css), [page controls](../src/page-controls.css) | Visual conventions, controls, focus and the boundary between editing and printed content |
| [Homepage](../index.html), [feature illustrations](../src/home/features.css), [navigation](../src/home/main.ts), [return visits](../src/home/returning.ts) | First visit, language choice, legacy entry links and read-only draft detection |
| [Menus](../src/home/navigation.css), [comparison](../src/home/why.ts), [tool directory](../src/home/tools.ts), [industries](../src/home/industries.ts), [pricing and help](../src/home/closing.css) | Homepage navigation, bilingual examples, free offer, FAQ and project information |
| [Style selector](../src/home/hero.ts), [waves](../src/home/waves.ts), [example navigation](../src/home/tools.ts), [feature tour](../src/home/tour.ts), [design](../src/home/customize.ts), [page fit](../src/home/fit.ts), [copies](../src/home/copies.ts) | Interactive homepage illustrations with fictional data and reduced-motion support |
| [Catalog](../src/catalog.ts), [gallery](../src/home/gallery.ts), [walkthrough](../src/home/demo.ts) | Shared template options, preview controls and a four-step tour from design to PDF |
| [Dashboard](../src/dashboard.ts), [document list](../src/dashboard-documents.ts), [starter layouts](../src/dashboard-templates.ts), [styles](../src/dashboard.css), [document actions](../src/document-tools.ts), [guide generator](../scripts/layout-guides.mjs), [personal previews](../src/paper-preview.ts) | First use, personal documents, search, sorting, Trash and local file actions |
| [Editor](../editor/index.html), [model](../src/model.ts), [backup](../src/backup.ts) | Document types, examples, history, backup validation and migration |
| [storage](../src/storage.ts), [session](../src/session.ts), [library](../src/library.ts), [versions](../src/versions.ts) | IndexedDB transactions, revision checks, autosaving, recovery, saved achievements and library commands |
| [app](../src/app.ts), [input loading](../src/editor-input.ts), [ui](../src/ui.ts), [touch](../src/touch.ts), [review](../src/review.ts), [selection](../src/selection.ts) | Editing commands, controls, phone fields, review and caret restoration |
| [Workspace styles](../src/workbench.css), [style presets](../src/style-presets.ts), [file options](../src/file-options.ts), [icons](../src/editor-icons.ts) | Responsive controls, coordinated styles, export choices and static SVG paths |
| [marks](../src/marks.ts), [format](../src/format.ts), [field tools](../src/smart-fields.ts), [locale](../src/locale.ts), [Indonesian messages](../src/indonesian-messages.ts) | Formatting ranges, selection tools and interface language |
| [Interview](../src/interview.ts), [wording](../src/interview-writing.ts), [entry points](../src/launch.ts) | Local questions, optional wording and handoff after approval |
| [Studio](../src/studio.ts), [professions](../src/professions.ts), [collection](../src/collection.css) | Profession starts and independent design controls |
| [Profile](../src/career-profile.ts), [selection](../src/career-copy.ts), [local storage](../src/profile-store.ts) | Local comparison, selective copying and atomic source checks |
| [guidance](../src/guidance.ts), [bullet help](../src/bullet-help.ts), [coach](../src/coach.ts), [writing](../src/writing.ts) | Full examples, suggestions for specific occupations and bullet feedback |
| [inspection](../src/inspection.ts), [check-pdf](../src/check-pdf.ts), [job-match](../src/job-match.ts) | Optional readability checks, PDF text comparison and local job comparison |
| [templates](../src/templates.ts), [layout](../src/layout.ts), [pdf](../src/pdf.ts), [word](../src/word.ts) | Template definitions, measured page breaks, reading order, PDF and editable Word generation |
| [importer](../src/importer.ts), [review after file selection](../src/import-review.ts), [reader](../src/read-file.ts), [mapping](../src/map-resume.ts) | Local file handling, review and conversion to a new resume |

## Verify changes

Use the [journey index](product/JOURNEYS.md) to find tests for a particular change. The [validation checklist](product/VALIDATION.md) covers manual checks and [pilot evaluation](product/AI.md) explains how to replay fictional job matches offline.

Start with `npm ci` from the project root. Use `npm run dev` to run the editor on its [usual local address](../README.md#run-the-editor).

```sh
npm run build
npm run preview
```

The static build lives in `dist/`. It expects a secure origin with the files at the site root. Serve the three directory indexes at `/`, `/dashboard/` and `/editor/` and keep the asset paths intact. The dashboard and editor share a document shell. Sending all routes to the homepage breaks direct links. A change of scheme, hostname or port gives the browser a separate draft store. Use an editable backup to transfer work.

The [Pages configuration](../scripts/pages-policy.ts) adds a content security policy, a framing guard and project links. Run `npm run check:pages` to exercise both modes on simulated HTTPS origins with no live traffic. Only the AI build at exactly `https://resumesuper.github.io` can use the production Worker. Follow [the launch guide](LAUNCH.md) to check the full sign-in and generation path with fixtures.

The [AI pilot](../src/ai-available.ts) is off in `dist/` and in normal development. Only `npm run dev:ai` on 127.0.0.1:5173 can reach the local Worker. Playwright serves a separate fixture build in `tmp/browser-build/` on port 4180. Elsewhere, the editor can compare pasted job text, tailor a copy and export without a Worker. The [standalone checks](../tests/home-download.spec.ts) serve built files through Playwright at a simulated HTTPS origin, verify both PDFs and restore a backup in a fresh browser profile. To repeat just those checks after `npm run build:test`, run `npx playwright test tests/home-download.spec.ts -g "static build"`, then `node scripts/test-engines.mjs tests/home-download.spec.ts -g "static build"`.

For a fresh checkout, install the Playwright browsers once after `npm ci`. The local development server can stay on 5173. Leave port 4180 free for the test preview.

```sh
npx playwright install chromium webkit firefox
npm run verify
```

`npm run verify` checks formatting, type-checks and builds both the standalone site and the fixture version, runs the main Playwright suite, then runs the portable workflows in WebKit and Firefox. Run `npm test` or `npm run test:engines` to repeat either suite separately. The main suite uses installed Chromium or the local Chrome channel. Set `BROWSER_CHANNEL=chrome` to select Chrome. The WebKit and Firefox runner honors `PLAYWRIGHT_BROWSERS_PATH` and can use the existing project cache in `tmp/browsers/`.

Run `npm run measure` separately with port 4180 free. It builds the app and measures five independent cold loads each for home, dashboard and the explicit editor example. It also measures time to the first field after choosing sections, paired exports and 100 insertions on three pages in throttled desktop Chrome. See [the measurement conditions](product/DELIVERY.md#performance).

With the development server on port 5173, `npm run previews` rebuilds the 103 gallery previews and matching sample letter from fictional data in an isolated profile. Run `npm run previews -- --compare` to refresh the separate comparison set. See [asset notes](../ASSETS.md) for the sample portrait and font notices. The [original sample PDF](../output/pdf/resume-super-sample.pdf) is the Phase 1 reference.
