# Development status

[Roadmap](../../ROADMAP.md) · [M2 acceptance criteria](M2.md) · [Test protocol](VALIDATION.md)

**18 December 2026 · Local development build**

The near-term goal is for a new applicant to finish a correct PDF and safely reuse it for a second application. Engineering and UI/UX take priority. The public site, SEO, launch copy, donations and promotion are on hold. No public deployment or outreach has taken place.

## Who owns what

| Responsibility | Current work |
|---|---|
| Product and engineering lead | Prioritize scope, integrate changes, run acceptance checks and record outstanding risks. Keep release decisions separate from local development. |
| UI/UX lead | Review first use, labels, field editing, responsive layouts and keyboard paths. Own interaction fixes and regression tests. |
| Frontend engineering | Keep field guidance, accessible controls and review links consistent across section types. |
| Storage engineering | Protect existing data during upgrades, concurrent edits, import, backup and deletion. |
| Template and PDF engineering | Preserve content, print dimensions and reading order in every design. |
| Quality review | Reproduce errors with fictional data, record browser coverage and rerun affected workflows. |

These responsibilities describe how work is divided during development sessions. The local app has no background agent service.

## Phase two · Current build

The local editor implements all three priorities in [ULTRA.md](../../ULTRA.md). The starting checkpoint was `e0467c9`. The brief is in `ab2369f`, draft validation and revisions in `89a29ac`, template and PDF work in `b480430`, document tools in `8a89387`, PDF link corrections and notices in `0b381c6`, bilingual tools in `392da7c`, editor integration in `10f8136` and the final workflow tests in `97ab5ea`.

| Priority | What changed | Checks and findings |
|---|---|---|
| Editing and guidance | Bold, italics, safe links, page-break excerpts, contextual tips, complete first-job and experienced examples, ten previous saves per draft | Checked selection, split bullets, cancel, undo, reload, backups and concurrent restore. Fixed selection loss after closing writing help, a clipped phone toolbar, and a missing line break when continuing a letter. |
| Design and output | Duo and Rail, main and side section placement, Inter and Source Serif 4, line and letter spacing | All 42 combinations of seven designs, two paper sizes and three lengths passed PDF and print checks. Tested wrapped links, long columns, photos, hidden fields and page order. A URL with an unmatched parenthesis exposed a PDF annotation error. Encoding link targets as hex strings fixed it. |
| Document workflows | Local PDF and DOCX text import, editable Word downloads, paired letters, saved achievements and Indonesian controls | Checked corrections and cancel before import, protected and malformed files, hidden text, letter separation, copies and language switching. Verified that document text matching interface labels survives. Switching documents on a narrow screen keeps the keyboard closed. |

**Verification.** `npm run verify` passed formatting, strict TypeScript, Vite and **115 browser runs** in isolated profiles using fictional data. Headless Chrome ran 89 cases. Playwright WebKit and Firefox each ran 13, including four new workflows for Word and PDF, letters, layout changes and language switching. The earlier applicant paths A–C remain in the suite. The Phase 1 fixtures are unchanged.

