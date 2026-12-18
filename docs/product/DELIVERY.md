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

## What is working

- **M2 engineering** covers versioned local drafts, verified migration, optimistic revision checks, automatic save, conflict recovery, explicit backup and restore, independent personal drafts and reversible design changes.
- **M3 and M4 features** include the starting-order choices, five switchable templates, readable phone editing, A4 and US Letter, section and entry controls, text-order review, contact and date checks and a reversible spacing suggestion when it can reduce the page count.
- **M5 features** include a local library, independent copies, Trash, permanent deletion, clear-device confirmation and collection backups. Library thumbnails represent the design and use fictional content. They do not show the applicant’s live resume.
- **M6 work** includes browser-engine tests, responsive layout checks, larger phone controls and a compressed JavaScript budget. Physical devices, screen readers and applicant trials remain open.

The implementation spans several planned milestones. An implemented feature does not establish that an applicant can use it unaided. Usability and release gates remain open.

## Findings and fixes

- **Protecting work.** A stale library could copy old text or clear a more recent edit. Copy and clear now check the source revisions inside the write transaction. A failed clear preserves the original Phase 1 file. An incomplete collection backup warns about unreadable data. Restore rejects section IDs that could redirect edits into another field.
- **Starting safely.** Editing just the example role or bullet could silently export someone else’s credentials. The editor now checks for remaining example details on download and app-initiated print. The applicant can keep the edits, start a clean draft or deliberately continue. This check uses known sample details and cannot catch every paraphrase or intercept the browser’s own print menu.
- **Editing.** Undo selected the whole field and deleting an empty bullet selected the preceding line. Typing could replace that text. History now records the caret and scroll position. Reflow preserves selections across page breaks. Mobile Tools releases the canvas on resize, and full-size menus can remove bullets and recover hidden jobs.
- **Output.** Empty bullets linked unrelated jobs across page breaks. The test resume with 18 additional jobs shrank from six pages to two. Large headers can flow across sheets. Whitespace-only entries, icons and headings stay out of print, review and PDF. The fit preview counts printable pages and identifies each setting that would change.

## Verification record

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

Tested the production build on an Apple M3 Pro Mac (Mac15,6), macOS 26.6.2, Node 22.17.0 and headless Chrome 159.0.8154.110. The initial JavaScript measured **28,926 gzip bytes** with Node’s gzip check against the 50,000-byte budget. Vite estimated 29.13 KB, up from 26.36 KB at handoff. Its 505.80 KB gzip PDF chunk still triggers the large-chunk warning. The editor requested it only on export.

Run `npm run measure` for the [throttled lab sample](../../scripts/measure.mjs). It uses a fresh browser context for each navigation, a 390 × 844 CSS pixel viewport, fourfold CPU slowdown, 100 ms network latency, 4 Mbps down and 1 Mbps up. Readiness includes the example fields, start button, fonts and next frame. PDF times run from invoking the download to a completed local file. Both exports use the same three-page input in each context.

| Lab check | Samples | Median | Slowest or p95 |
|---|---:|---:|---:|
| Cold editor readiness | 5 | 476 ms | 522 ms maximum |
| First PDF including module and fonts | 5 | 1,804 ms | 1,817 ms maximum |
| Repeat PDF | 5 | 337 ms | 370 ms maximum |
| Synthetic insertion to next frame, throttled | 100 | 19.3 ms | 21.1 ms p95 |
| Synthetic insertion to next frame, unthrottled desktop suite | 100 | 18.7 ms | 20.1 ms p95 |

Throttled results fall below the proposed 2.5 s readiness and 50 ms input targets in this setup. The synthetic edits exercise on-page insertion and pagination. Physical phone performance, soft keyboard timing and end-to-end user interaction latency remain unmeasured.

## Recovery and rollback

An isolated Chrome profile on the local test origin ran the current build, then the previous alpha at `7a15ebd`, then the current build again. The older build opened a master and a copy with their photos, hidden text and Letter settings intact and saved an edit. The current build reopened that revision and restored the older build’s collection into another profile with distinct IDs and identical document data. This checks local version 2 compatibility. A staged deployment rollback remains open.

1. Keep the original browser origin stable. Preserve a JSON backup before replacing a build or clearing local data. A library backup includes drafts in Trash. Hidden content and photos remain in the file.
2. For Phase 1, import `resumesuper:draft:v1` once. Commit the upgraded draft and a migration marker together. Verify content through a new connection before removing the original key. If the source is unreadable, retain it for recovery.
3. A rollback to Phase 1 cannot open the new IndexedDB collection. Keep a compatible build available on the original origin to export version 2 backups. A valid original Phase 1 JSON can be opened by the current importer. Do not downgrade a collection by writing one draft into the old slot.
4. Before a public release, rehearse rolling back a staged build and restoring into a clean profile. A successful backup import alone does not verify deployment rollback.

## Next development priorities

1. Repeat the automated keyboard path with assistive technology and a human tester. Verify field labels, focus return, contrast and error messages. Prioritize any blocked edits, data loss or example leakage.
2. Run the [applicant protocol](VALIDATION.md) and record unaided completion and the first point of confusion. Use the evidence to refine the starting screen and field guidance.
3. Check desktop Safari and Edge. Test file opening, editing, orientation and PDF sharing on physical iPhone and Android devices. Repeat the timing protocol on an agreed midrange phone. Playwright WebKit is browser-engine evidence only.
4. Rehearse recovery and rollback on an authorized staging deployment before release. Keep public work parked until the product experience has been validated and release is authorized.
