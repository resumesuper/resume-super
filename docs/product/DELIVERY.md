# Development status

[Roadmap](../../ROADMAP.md) · [M2 acceptance criteria](M2.md) · [Test protocol](VALIDATION.md)

**18 December 2026 · Local development build**

The near-term goal is for a new applicant to finish a correct PDF and safely reuse it for a second application. Engineering and UI/UX take priority. The public site, SEO, launch copy, donations and promotion are on hold. No public deployment or outreach has taken place.

## Who owns what

| Responsibility | Current work |
|---|---|
| Product and engineering lead | Prioritize scope, integrate changes, run acceptance checks and record outstanding risks. Keep release decisions separate from local development. |
| UI/UX lead | Review first use, labels, field editing, responsive layouts and keyboard paths. Own interaction fixes and regression tests. |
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

## Verification record

| Check | Result |
|---|---|
| Production build and main suite | 45 tests passed in local Chrome, including a keyboard-only first application from Start yours to the downloaded PDF. The build runs strict TypeScript checks first. |
| Portable workflows | Seven scenarios passed in each of Playwright WebKit 27.2 and Firefox 162.0.1. Covers library operations, migration, cross-profile restore, conflicts, unavailable storage, hidden content, example review and guided start. |
| PDF comparison | Five designs × two paper sizes × three content lengths. The Chrome suite compares 30 downloaded PDFs with native print output page by page, including dimensions, page count, text order and content. |
| Mobile UI | The UI lead checked 29 widths from 320 to 1280 CSS pixels and pinch zoom in Chrome emulation. The regression suite includes short viewports, navigation, cancel, bullet editing, full-size menus and tablet controls. |
| Performance | Initial JS was 26.36 KB gzip, below the 50 KB automated budget. The 505.80 KB gzip PDF module loads on demand and triggers Vite’s large-chunk warning. The local three-page test measured 18.2 ms median and 19.6 ms p95 from 100 synthetic insertions to the next animation frame. |

Measurements are from a local development machine running the production build. The timing sample does not measure real-user responsiveness or phone performance. The engine tests use automated browsers. Safari on an iPhone, Android Chrome, Edge, native screen readers and real applicants have not been verified.

## Recovery and rollback

1. Keep the original browser origin stable. Preserve a JSON backup before replacing a build or clearing local data. A library backup includes drafts in Trash. Hidden content and photos remain in the file.
2. For Phase 1, import `resumesuper:draft:v1` once. Commit the upgraded draft and a migration marker together. Verify content through a new connection before removing the original key. If the source is unreadable, retain it for recovery.
3. A rollback to Phase 1 cannot open the new IndexedDB collection. Keep a compatible build available on the original origin to export version 2 backups. A valid original Phase 1 JSON can be opened by the current importer. Do not downgrade a collection by writing one draft into the old slot.
4. Before a public release, rehearse rolling back a staged build and restoring into a clean profile. A successful backup import alone does not verify deployment rollback.

## Next development priorities

1. Repeat the automated keyboard path with assistive technology and a human tester. Verify field labels, focus return, contrast and error messages. Prioritize any blocked edits, data loss or example leakage.
2. Run the [applicant protocol](VALIDATION.md) and record unaided completion and the first point of confusion. Use the evidence to refine the starting screen and field guidance.
3. Validate editing, file opening and PDF sharing on physical iPhone and Android devices. Measure cold load and export separately on the agreed phone. Add visual checks for clipping, photo placement and long links.
4. Rehearse collection recovery and deployment rollback before release. Keep public work parked until the product experience has been validated and release is authorized.