**Visual checks.** Reviewed desktop and narrow-screen captures of the editor, writing help, formatting and letter controls, plus rendered PDF and Word samples. Validated the structure of three exported DOCX samples and checked a LibreOffice rendering. No native Microsoft Word session was performed. The local [homepage direction](../../ROADMAP.md#homepage-direction--deferred-until-editor-validation) describes proposed first-use checks. Its public implementation remains on hold.

### Limits and recovery

- Import reads text, with a review step before it creates a separate draft. Columns, tables, dates and headings can be misread. Images and original styling are omitted. Use a text PDF or DOCX up to 8 MB and 80,000 characters. The PDF limit is 30 pages. The Word reader limits the main XML to 2 MB and the declared expanded archive to 32 MB and 512 entries. Scans require external text recognition. Password protection and legacy DOC files are unsupported.
- Word uses editable, single-column paragraphs with Arial or Georgia. Office software can repaginate. For precise layout use PDF. Other scripts still depend on local browser print fonts. The resume and letter share profile details and design. Each file contains the active document only.
- JSON carries current draft data including the paired letter, hidden entries, formatting and photos. Earlier saves and the achievement library stay on the device. Clearing device data deletes both. Keep private backups before clearing storage.
- Existing IndexedDB v2 and legacy drafts remain readable. Older builds have strict field and template validation and can reject newer records even with the same version number. Keep the current reader and a JSON backup available. The historical rollback check below covers earlier builds only. Use a compatible build or a forward fix for these records.

### Outstanding checks

No real applicant, physical phone, assistive technology, native Safari or Edge, native Word, fluent Indonesian reviewer or staged rollback session is established by these results. Follow [the validation protocol](VALIDATION.md) before making usability, performance on real phones, accessibility or release claims.

## Earlier engineering baseline at `e0467c9`

- **M2 engineering** covers versioned local drafts, verified migration, optimistic revision checks, automatic save, conflict recovery, explicit backup and restore, independent personal drafts and reversible design changes.
- **M3 and M4 features** include the starting-order choices, five switchable templates, readable phone editing, A4 and US Letter, section and entry controls, text-order review, contact and date checks and a reversible spacing suggestion when it can reduce the page count.
- **M5 features** include a local library, independent copies, Trash, permanent deletion, clear-device confirmation and collection backups. Library thumbnails represent the design and use fictional content. They do not show the applicant’s live resume.
- **M6 work** includes browser-engine tests, responsive layout checks, larger phone controls and a compressed JavaScript budget. Physical devices, screen readers and applicant trials remain open.

The implementation spans several planned milestones. An implemented feature does not establish that an applicant can use it unaided. Usability and release gates remain open.

### Findings and fixes

- **Protecting work.** A stale library could copy old text or clear a more recent edit. Copy and clear now check the source revisions inside the write transaction. A failed clear preserves the original Phase 1 file. An incomplete collection backup warns about unreadable data. Restore rejects section IDs that could redirect edits into another field.
- **Starting safely.** Editing just the example role or bullet could silently export someone else’s credentials. The editor now checks for remaining example details on download and app-initiated print. The applicant can keep the edits, start a clean draft or deliberately continue. This check uses known sample details and cannot catch every paraphrase or intercept the browser’s own print menu.
- **Editing.** Undo selected the whole field and deleting an empty bullet selected the preceding line. Typing could replace that text. History now records the caret and scroll position. Reflow preserves selections across page breaks. Mobile Tools releases the canvas on resize, and full-size menus can remove bullets and recover hidden jobs.
- **Output.** Empty bullets linked unrelated jobs across page breaks. The test resume with 18 additional jobs shrank from six pages to two. Large headers can flow across sheets. Whitespace-only entries, icons and headings stay out of print, review and PDF. The fit preview counts printable pages and identifies each setting that would change.

### Verification record

The production code through `430d3a9` and the lab script in `1699368` were tested with isolated browser profiles and fictional data. `npm run verify` passed formatting, strict TypeScript, Vite and all 84 browser runs. The starting build at `7a15ebd` had 45 main cases and seven portable workflows per additional engine. The Phase 1 fixtures are unchanged.

| Check | Result |
|---|---|
| Browser coverage | 66 cases in headless Chrome 159.0.8154.110, plus nine portable workflows apiece in Playwright WebKit 27.2 and Firefox 162.0.1. |
| Task A | The keyboard-only and touch-emulated paths produced readable, one-page PDFs. Extracted Sam’s contact, education, event and languages without work history, example data or empty prompts. Independent scripted review inspected rendered Classic and Graduate output. |
| Tasks B and C | Copied a master twice, tailored each, recovered a deletion from Trash, closed the source page and restored all three in another profile. Compared complete data including embedded photo, hidden content, paper and design. The three restored drafts had fresh document IDs. Editing a restored copy survived reload and left the master unchanged. |
| Recovery | Simultaneous writes, stale copies and clears, migration interruption, invalid imports, unavailable storage and aborted transactions exercised. Aborting after a successful IndexedDB put retained the prior revision. The emergency JSON included the latest edit, and retry committed matching content at the next revision. |
| PDF and print | All 30 combinations of five designs, A4 and Letter, and three content lengths matched page by page. Compared selectable text with visible fields, checked order, dimensions, overlaps, isolated headings and portrait placement. Inspected rendered samples, long links and browser print fallback. A Japanese name displayed and extracted correctly with local fonts. A failed font download could be retried, and a failed photo was reported. |
| Layout and accessibility | Checked the header and tools at 70 widths from 320–1440 CSS pixels and four states in Chrome emulation. Reviewed keyboard focus, dialog return, zoom, contrast, accessible names and recovery alerts. Start yours moved from the 29th to fifth desktop Tab stop. One forward-only script covering entry, review, text order, preview, download and return went from 134 Tab presses to 60. These counts apply only to this scripted path. |

The direct PDF path uses bundled Latin fonts. Other scripts depend on local print fonts. Poppler occasionally warned about Type 3 glyph bounds on Chrome print output. No missing text or visible clipping appeared in the corresponding checks. The browser accessibility tree and contrast checks cannot establish screen-reader usability or WCAG conformance.

## Performance

Tested the production build on an Apple M3 Pro Mac (Mac15,6), macOS 26.6.2, Node 22.17.0 and headless Chrome 159.0.8154.110. Phase two initial JavaScript measured **40,360 gzip bytes** against the 50,000-byte budget, up from 28,926. Vite estimated 40.64 KB. The on-demand PDF generator (506.32 KB gzip) still triggers a large-chunk warning. The reader, PDF worker and Word generator also load only when needed.

Run `npm run measure` for the [throttled lab sample](../../scripts/measure.mjs). It uses a fresh browser context for each navigation, a 390 × 844 CSS pixel viewport, fourfold CPU slowdown, 100 ms network latency, 4 Mbps down and 1 Mbps up. Readiness includes the example fields, start button, fonts and next frame. PDF times run from invoking the download to a completed local file. Both exports use the same three-page input in each context.

| Lab check | Samples | Earlier median | Phase two median | Phase two slowest or p95 |
|---|---:|---:|---:|---:|
| Cold editor readiness | 5 | 476 ms | 497 ms | 504 ms maximum |
| First PDF including module and fonts | 5 | 1,804 ms | 1,781 ms | 1,799 ms maximum |
| Repeat PDF | 5 | 337 ms | 320 ms | 326 ms maximum |
| Synthetic insertion to next frame, throttled | 100 | 19.3 ms | 19 ms | 20.7 ms p95 |
| Synthetic insertion to next frame, unthrottled desktop suite | 100 | 18.7 ms | 19 ms | 19.8 ms p95 |

Throttled results fall below the proposed 2.5 s readiness and 50 ms input targets in this setup. The synthetic edits exercise on-page insertion and pagination. Physical phone performance, soft keyboard timing and end-to-end user interaction latency remain unmeasured.

## Recovery and rollback

Before phase two, an isolated Chrome profile ran the earlier editor, the previous alpha at `7a15ebd`, then the earlier editor again. The alpha opened a master and a copy with photos, hidden text and Letter settings intact and saved an edit. The earlier editor reopened that revision and restored the older collection into another profile with distinct IDs and identical document data. The phase two fields and a staged deployment rollback remain outside this check.

1. Keep the original browser origin stable. Preserve a JSON backup before replacing a build or clearing local data. A library backup includes drafts in Trash. Hidden content and photos remain in the file.
2. For Phase 1, import `resumesuper:draft:v1` once. Commit the upgraded draft and a migration marker together. Verify content through a new connection before removing the original key. If the source is unreadable, retain it for recovery.
3. A rollback to Phase 1 cannot open the new IndexedDB collection. Keep a compatible build available on the original origin to export version 2 backups. A valid original Phase 1 JSON can be opened by the current importer. Do not downgrade a collection by writing one draft into the old slot.
4. Before a public release, rehearse rolling back a staged build and restoring into a clean profile. A successful backup import alone does not verify deployment rollback.

## Next development priorities

1. Repeat the automated keyboard path with assistive technology and a human tester. Verify field labels, focus return, contrast and error messages. Prioritize any blocked edits, data loss or example leakage.
2. Run the [applicant protocol](VALIDATION.md) and record unaided completion and the first point of confusion. Use the evidence to refine the starting screen and field guidance.
3. Check desktop Safari and Edge. Test file opening, editing, orientation and PDF sharing on physical iPhone and Android devices. Repeat the timing protocol on an agreed midrange phone. Playwright WebKit is browser-engine evidence only.
4. Rehearse recovery and rollback on an authorized staging deployment before release. Keep public work parked until the product experience has been validated and release is authorized.
