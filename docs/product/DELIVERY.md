# Development status

[Roadmap](../../ROADMAP.md) · [M2 acceptance criteria](M2.md) · [Test protocol](VALIDATION.md)

**25 December 2026 · Local release candidate**

The near-term goal is for a new applicant to finish a correct PDF and safely reuse it for a second application. Engineering and UI/UX take priority. Public hosting, SEO, launch copy, donations and promotion are on hold. No public deployment or outreach has taken place.

## Open-source preparation

**Local only.** The owner chose [MIT](../../LICENSE), keeping the existing Git history and GitHub private vulnerability reporting. The [release procedure](../RELEASE.md) covers repository setup and approval still needed before publication. No remote, tag, hosted service or public release was created. The contributor copyright line uses “ResumeSuper contributors”.

**What ships.** The [standalone app](../../README.md) needs no credentials. The pilot has a separate development command and the simulated AI build lives under `tmp/`. The source ZIP includes the optional Worker. The static ZIP and read-only [Compose service](../SELF-HOSTING.md) serve the editor and its assets, including the project license and [updated notices](../../ASSETS.md#distribution).

| Local check | Result |
| --- | --- |
| `npm run verify` | Formatting, strict TypeScript and production builds passed. All 545 Chrome, 349 WebKit and 349 Firefox checks passed, including PDF and print comparisons in Chrome for 103 designs at three lengths on A4 and US Letter. |
| Final standalone build | After packaging and notice changes, repeated format, notice and build checks plus all nine standalone browser cases. Sign-in stayed disabled even on pilot and test origins. Desktop English and emulated Indonesian phone journeys covered exports, independent edits and backup transfer. |
| Clean source and static ZIPs at `f442074` | Two local builds gave identical SHA-256 checksums for both archives. An install and rebuild from extracted source matched the unpacked static site byte for byte. Checked default and pilot startup separately. The static site exported selectable text for the original and edited fictional example. |
| Optional Worker | Extracted source on Node 22.24.0 passed format and type checks, 95 offline tests and three browser integration checks with local SQLite and simulated providers. No live inference. |
| Container and workflow | Docker Compose passed the loopback checks for three entry pages, script MIME types, notice files and missing routes. Removed the test service. Actionlint passed locally. The hosted workflow and GitHub reporting controls remain untested. |
| Privacy review | Gitleaks 8.30.1 found no matches in the scanned history including merges or the extracted candidate archives. This scan does not cover every possible private detail. The owner elected to retain author metadata. |

**Performance.** The packaged home, dashboard and example editor loaded 38,315, 45,372 and 48,333 gzip bytes of initial JavaScript respectively. All stayed below 50,000. Vite warned about large on-demand chunks. On this Mac, `npm run measure` used Chrome 159 with a 390 × 844 viewport, 4× CPU slowdown, 100 ms latency and 500,000 bytes/s download. Across five runs, median home, dashboard and editor times were 888, 1,070 and 772 ms. The first field took 327 ms. Three-page PDF export took 1,789 ms cold and 361 ms on repeat. Across 100 insertions the 95th percentile was 23.7 ms.

These checks used fictional applications and browser emulation. Physical phones, assistive technology, real applicant sessions and a deployed rollback remain unverified.

## Engineering, community and craft

**Catalog.** The [gallery](../GUIDE.md#choose-a-format-for-your-work) has 103 free layouts, with 61 single-column and 42 two-column options. The first 82 retained their IDs, names, order in the editor, accent colors, fields and column settings. New drafts can start with relevant headings. Applying a layout to a saved resume keeps its existing sections and text.

| Collection | Seven layouts | Example of how the page changes |
|---|---|---|
| Engineering | Lattice, Terminal, Relay, Datum, Gantry, Trace, Vector | Gantry aligns role, date and contractor across the page. Vector places the role and dates beside the results. |
| Community | Commons, Beacon, Canopy, Bridge, Haven, Tide, Mosaic | Bridge puts dates on the left and skills in a separate column. Canopy centers section labels below a landscape. |
| Craft & trades | Atelier, Kiln, Dovetail, Bistro, Spade, Spindle, Yard | Atelier pairs each commission with a client and notes. Bistro centers entries in a menu layout. |

**Comparison.** Each addition has a fictional career example, a preview of the same applicant used in the original 82, and blank resume and letter guides in English and Indonesian. We reviewed the rendered pages and measured section labels, rules, role titles, dates, subtitles and bullet positions relative to the first section. No new layout duplicated another set of measurements, even with the header artwork and accent excluded. The [research notes](RESEARCH.md#comparing-layouts-for-the-same-applicant) explain the choices. Personal preferences still need observation.

**Checks during development.** The [localized starter checks](../../tests/specialties.spec.ts) cover blank starts, labels, prompts, saving and reopening. Field filters fit at eight widths from 320 to 1280 CSS pixels in both languages. The first PDF check caught Datum spilling a short resume onto a second page. Adjusted spacing brought it back to one. In Datum, Dovetail and Bistro, inset text also pulled editing buttons into the text area. Keeping the text inset inside full-width rows restored the outer margin for actions. The [control checks](../../tests/page-controls.spec.ts) passed for all 103 designs in Chrome, WebKit and Firefox. Regenerated guides and examples were byte-identical after that fix.

**Verification at handoff.** On `ac96a5b`, formatting, TypeScript, the production build and 544 Chrome tests passed. These included [PDF and print comparisons](../../tests/templates.spec.ts) for all 103 designs at three lengths on A4 and US Letter. A separate Standard PDF check preserved the same text and order for all 21 additions on US Letter. The owner requested a wrap-up before the full WebKit and Firefox runs and final performance measurements completed. Testing used fictional content and browser emulation. Physical phones and real applicants remain untested.

## Application walkthrough

The [walkthrough checklist](VALIDATION.md#recheck-the-application-walkthrough) covers the issues found on local build `6ff77cf`. We replayed nine scripted journeys on the revised production build. The three main findings and their outcomes are below.

| Finding | Change and recheck |
| --- | --- |
| A draft looked complete with no way to contact the applicant. | Guided review distinguishes skipped steps and puts the missing contact first. The editor keeps a shortcut above the page while scrolling. An email or a phone number clears it. Download still works with both blank. A student PDF contained the entered email and school, with no editor hints. |
| Importing a two-job Rail PDF split five achievements into seven. | New PDFs mark list items and single paragraphs without adding visible text. Older files use conservative alignment and wording checks. The writer can join or separate suggested bullet fragments before saving. The original audit PDF, a fresh PDF and Word each restored all five achievements in order. Other files can still need manual corrections. See the [import checks](../../tests/import.spec.ts). |
| On a phone, Review could take the writer past an unseen AI suggestion. | At 375 × 667 the first example, confirmation and Skip were visible together. An unchanged copy is labeled explicitly. After one edit, Review showed one change. The separate rewrite required its own consent and one credit. The new copy downloaded and the original reopened with its initial wording. See the [matching checks](../../tests/ai-context.spec.ts). |

**Editor.** Education appears with the other starting paths. Follow-up suggestions preserve qualifications and use a consistent voice. The editor separates the target job title from a position held. An empty side column offers a reversible Classic preview. Phone actions distinguish saving and advancing from saving and closing. Indonesian controls fit at 320 pixels wide, including a 240-pixel-high editing viewport. [Keyboard and draft checks](../../tests/refine-walkthrough.spec.ts) include a delayed toolbar download, rapid Alt + F10, End and Enter, leaving the field during loading, guided contact focus, scrolling, Fit page and undo.

**AI tools.** Unavailable sign-in leads back to private editing with retry still available. The private draft survived the failure. Job analysis asks about the evidence before offering more tools and labels the separate keyword count. The profession action states that it suggests section order. Coaching and rewriting explain the phone save step. The walkthrough covered all six actions with simulated sign-in, allowance and model responses.

**Rechecks.** The first cross-browser pass caught a Firefox test taking its snapshot before a bullet appeared. It now waits for the field. The full run also exposed two ambiguous controls in the test journeys. The one-column shortcut and the contact reminder had reused attributes of the Classic picker card and the email issue in Review. Both shortcuts now have separate actions. The existing portfolio and review tests passed unchanged. The browser-to-Worker integration checks use temporary SQLite and simulated services.

**Verification.** On `5760e00`, a fresh `npm run verify` passed formatting, TypeScript, the production build and 1,198 browser tests. Chrome passed 516, WebKit 341 and Firefox 341. Chrome compared downloaded and printed text across all 82 designs, A4 and Letter, and three document lengths. All three browser-to-Worker checks passed on this build.

**Performance.** `npm run measure` used a 390 × 844 Chrome viewport, 4× CPU slowdown and 100 ms network latency. Across five samples the median time was 748 ms for the example editor, 337 ms for the first field, 1,818 ms for the first PDF and 366 ms for a repeat PDF. The 95th percentile across 100 simulated edits was 21.8 ms.

**Startup.** In isolated English and Indonesian sessions, initial JavaScript transfers were 35,661 gzip bytes on the homepage, 45,339 and 46,673 on the empty dashboard, 48,126 and 49,460 on the returning dashboard, and 48,357 and 49,691 for both the example and the reopened editor. All stayed below 50,000 bytes.

**Scope.** These checks used fictional resumes, isolated profiles and emulated phone views. We did not observe applicants, use live AI or test physical phones, native keyboards or screen readers. The results cover the exercised paths. They do not measure first-time discoverability or model quality.

## AI writing and review

**Writing on the page.** Improve this bullet opens one editable field. Short entries get a prompt to describe the work. View original appears after a change. Role and job title fields continue to exclude the bullet command. In Tailor my resume, skills and language lists remain available for matching and private list edits. AI rewriting applies to individual bullets.

**Private and shared text.** Edit myself and Rewrite with AI use one dialog. Switching back keeps the private draft separate from the text to share. A job requirement from matching is visible immediately. Add job requirement reveals an empty optional field on demand. Returning to AI keeps the selected language and any redactions, with fresh consent required. Only an actual suggestion opens the side-by-side comparison. Phone edits stay pending until the field is saved.

**All six tools.** Loading and checking the account share the sign-in button's space. The action shows its purpose and the one-credit cost. Sign out sits beside the allowance. Coaching, profession suggestions, letter planning and job analysis put the result first, with a control to review settings or the excerpt. Canceling an in-flight request keeps the reviewed inputs, ignores late results and offers a balance check. A completed result can still cost a credit. Matching and rewriting keep their separate consent steps.

**Interaction checks.** The [rewrite checks](../../tests/ai-rewrite.spec.ts) cover one-field editing, redactions after a private change, a delayed or unavailable login, cancellation and closing a completed rewrite with unsaved input. The [Writing help checks](../../tests/ai-writing-detail.spec.ts) protect an unsaved detail when switching examples, closing or opening a separate rewrite. In a local Chrome walkthrough, the Guide me footer initially obscured the request button. Opening the panel now brings its start into view. The [coaching test](../../tests/ai-coach.spec.ts) checks that the action is visible.

**Verification.** After a review identified a missing dismissal guard for completed suggestions, the first run was stopped. The fresh `npm run verify` on `0b5d616` passed formatting, strict TypeScript, the production build and 1,165 browser tests. Chrome passed 505, WebKit 330 and Firefox 330. Nine new tests ran in each engine. The largest initial JavaScript transfer in the English and Indonesian startup checks was the Indonesian example editor at 49,826 gzip bytes against a 50,000-byte limit.

All three backend `npm run test:browser` integrations passed with Node 24.24.0, a local Worker, temporary SQLite and simulated sign-in and AI responses. They cover credit and retry handling, import through rewrite to a new PDF, and selected evidence through a separate PDF. Checks used isolated browser profiles and fictional resumes. The live AI service was offline during inspection. Live Google sign-in, model quality, physical phones and real applicant sessions remain unverified.

## Editor 2.1

**Verification.** The code at `cbb3ec5` passed `npm run verify` in one run. Formatting, strict TypeScript and the production build passed, along with 1,138 browser tests. Chrome ran 496, WebKit 321 and Firefox 321. Each engine passed all six new layout tests and both [standalone application journeys](../../tests/home-download.spec.ts). Chrome also passed the [download and print comparisons](../../tests/templates.spec.ts) across the existing 82 templates, two paper sizes and three document lengths.

**Document controls.** Desktop editing uses one row, reclaiming 48 CSS pixels above the paper. At rest, Design opens Templates, Fonts and Layout. While a field is active, text formatting takes that space. Writing help and Review stay available as icons. More tools (⋯) holds zoom, design shortcuts on wide screens and relevant entry commands. Alt + F10 reaches the toolbar and Escape returns to the field. The page count sits below the document and stays out of print. Fit page reserves space for the counter.

**Sidebar.** The section list comes first. Tips sit below the controls, followed by Help, language and document options. Repeated headings get numbers in the sidebar and their accessible controls. Document text and exports retain the original headings. Desktop users can hover over a row or focus it to reveal its handle. Touch users see the handles directly.

**Interaction checks.** New [toolbar](../../tests/editor-toolbar.spec.ts) and [sidebar](../../tests/editor-sidebar.spec.ts) checks cover the stationary paper, keyboard navigation, duplicate headings, print, tips, touch and Indonesian labels. A WebKit click initially dismissed the toolbar before More tools opened. Explicit focus during pointer activation fixed the issue. All 18 targeted WebKit checks then passed. The focused Chrome run passed 66 cases. A separate local inspection showed no horizontal toolbar overflow at 780, 980, 1,070, 1,200 and 1,440 pixels. These checks used isolated browser profiles and fictional documents. Physical phones and applicant sessions remain untested.

**Startup and performance.** The production preview stayed within the initial JavaScript budget. The largest result leaves 190 gzip bytes. The totals exclude fonts, images and translation data.

| Entry | English | Indonesian |
|---|---:|---:|
| Home | 35,661 | 35,661 |
| Empty dashboard | 45,287 | 46,622 |
| Returning dashboard | 48,073 | 49,408 |
| Example or reopened editor | 48,475 | 49,810 |

Five runs under the [same throttled Chrome profile](../../scripts/measure.mjs) gave medians of 887 ms for home, 1,054 ms for My documents, 748 ms for the example editor and 355 ms to the first field. Three-page downloads took 2,022 ms on first use and 574 ms on repeat. The 95th percentile across 100 edits was 40.6 ms. This was slower than the previous 24.8 ms result and below the 50 ms target. These local measurements do not isolate the cause of the difference.

## Editor 2.0

The owner reopened editing and template selection after the December freeze. All 82 existing designs are available. Adding more designs, hosting and publishing the source are separate decisions.

**Verification.** The code at `b660fe8` passed `npm run verify` in a single run, including formatting, strict TypeScript, the production build and 1,120 browser tests. Chrome passed 490, WebKit 315 and Firefox 315. Each engine ran all 17 new scenarios and both [standalone journeys](../../tests/home-download.spec.ts) on English desktop and Indonesian touch emulation. Chrome compared PDF downloads with browser print across [492 combinations](../../tests/templates.spec.ts) of 82 designs, A4 and US Letter, and three document lengths. The long formatted paragraph has a separate multi-page test.

**Editing.** Clicking a field underlines it and reveals formatting above the page. Keyboard users retain a visible focus outline. Alt + F10, the arrow keys and Escape move between text and controls. Users can format the next words or a selection, link a field, add a bullet or entry and duplicate or move the active entry. Short menus sit beside their buttons. Dates, skills and language levels have optional controls alongside free text. On a phone the field remains provisional until confirmed.

**Templates.** The picker can combine purpose, column count and photo filters. A large desktop sample uses the current document. The sample approximates the layout. Open the full preview to judge page breaks. Favorites and the last 12 designs opened in the picker use local template IDs. Clear device removes both lists. They stay out of backups and undo history.

**Compatibility.** The new [formatting](../../src/marks.ts) supports underline, subscript, superscript and whole-field justification in addition to bold, italics and links. IndexedDB v2 and the JSON envelope are unchanged. Older builds can reject drafts and backups that contain the added formatting flags. Keep a backup before switching builds and restore with a compatible build. A rollback to the earlier freeze has not been verified.

**Checks.** The new [editing](../../tests/editor-typing-v2.spec.ts), [field](../../tests/editor-fields-v2.spec.ts), [format and export](../../tests/editor-marks-v2.spec.ts) and [picker](../../tests/editor-picker-v2.spec.ts) scenarios cover desktop shortcuts, delayed toolbar loading, movement and undo, phone confirmation, local preferences, page order and hidden text. The formatted export check reads downloaded PDF text and Word XML across engines and also checks Chrome print. In an early 320 px test the selected date hid the date control. The picker now stays reachable with all the text selected, and the expanded tools include Saved content. The phone tests use browser emulation. No physical phone or applicant session ran.

**Initial JavaScript.** A local production preview at 1440 × 980 stayed below 50,000 gzip bytes on each measured entry. The largest total leaves 341 bytes. These figures count the requested script files through network idle, excluding fonts, images and translation data. The formatting controls load on first edit. The date and list controls, picker and PDF generator load on demand.

| Entry | English | Indonesian |
|---|---:|---:|
| Home | 35,661 | 35,661 |
| Empty dashboard | 45,158 | 46,494 |
| Returning dashboard | 47,942 | 49,278 |
| Example or reopened editor | 48,323 | 49,659 |

**Performance.** Under the [throttled Chrome profile](../../scripts/measure.mjs) in Chrome 159.0.8154.113, five-run medians were 856 ms for home, 1,058 ms for My documents, 771 ms for the example editor and 344 ms to the first field. The three-page PDF took 1,847 ms on first download and 371 ms on repeat. Input to the next frame was 24.8 ms at the 95th percentile over 100 edits. The previous build measured 759 ms for editor readiness and 23.8 ms for edits under the same profile. Vite still warns about the large on-demand PDF bundle.

## Approved feature freeze

**22 December 2026.** The owner approved a feature freeze at `9af8c37` and opted to skip a formal beta for this personal project. The [16 application journeys](UX-AUDIT.md#journey-coverage) have automated coverage.

**Final verification.** The code at `e438aff` passed `npm run verify` in an isolated source copy with locked dependencies installed using `npm ci --offline` on Node 22.17.0. Formatting, TypeScript and the production build passed. All 1,069 browser tests passed in one run, with 473 in Chrome, 298 in WebKit and 298 in Firefox. The production files matched the workspace build. All 16 journeys have automated coverage. Chrome ran the full suite, including [download and print comparisons](../../tests/templates.spec.ts) for 82 designs on A4 and US Letter at three lengths each, covering 492 combinations. WebKit and Firefox ran a subset.

**At the freeze.** The planned next step was to review hosting and the open-source license using the [short release checklist](VALIDATION.md#go-or-hold). The six standalone checks passed again on the same production files. Applicant sessions, physical device checks and screen reader tests remain unverified.

**Standalone application.** Both local preview addresses enable the AI pilot. The new [end-to-end test](../../tests/home-download.spec.ts) uses an intercepted HTTPS origin and serves files directly from `dist/`. It allows only same-origin GET requests. The test enters fictional first-job details from home, opens the designed PDF, compares a pasted job privately, confirms a possible match and edits one bullet. It opens the standard PDF from the named copy, checks both files for the expected facts and unwanted text, and reopens the unchanged original. A fresh desktop browser profile restores the copy from the homepage and verifies a new edit after reload.

The focused checks passed in Chrome, WebKit and Firefox with English desktop and Indonesian touch emulation at 390 × 844. Standalone sign-in, job analysis and AI rewriting were unavailable as intended. The browser served local files for this test. No site was deployed.

**Two defects surfaced during verification.**

- In the first Chrome run, 472 tests passed and the [walkthrough](../../tests/home-preview.spec.ts) failed to pause when a visitor switched reduced motion back on. In two of 45 instrumented runs, the page received both preference changes but the player missed the second one. The [player](../../src/home/demo.ts) now updates playback and drawing from the same preference event. All 50 repetitions passed. The regression checks that 18 more seconds leave the paused scene unchanged.
- Running the import, storage and version suites in WebKit and Firefox exposed one failure in 58 checks. WebKit cleared a selected bullet before the editor received the focus change. In eight isolated reproductions, inserting saved wording from Document options appended it instead of replacing the selection. The [formatting controls](../../src/format.ts) now pass the current selection to the [editor](../../src/app.ts) before focus moves. The editor discards obsolete offsets on input. Five WebKit repetitions passed, including the replacement prompt, inserted text, undo, redo and reload. The [portable suite](../../playwright.engines.config.ts) now includes those four test files.

**Intermittent sign-in check.** After the fixes, one WebKit run timed out waiting for the [simulated sign-in frame](../../tests/ai-mock.ts) to close in the [job analysis and Back scenario](../../tests/ai-tailor-copy.spec.ts). The other 1,068 checks passed. Thirty instrumented attempts all recorded the click, sign-in message and simulated quota check. The complete scenario passed 15 consecutive WebKit repetitions and the full rerun without a code change. The cause of the single timeout remains unknown.

**Local recovery.** In an isolated Chrome profile, a fictional Rail resume on US Letter included a photo, a hidden section and a matching letter. Switching the local files to the previous review build (`07185aa`) at the same simulated origin preserved the complete draft. The earlier build saved a role change and exported the resume. Switching forward retained the same ID and changed role, including in the letter header. Extracted resume PDF text agreed across builds. The hidden note and letter body stayed out of the resume PDF and Word file. Restoring the older build’s backup into a fresh profile preserved the data with a new ID. This checks these two builds locally. Staging, cache behavior and rollback at a hosting provider remain untested.

**Separate AI pilot.** Backend verification passed 95 checks and the [browser integration](../../backend/tests/budget.browser.mjs) passed three cases using Node 24.24.0, local Worker logic, SQLite, test identities and simulated model responses. Offline replay reproduced [46 of 48 matches per language](AI-RESEARCH.md#contextual-matching-on-unseen-jobs) with preselected tasks. The stricter test including extraction and priority scored 92/105 English and 86/105 Indonesian, both below the 90% goal. No live sign-in, inference or billing was involved.

**Startup.** On the standalone build at 1440 × 980, all eight measured entries stayed inside the 50,000 gzip byte initial JavaScript budget. The returning dashboard held a saved fictional resume. The script totals exclude translated JSON, fonts and images.

| Entry | English | Indonesian |
|---|---:|---:|
| Home | 35,654 | 35,654 |
| Empty dashboard | 44,934 | 46,268 |
| Returning dashboard | 47,608 | 48,942 |
| Example editor | 48,275 | 49,609 |

**Performance.** After both fixes, `npm run measure` used [throttled desktop Chrome](../../scripts/measure.mjs) 159.0.8154.113 at 390 × 844 with fourfold CPU slowdown, 100 ms latency and 500 kB/s download. Five-run medians were 880 ms for home, 1,031 ms for My documents, 759 ms for the example editor, 353 ms to the first editable field, 1,783 ms for the first three-page PDF and 357 ms for a repeat. Input to next frame was 23.8 ms at the 95th percentile over 100 edits. Vite still warns about the large on-demand PDF bundle.

**Open decisions.** Review the [asset record](../../ASSETS.md) and [third-party notices](../../public/third-party-notices.txt), including the missing explicit entry for `@pdf-lib/fontkit`. Hosting, costs, licensing and publication need separate owner decisions.

## Homepage question indicators

Hovering over [PDF or Word](http://127.0.0.1:5173/#free) or [moving a draft](http://127.0.0.1:5173/#privacy) underlined the plus or minus separately from the label. The same minus appeared across the FAQ arrow when a question opened. All 12 questions now use one [centered CSS chevron](../../src/home/home.css) that turns upward when expanded. The two shorter questions darken on hover.

The [regression check](../../tests/home-features.spec.ts) opens each question and checks the icon, hover style and row height. Isolated Chrome, Firefox and WebKit sessions also checked English and Indonesian at widths of 1440, 875, 390 and 320 pixels. All 36 sampled rows kept their height and fit horizontally. Phone widths used touch emulation. Local screenshots and measurements are in `tmp/home-disclosures/`.

### Keyboard focus on page load

The first verification run exposed an intermittent Firefox failure on [Page fit](http://127.0.0.1:5173/#fit). In two of 25 isolated sessions, the heading took focus from the button just before Enter. The [bookmark handler](../../src/home/tools.ts) now waits for the first frame and checks that the destination is unchanged and no control has focus. All 25 repeat sessions kept the one-page choice through Back. A [regression test](../../tests/home-features.spec.ts) focuses the button during load and checks the first keypress.

With both fixes in place, `npm run verify` passed formatting, the build, 471 Chrome tests and 534 WebKit and Firefox tests. Before the keyboard change, `npm run measure` recorded a median homepage time of 871 ms over five runs under the [throttled phone profile](../../scripts/measure.mjs).

## Explore the editor

The [topic links](../../src/home/tools.ts) used to scroll straight past the selector. In Chrome, clicking **Page fit** put its top edge 40px above the desktop viewport and 114px above the emulated phone viewport. A click or tap now shows the example below the controls and updates the bookmark without moving the page. Selecting the same topic again adds no history entry. Back and Forward restore the position of the selected control. Enter focuses the example heading and reveals it if needed. Opening a shared link still goes directly to its example.

The [navigation checks](../../tests/home-features.spec.ts) compare the positions of all eight controls on an English desktop and a narrow Indonesian touch screen. Local measurements in `tmp/topic-switch/` cover Chrome, WebKit and Firefox at 1440 × 900, 390 × 844 and 320 × 590. The selector stayed in place through Page fit, Review, a repeat selection, Back, Forward and Job match. Mobile testing used browser emulation.

`npm run verify` passed formatting, the build, 469 Chrome tests and 530 WebKit and Firefox tests. The homepage loaded 35,908 gzip bytes of initial JavaScript in both languages. In five runs under the [throttled phone profile](../../scripts/measure.mjs), `npm run measure` recorded a median homepage time of 879 ms, compared with 883 ms in the preceding run. The editor’s first and repeat PDF medians were 2,017 ms and 564 ms. The p95 for 100 edits was 42.1 ms. These were slower than in the previous run. This change touched only the homepage, its tests and documentation.

## Homepage walkthrough

[How it works](http://127.0.0.1:5173/#how-it-works) replaces the editable sample described below. Its [16-second illustration](../../src/home/demo-scene.ts) follows Jamie Lee from template selection through writing, preview and a simulated PDF download. It plays once in view and pauses offscreen or in a hidden tab. Visitors can pause, resume or replay it. Reduced motion starts with a still frame and offers four still scenes on request. **Create my resume** opens blank setup with the featured design at any time. The adjacent [ResumeSuper AI comparison](../../src/home/ai.ts) keeps the two roles and highlighted rewrites without asking visitors to type.

The [playback tests](../../tests/home-preview.spec.ts) check keyboard and touch controls, language changes, motion preferences, layout stability and the absence of downloads or saved edits. The [layout tests](../../tests/home-demo.spec.ts) cover eight widths from 320px to 1440px in English and Indonesian. Firefox tracked a moving gallery card while entering this section. Excluding animated cards from scroll anchoring kept the page steady through two successive runs in Firefox and WebKit. The [download journeys](../../tests/home-download.spec.ts) check the contents of real desktop and emulated phone PDFs in both languages. Local captures and measurements live in `tmp/home-walkthrough/`. Physical phones and applicant sessions remain untested.

`npm run verify` passed formatting, the build, 467 Chrome tests and 526 WebKit and Firefox tests. Both homepage languages loaded 35,652 gzip bytes of initial JavaScript. The largest measured startup was 49,572 bytes for the Indonesian example editor. In five runs under the [throttled phone profile](../../scripts/measure.mjs), `npm run measure` recorded medians of 883 ms for home, 1,037 ms for the dashboard, 769 ms for the example editor, 344 ms to the first field and 1,800 ms and 353 ms for first and repeat PDF downloads. The p95 for 100 edits was 24.6 ms.

## Stable homepage example

At 1440px, switching from Classic to Graduate in [Try editing a resume](http://127.0.0.1:5173/#how-it-works) moved the design controls by 14px and the editable line by 29px. The [sample](../../src/home/demo.css) now reserves the two-line header and uses the same space for each heading, edit and preview. Long text scrolls inside the field or preview. The field still resizes manually. Tapping the sample controls no longer focuses the text field. Keyboard activation keeps the shortcut back to the field.

In isolated Chrome sessions, clicks and emulated taps across 12 widths from 320px to 1440px in both languages produced no measurable movement in 13 tracked boxes, including the start link and the next section. The [layout checks](../../tests/home-demo.spec.ts) include switching designs after resizing, trying and undoing an example and returning from preview. The [preview checks](../../tests/home-preview.spec.ts) include keyboard scrolling through a 160-character line. The [download tests](../../tests/home-download.spec.ts) cover both languages on desktop and emulated phones. Local measurements and screenshots live in `tmp/stable-demo/`. Physical phone keyboards remain untested.

`npm run verify` passed formatting, the build, 468 Chrome tests and 528 WebKit and Firefox tests. The homepage loaded 34,045 gzip bytes of initial JavaScript in both languages.

## Template scale and comparison

The first 40 designs used enlarged writing prompts in the picker and full preview of an empty draft. At full A4 width, Compact's body prompts appeared at about 33px. The [guide generator](../../scripts/layout-guides.mjs) now measures them at the editor's 15px body size and 32.85px name size. It rebuilt 160 English and Indonesian resume and letter illustrations. The 42 specialist designs already used measured pages. All 328 guides share the default 794 × 1123 A4 coordinate system. Fallback fonts and default settings make these illustrations approximate. Open a design with your own text to check custom fonts, US Letter and page breaks.

The [picker](../../src/template-picker.ts) groups search, filters and Template studio above the results. The [preview](../../src/layout.ts) fits the first page below the controls. **Actual size** and **Fit page** preserve the editing zoom. On short landscape screens the inactive editor header gives its space to the page. At 1440 × 900 the Compact sheet went from 794 × 1123 with its bottom offscreen to 518 × 732 in full view. At 320 × 590 it fits at 277 × 392 beneath five controls.

The [regression checks](../../tests/phase4-design.spec.ts) cover page units, the Compact type scale, resizing, A4, US Letter, touch panning, keyboard use, cancellation and applying a design. Isolated Chrome sessions used fictional details on 1440 × 900 and 1024 × 740 desktops and emulated phones at 390 × 844 and 320 × 590 in both orientations. Both desktop PDF comparisons retained every text item, position and dimension. Both phone sessions produced a one-page Compact PDF with the entered details. Local evidence lives in `tmp/template-fit/`. Physical devices and applicant sessions remain untested.

`npm run verify` passed formatting, the build, 466 Chrome tests and 524 WebKit and Firefox tests. The [print and download checks](../../tests/templates.spec.ts) covered all 82 designs on A4 and US Letter. The largest startup script total across the measured English and Indonesian routes was 49,572 gzip bytes for the Indonesian example editor. Under the [throttled profile](../../scripts/measure.mjs), `npm run measure` recorded medians of 858 ms for home, 1,043 ms for the dashboard, 763 ms for the example editor, 345 ms to the first field and 1,798 ms and 346 ms for first and repeat PDF downloads. The p95 for 100 edits was 24.8 ms.

## Initial dialog focus

Opening a new resume from home gave the Close button a blue keyboard outline on a fresh page in Chrome, WebKit and Firefox. WebKit also displayed that outline when opening template previews by pointer. Setup, shared editor and dashboard dialogs, template previews and comparisons, writing help, Smart Fit and the AI account and rewrite dialogs now use the title as the default focus target. Editors and tools that explicitly focus a field or choice retain that behavior.

The [preview checks](../../tests/home-access.spec.ts) follow the controls in visual order and verify visible keyboard outlines. The [setup check](../../tests/refine-editor.spec.ts) verifies that the outline appears on Close when reached by Tab. [Writing help](../../tests/examples.spec.ts) and [PDF text order](../../tests/phase3-qa.spec.ts) cover a nested dialog and a change of content in an open dialog. Before and after captures in `tmp/dialog-focus/` use an English desktop and an Indonesian emulated phone with isolated browser profiles.

All 73 focused checks passed. `npm run verify` passed formatting, TypeScript, the production build and 984 tests in Chrome (464), WebKit (260) and Firefox (260). The largest measured startup script total was 49,424 gzip bytes for the Indonesian example editor. Physical devices and screen reader announcements still need direct observation.

## Shorter bilingual homepage

The [local homepage](http://127.0.0.1:5173/) puts Templates, ResumeSuper AI and Resources in the header. Resources groups examples, tools, free features and help. The compact menu applies through 985px. The featured design stays in sync with the quick start, guide and closing action. The letter preview leads to the letter collection. Specialty filters, full editor examples and extra FAQ content open on request.

[How it works](http://127.0.0.1:5173/#how-it-works) now has one editable line and a single hint. [ResumeSuper AI](http://127.0.0.1:5173/#ai) shows the change immediately for two different jobs. Practice and the account details open independently. The personal workflow still supports a separate copy without signing in.

The following heights are in CSS pixels from isolated Chrome sessions at the default first visit. The comparison starts at `87dbfe3`. These measurements describe the layout. Applicant sessions are still needed to assess completion time.

| Viewport and language | Full page before | Full page now | How it works before | How it works now |
|---|---:|---:|---:|---:|
| 1440 × 900 English | 7,569 | 4,433 | 847 | 417 |
| 1440 × 900 Indonesian | 7,599 | 4,433 | 847 | 417 |
| 390 × 844 English | 8,990 | 6,083 | 1,162 | 570 |
| 390 × 844 Indonesian | 9,238 | 6,137 | 1,187 | 570 |
| 320 × 640 English | 9,114 | 6,186 | 1,231 | 567 |
| 320 × 640 Indonesian | 9,334 | 6,172 | 1,276 | 567 |

The Chrome layout check covered 42 widths per language between 320 and 1920px. The final check found no horizontal page overflow or clipped header actions. The [local screenshot viewer](http://127.0.0.1:5173/tmp/home-refine/review.html) uses captures in the ignored `tmp/home-refine/` directory. The interface and interactive practice examples switch languages. Existing sample document artwork in the gallery remains in English.

The [guest download checks](../../tests/home-download.spec.ts) read the exported PDFs. The English route starts from the hero and the Indonesian route uses Resources, a practice edit and the Graduate design. Both verify the applicant’s details and exclude sample wording. The [AI example checks](../../tests/home-ai.spec.ts) cover keyboard focus, role changes, credit explanations and private practice. The [navigation checks](../../tests/home-discovery.spec.ts) cover keyboard and touch.

Initial JavaScript at 1440px in gzip bytes was 34,002 for home in each language. English and Indonesian totals were 44,733 and 46,070 for an empty dashboard, 47,410 and 48,747 for a returning dashboard, and 48,062 and 49,399 for the example editor. All stayed below 50,000 bytes.

Five runs per entry with `npm run measure` at 390 × 844, 100 ms latency, 500 kB/s down and fourfold CPU slowdown gave median loads of 883 ms for home, 1,069 ms for My documents and 742 ms for the example editor. The median first PDF took 1,791 ms and a repeat took 357 ms.

For `c5fa10b`, `npm run verify` passed formatting, TypeScript, the production build and 984 tests across Chrome (464), WebKit (260) and Firefox (260). All 82 enlarged previews opened a clean draft with the expected design. Chrome also compared PDF downloads and printed output for all 82 designs on A4 and Letter.

The checks used fictional data and emulated phones. Sign-in and AI were simulated. Real device keyboards, screen readers, live AI quality and whether first-time visitors discover the new Resources menu remain open [observation tasks](VALIDATION.md#homepage-observation-guide).

## ResumeSuper AI in English and Indonesian

[ResumeSuper AI](http://127.0.0.1:5173/#ai) keeps the same name in both languages. **See how it works** (**Lihat cara kerjanya**) opens a prewritten example with no AI requests or credit use. **Tailor my resume** (**Sesuaikan CV saya**) opens [the personal workflow](../GUIDE.md#tailor-my-resume). It keeps the original intact. Comparing on the device and downloading a copy remain available without signing in.

The longer name initially pushed My documents past the edge of the header on small laptops. The compact menu now applies through 1100px. The feature tiles also leave more room for the name at 651px. The [regression checks](../../tests/home-ai.spec.ts) cover language changes, keyboard and touch access, and layout at eight widths. An isolated Chrome check sampled both languages at 21 widths between 320 and 1920 CSS pixels.

Five runs per entry with `npm run measure` at 390 × 844, 100 ms latency, 500 kB/s down and fourfold CPU slowdown gave median loads of 858 ms for home, 1,035 ms for My documents and 719 ms for the example editor. The median first PDF took 1,763 ms and a repeat took 350 ms.

The final `npm run verify` passed formatting, TypeScript, the production build and 975 tests across Chrome (461), WebKit (257) and Firefox (257). The [guest](../../tests/home-download.spec.ts) and [tailored PDF](../../tests/ai-tailor-copy.spec.ts) journeys used isolated browser profiles and fictional data. Mobile checks used browser emulation. Sign-in and AI responses were simulated. Physical phones and their keyboards, screen readers, live AI quality and applicant comprehension still need separate checks.

At 1440px, the English and Indonesian startup JavaScript totals in gzip bytes were 34,257 in both languages for home, 44,733 and 46,070 for an empty dashboard, 47,410 and 48,747 for a returning dashboard, and 48,062 and 49,399 for the example editor. All were within the 50,000-byte budget.

## From first visit to PDF

This build includes the shared controls and homepage work through `3de4309`. Use the [same local homepage](http://127.0.0.1:5173/) for the combined experience. Automatic previews leave Rail selected. Choosing a design sets both starts. Setup keeps the section choices and template visible. **Other ways to start** holds the guide, studio, examples and import. Restore a backup from My documents.

**Writing.** The editor starts with Actions beside Design and lets the writer pin that panel at 1240px and above. Dismissed hints can be reopened from Help. A bullet offers a private edit first, with an optional, separately approved rewrite. On phones the pending line stays in the sheet until the writer saves it. The guide collects optional detail with the task, counts printable bullets, allows combining lines and offers early review. For the single-job scenario, the full route took ten screens, down from twelve. Review after one job takes seven screens including final approval.

**Files and copies.** The quick download remains available without a review or account. For a default title and a filled name, the filename suggestion uses the applicant’s name. The editor displays export progress even when only the PDF label fits. Import now flags likely missing bullet markers, allows reclassification, labels the detected fields and offers a direct return to a pending job. Matching keeps private comparison available alongside the optional AI path. The request shows the selected lines, price and consent. The approval distinguishes the current resume, a pending phone edit and a new copy.

**Observed in isolated Chrome.** The local walkthrough used fictional applicants, a 1440 × 900 desktop and touch emulation at 390 × 844 in English and 320 × 640 in Indonesian. The editor also ran at 1230px and 1366px. Text extraction and page renders confirmed that the guided task, shift and outcome printed as a single bullet. Reimporting a two-column Rail PDF preserved the project contribution as a bullet. A private comparison made zero generation requests. The simulated job match and rewrite used two requests, the downloaded copy omitted submission instructions and the original retained its wording. Local captures, PDFs and logs are in `tmp/journey-v2/`.

| Measured height in CSS pixels | Earlier walkthrough | Combined build |
|---|---:|---:|
| Setup on 390px phone | 668 | 576 |
| Project bullet on 390px phone | 432 | 299 |
| Setup on 320px phone | 563 | 497 |
| Project bullet on 320px phone | 451 | 299 |
| AI match content in a 743px panel | 1,192 | 957 |
| AI rewrite request on 390px phone | 782 | 642 |

**Startup and performance.** In Chrome at 1440px the English and Indonesian gzip totals were respectively 34,212 and 34,212 bytes for home, 44,729 and 46,088 for the empty dashboard, 47,404 and 48,763 for the returning dashboard and 48,064 and 49,423 for the example editor. The 50,000-byte limit leaves little space on the last route. The deferred PDF chunks still trigger a Vite size warning. With the same throttling as the earlier control measurements, five cold runs of `npm run measure` gave medians of 871 ms for home, 1,068 ms for the dashboard, 741 ms for the editor and 319 ms for the first field. First and repeat PDF generation took 1,806 and 365 ms. The 95th percentile of 100 edits was 23.8 ms.

**Verification.** The final `npm run verify` passed formatting, TypeScript, the production build, 460 Chrome tests, 256 WebKit tests and 256 Firefox tests. The [guest journeys](../../tests/home-download.spec.ts) check both screen sizes, private writing, undo or cancel, visible progress, suggested filename and downloaded text. [Guided writing](../../tests/interview.spec.ts), [field mapping](../../tests/import.spec.ts) and [job handoff](../../tests/ai-first-application.spec.ts) exercise the other starts. An earlier test had closed an already reopened comparison menu. It now checks the expanded state and focus on return. An independent guest run on the development origin at 1440 × 900 and 390 × 844 reached a readable PDF from home with no external requests.

**Limits.** Import uses wording and position to flag ambiguous lines. A different document can still need corrections. The job match still requires scrolling to review all the text. These runs used simulated sign-in and AI. Real keyboards, screen readers, live model quality and first-time applicant success need separate [observation](VALIDATION.md#first-visit-to-pdf).

## Shared controls and ResumeSuper AI

The [interface guide](DESIGN.md) and [local examples](http://127.0.0.1:5173/docs/product/controls.html) cover buttons, fields, filters, dialog actions and keyboard states. The first homepage action now follows the saved draft state. The dashboard emphasizes opening a single saved document. The editor groups the two download controls and gives the sample a clear start action. The original AI mark links the practice example, account and assisted writing tools. The template renderer, exports, storage, service and consent logic are unchanged.

**Review.** An independent review found that Sign in moved to its own row at 320px. Adjusting language control spacing kept the action beside the wordmark in English and Indonesian. The regression check covers both sign-in and the credit balance. A second check sampled the toolbar at 17 widths from 961 to 1920px, with a single page and a simulated tenth page, in both languages and all three engines. The longer Indonesian page count now fits. Sampled text contrast against the gradient was at least 6.73 to 1 on the demo button and 7.84 to 1 on the account summary. The input border measured 3.19 to 1 against white.

**Initial JavaScript.** In isolated Chrome at 1440px, the following gzip totals include requested script files and inline code. The homepage includes 299 inline bytes and increased by 46 bytes from the previous revision. Each measured entry stayed below 50,000 bytes. The AI mark is an SVG image. Document generation and import stay deferred. The build still warns about large chunks including the PDF generator.

| Entry | English | Indonesian |
|---|---:|---:|
| Home | 34,211 | 34,211 |
| Empty dashboard | 44,266 | 45,624 |
| Dashboard with one saved application | 46,942 | 48,300 |
| Example editor | 46,459 | 47,817 |

**Lab performance.** Five cold loads per entry with `npm run measure` at 390 × 844, 100 ms latency, 500 kB/s down and fourfold CPU slowdown gave medians of 859 ms for home, 1,042 ms for My documents and 725 ms for the example editor. The first field took 329 ms. Median first and repeat PDF times were 1,783 and 353 ms. The 95th percentile for 100 edits was 23.1 ms. These are browser measurements on a development machine.

**Timing regressions.** The phone import test now waits for the shortcut to become visible before pressing Enter, preserving the original cancellation, focus, typing and persistence assertions. Four targeted WebKit repetitions passed. A simultaneous rebuild of the shared preview produced a 404 on a Studio navigation. Three repetitions passed on an isolated build. A separate keyboard check reproduced a case where the homepage announced Lora while the sample still used Inter. The sample now enables the extra typefaces on focus as well as on approach. The new test focuses the offscreen control without scrolling. The existing cold-load check still verifies that the extra fonts are deferred. All 15 focused checks passed across Chrome, WebKit and Firefox.

**Sequential results.** The implementation commits are `64b7be9` for shared controls, the AI mark, dashboard and editor, and `25418b9` for homepage integration. The final isolated copy of the frontend matched all 796 source, asset, test and configuration files checked against the workspace. After measurement, `npm run verify` passed formatting, type checking, build, 451 Chrome cases including the 82 print comparisons, 249 WebKit cases and 249 Firefox cases. Backend verification passed 95 cases and the local browser integration passed three. **1,047 checks passed** across those suites, excluding focused repeats.

**Screens and limits.** The local [comparison viewer](http://127.0.0.1:5173/tmp/system/review.html) loaded all 76 images from disk and Vite. The homepage ran in both languages in all three engines at 320, 375, 390, 430, 768, 1024, 1280, 1440 and 1920px. None of the 54 combinations had page errors or horizontal document overflow. The invisible native language control still reports extra internal width in Chrome at three Indonesian desktop sizes. The visible language label fits. The English default is 7,569px high at 1440px and 8,964px at 390px. The separate AI invitation adds scrolling, especially on phones. With delayed script, font and stylesheet requests the maximum observed layout shift sums were 0.0473 in English and 0.0478 in Indonesian. A separate check reopened a fictional draft by keyboard and confirmed its name stayed off the homepage.

**Evidence.** Logs and captures stay under `tmp/system/`. See `acceptance.log`, `backend.log`, `sizes-final.log`, `lab.log`, `fit-final.log`, `matrix.log`, `screens.log`, `load.log`, `contrast.log` and `details.log`. Browser profiles were isolated. Device sizes were emulated and AI interactions simulated. Physical devices, screen reader sessions, real applicant responses and live AI remain unverified. No launch work or deployment took place.

## Homepage content and layout

**Earlier implementation.** At `8cb1a94`, the [homepage](HOMEPAGE.md) uses the original visual identity from `07185aa` with the shorter product tour, revised English and Indonesian copy and keyboard navigation. The gallery leads into an editable example. Eight illustrated links share one example area. The zero-cost receipt covers the downloads, and the adjacent storage section explains backup and consent. The editor, dashboard, templates, services, storage and launch status were unchanged in that revision.

**Visual checks.** At 1440 × 940, the default English page went from 12,426 to 7,393 CSS pixels and pricing moved from 10,364 to 4,842. At 390 × 844, height fell from 15,481 to 8,681 and pricing moved from 13,001 to 5,678. The [local site](http://127.0.0.1:5173/) was captured in Chrome, WebKit and Firefox at 320, 375, 390, 430, 768, 1024, 1280, 1440 and 1920px in both languages. No horizontal document overflow or page errors in 54 combinations. In Chrome, the transparent native language picker still measures wider than its visible two-letter label on three Indonesian desktop widths. The visible controls fit. The local viewer at `tmp/homepage/familiar.html` opened 208 unique captures, including before and after sections, the initial pages, alternate choices, practice preview and returning work. Its controls fit at 320px.

**Interaction and contrast.** An independent review led to clearer comparison instructions and more space around the portrait in the letter illustration. A separate check created, saved and reopened a fictional application in isolated Chrome. No personal name appeared on the homepage and there was no off-site traffic. Checks covered keyboard access, direct links, Back and Forward, draft detection, deferred fonts, pausing, scroll-linked waves and reduced motion. The opening navy and teal text measured 12.92 and 5.65 to 1 against the pale background. White on the primary button measured 6.61 to 1. A wave crossing the job comparison text weakened contrast. Moving it down raised the measured English paragraph minimum at 1440px from 2.80 to 6.51 to 1. The lowest sampled ratio across the copy headings, comparison text and closing invitation was 5.45 to 1 across nine widths and two languages. Sampling the rendered background under text gives limited evidence. A full accessibility audit remains open.

**Production measurements.** The initial JavaScript was 33,866 gzip bytes in modules plus 299 inline, **34,165 bytes of 50,000**. The PDF, Word and import code stays deferred. Vite’s large chunk warning still includes the on-demand PDF generator. Five cold Chrome loads using `npm run measure` at 390 × 844, 100 ms latency, 500 kB/s download and 4× CPU slowdown took 901, 891, 887, 893 and 893 ms to the practice control, ready fonts and decoded front resume. The median was **893 ms**. With extra delays of 85 ms for styles, 200 ms for scripts and 330 ms for fonts, the highest observed layout-shift sums were 0.0475 in English and 0.0480 in Indonesian at 1024px. These lab samples covered the original visual restoration before the final below-the-fold adjustment of the two decorative lines in Job match.

**Sequential checks.** The focused run passed 27 homepage cases. Root `npm run verify` completed formatting, type checking, build and 945 of 946 browser cases. Chrome passed 450 of 450, WebKit 247 of 248 and Firefox 248 of 248. All 141 homepage cases passed, 47 per engine. The [existing phone import case](../../tests/phase4-access.spec.ts#L5) timed out at 30 seconds on its direct editor route in WebKit. The same unmodified test passed three consecutive isolated WebKit repetitions. The original command exited with a failure. The previously observed timing issue below remains open. With Node 24.24.0 the separate backend verification passed 95 checks and all three simulated browser flows passed. Across runs, **1,044 distinct cases passed**. No repeated case was counted twice.

**Evidence and limits.** Logs in `tmp/homepage/` include `familiar-renders.log`, `familiar-qa.log`, `familiar-contrast-final.log`, `familiar-measure.log`, `familiar-load.log`, `familiar-verify.log`, `familiar-import.log` and `familiar-backend.log`. The browser runs used fictional profiles and emulated screen sizes. Physical phones, assistive technology sessions, real applicants and live inference remain untested. Deployment, publishing, SEO and outreach remain on hold.

## Homepage design review

This earlier review records the print studio study. The current revision is described above.

**Scope.** The [homepage decision log and checklist](HOMEPAGE.md) covers the changes from `07185aa` to `d0f45bb`. The local print studio design pairs one selectable resume with a specific free download promise in English and Indonesian. The gallery, practice editor, eight linked demonstrations, field browser, paired letter, zero-cost receipt and storage warning share a shorter path. Existing design IDs, draft checks, dashboard and editor links remain intact. There are no changes to the editor, dashboard, templates, outputs, storage, services, consent rules or release status.

**Visual evidence.** In Chrome at the development origin, the default English page shrank from 12,426 to 6,968 CSS pixels at 1440 × 940 and from 15,481 to 8,196 at 390 × 844. The local viewer at `tmp/homepage/comparison.html` includes full pages, the same sections on both versions and the selectable examples. The final set covers 320, 375, 390, 430, 768, 1024, 1280, 1440 and 1920px in both languages in Chrome, WebKit and Firefox. None of the 54 combinations produced horizontal document overflow or a page error. Chrome reported an oversized native language selector in three Indonesian desktop measurements. The transparent native select contains the full option names. The visible two-letter label and control fit.

**Independent review.** The visual review led to layout-specific positioning of the hand and pencil and adjustments to the tablet crop and letter illustration. The mobile and accessibility review identified first-paint movement, weak selected-state cues in forced colors and a focus problem after reloading a tool. The first-screen styles now load from the head. The browser restores saved Indonesian labels early and moves focus to the chosen heading after fragment navigation. The regression checks follow that focus into the example. Selected controls also use a line in forced colors. Calculated contrast ratios include 15.73 to 1 for ink on paper, 6.52 to 1 for blue on paper, 6.93 to 1 for white on blue and 11.32 to 1 for ink on yellow. A computed-color check of DOM text at 375px with each of the eight examples active in each language found no low-contrast text after correcting the probe for normalized sRGB values. This check cannot assess text inside images or prove accessibility compliance.

**Performance.** A cold production load in each language requested 31,545 gzip bytes of JavaScript modules. Including 299 bytes for the inline preference script gives 31,844 bytes against the 50,000-byte budget. The prior home used 34,157 bytes. The [loading test](../../tests/home-journey.spec.ts) counts both inline and requested code. The [new art](../../ASSETS.md#writing-hand-in-the-earlier-homepage-study) adds a 102,896-byte WebP, separate from the script figures. The document generators stay deferred. Vite still warns about large chunks including the PDF generator. Five cold visits with `npm run measure` at 390 × 844, 100 ms latency, 500 kB/s download and fourfold CPU slowdown had a median of 880 ms to the practice control, ready fonts and decoded hero resume. The samples were 880, 874, 888, 881 and 878 ms. The previous median was 877 ms. This measure does not wait for every image or establish a change in real load speed.

**Layout stability.** An additional Chrome probe served the production build locally with 85 ms added for CSS, 200 ms for JS and 330 ms for fonts. At 786 × 940, a saved Indonesian preference originally gave a layout-shift sum of 0.1271. After early translation this measured 0.0125. Across the nine widths and the 786px boundary, the largest observed sums were 0.0484 for English at 768px and 0.0178 for Indonesian at 1024px. These are short lab observations without user input, separate from field data.

**Sequential verification.** Root `npm run verify` passed formatting, strict types, the build and 942 of 943 browser cases on the first run. Chrome passed 449 of 449, WebKit 246 of 247 and Firefox 247 of 247. This includes all 138 homepage cases, 46 per browser. The home tests exercise all 82 clean starts, gallery and enlarged views, example editing, history, keyboard and focus, reduced motion, import, local return and privacy. Backend `npm run verify` passed 95 checks and `npm run test:browser` passed all three simulated browser-to-Worker flows with the locally installed Node 24.24.0. No live account or inference was involved.

**WebKit timing issue.** The existing [phone import cancellation test](../../tests/phase4-access.spec.ts#L5) timed out on the example editor, which it opens directly. It passed three isolated repetitions and timed out again in the WebKit project. A separate local probe observed that Enter targeted the body in 6 of 15 immediate attempts. Waiting for the import button to become visible reached the button and started the request in all 15 attempts. This suggests a startup timing race in the test. The editor and its tests were left unchanged. The final full WebKit run passed all 247 cases in 4.5 minutes with one retry available and none used. That brings the total to **1,041 distinct passing cases across runs**. The original root command exited with one failure. The evidence files are `tmp/homepage/verification.log`, `import-retest.log`, `webkit-repeat.log`, `webkit-focus.log`, `webkit-diagnostic.log` and `backend.log` in the same directory.

**Limits.** The review used isolated profiles, fictional applications, emulated phone sizes and simulated services. Physical devices, assistive technology, live provider behavior and real applicants remain untested in this assignment. The [observation protocol](VALIDATION.md#homepage-observation-guide) covers discovery of the compact tool index and comprehension of the free offer. Publication, outreach, SEO, licensing and donations remain on hold.

## Feature freeze review

**Decision.** Recommend an observed local pilot. Keep public launch on hold. The [decision log and checklist](REFINEMENT.md) follows a first application, a second copy and recovery through the English and Indonesian interfaces. See the [design guide](DESIGN.md) and [applicant protocol](VALIDATION.md#moderated-sessions). The team reviewed the interface in isolated browsers, using fictional data and simulated AI services. No applicant, hardware phone, assistive technology or live provider session was part of this exercise.

**Observed changes.** On a 390 × 844 Indonesian first visit, Create moved up 179 CSS pixels. At 375 × 667 with two documents, Open resume moved from 1,097px to 542px. A keyboard-accessible link skips 164 gallery actions. A short viewport can show the answer in the guide. Review prioritizes checks and file choices, with private backup separated. A zero-credit account can continue locally. Edited wording and pending profile changes ask before discard. These are interface observations. Completion time, comprehension and trust still require measurement with applicants.

**Independent review.** Two reviewers checked the integrated interface. They found a redundant name prompt after guided creation, a misleading all-clear on a contact-only resume and a truncated status at 320 × 500. A separate code review identified delayed loads worth testing. Holding the documents module while another tab changed the library reproduced an editor losing its current session during a background refresh. The fix checks the current view again before replacing it. Additional tests cancel a delayed language change while preserving a later phone edit and confirm a restore even if loading the document list fails. The main remaining phone risk is proofreading a fit-to-width page at 37% on a 320px display.

**Output.** Four pairs of downloaded A4 applications from the walkthroughs matched before and after in extracted text order and rendered pixels. The comparisons use a short fictional resume. The [broader output test](../../tests/templates.spec.ts) checks all 82 designs, A4 and US Letter at three lengths against both browser-generated PDF and print. It compares the visible text, positions, page boundaries, link annotations and photo placement where present. Word may reflow. Some scripts still require the system print path.

**Initial loading.** Measured actual script requests on the local production preview and summed the gzip byte size of each distinct module per navigation. All measured entries stayed below the 50,000-byte JavaScript limit. The returning dashboard contained a saved draft and personal thumbnail.

| Surface | English | Indonesian |
|---|---:|---:|
| Home | 34,157 | 34,157 |
| Empty dashboard or blank setup | 44,194 | 45,552 |
| Example editor | 46,437 | 47,795 |
| Returning dashboard | 46,862 | 48,220 |

The Indonesian editor and dashboard also fetch about 26.05 kB gzip of translated JSON from the same origin. This extra transfer matters on a slow connection and is excluded from the script totals. The catalog contains static interface copy. The [budget regression test](../../tests/refine-editor.spec.ts) checks the returning Indonesian library and request destinations. PDF and Word remain on demand. Vite still flags the large PDF modules.

**Verification.** On the code in `8829a8e`, root `npm run verify` passed formatting, strict type checking, build and 943 browser checks. Chrome passed 449, WebKit 247 and Firefox 247. These include 18 new regression cases in each engine. Backend `npm run verify` passed 95 checks and `npm run test:browser` passed three local browser to Worker integrations. The total was 1,041, excluding targeted repetitions, walkthroughs and timings. The first keyboard run exposed an early Enter sent to a hidden toolbar in the static shell. Two tests now wait for a visible control before pressing Enter. Both passed three repetitions before the complete sequential run.

**Lab timings.** `npm run measure` used desktop Chrome with a 390 × 844 viewport, 100 ms latency, 500 kB/s download and fourfold CPU slowdown. Median results from five cold visits per entry and paired exports follow. Input uses 100 edits on a three-page draft. The prior figures are from the previous [delivery record](#first-and-second-applications).

| Measurement | Previous | This build |
|---|---:|---:|
| Home ready | 872 ms | 877 ms |
| Dashboard ready | 990 ms | 1,036 ms |
| Example editor ready | 625 ms | 729 ms |
| Section selection to first editable field | 196 ms | 325 ms |
| First PDF | 1,806 ms | 1,791 ms |
| Repeat PDF | 355 ms | 352 ms |
| Input to next frame, 95th percentile | 23.3 ms | 22.5 ms |

Deferring editing code keeps the dashboard within budget and adds a request before first input. The first field took 129 ms longer in this sample. Timing differences on a desktop simulation do not predict performance on a physical phone. The 15 paired views are in the local `tmp/refine/comparisons.html` file. Evidence uses fictional data and stays out of version control.

## First and second applications

**Decision.** Ready for an observed local pilot. The [audit and release checklist](UX-AUDIT.md) maps 16 journeys from the first visit through recovery. No applicant has taken the [timed tests](VALIDATION.md#moderated-sessions) yet. The first questions are whether applicants can finish a truthful PDF unaided, tailor a second application without changing the original and transfer an editable backup.

**First visit.** A writer can carry a selected profession and design into setup and bypass the template gallery with a keyboard. [Tailor for a job](http://127.0.0.1:5173/dashboard/?tailor=1) offers import or a new resume first. Pasted job text stays in memory in that tab during setup, including when import is canceled. Use **Return to job** to continue. Clearing the job, leaving the associated resume or reloading drops the text. Practice uses local comparison and never spends AI credits. Loading a public job link still contacts the selected board after confirmation.

**Recovery and review.** [Guide me](../../tests/interview.spec.ts), [import corrections](../../tests/import.spec.ts) and [letter planning](../../tests/ai-letter.spec.ts) ask before discarding work. These forms keep their edits in memory. The browser may choose whether to show a warning on reload. Review starts with page count, paper size and Preview. A failed image export offers a [one-column PDF without images](../../tests/editor-paths.spec.ts) with the chosen filename.

**Phone walkthrough.** In isolated Chrome at 390 × 844 CSS pixels, we repeated a five-requirement, eight-example comparison against the baseline at `742892e`. The dialog had 743 pixels of visible height. The consent step went from 2,281 to 1,929 pixels of content. Grouping long results by requirement reduced their initial height from 2,463 to 1,463 pixels (41%). Both still scroll. These are layout measurements. They do not establish completion time.

**End to end.** The [first application test](../../tests/ai-first-application.spec.ts) starts on the homepage, pastes a job, cancels import, resumes and imports a fictional Word document. It verifies separate consent for matching and rewriting, checks the edited text in the downloaded PDF and reopens the original. Submission instructions and contact information stayed out of the two simulated AI requests. The test also checks that a job does not persist in browser storage. Additional cases cover private practice, keyboard setup, a blank source, clear, unrelated drafts and reload.

**Matching.** “Send your PDF by Friday” now stays with submission instructions. Replaying the [recorded comparisons](AI-RESEARCH.md#contextual-matching-on-unseen-jobs) offline reproduced 46/48 correct evidence choices per language for preselected tasks and 92/105 English and 86/105 Indonesian cases with extraction and priority. The stricter 90% goal remains open. The new browser tests simulated authentication and AI. They used no live Google login, new inference calls, physical devices or applicant sessions. Billing, the Worker and the shared budget are unchanged.

**Verification.** Root `npm run verify` passed 889 browser tests across Chrome (431), WebKit (229) and Firefox (229). Backend `npm run verify` passed 95 tests. Backend `npm run test:browser` passed three Worker integrations with simulated services. A separate walkthrough in each browser confirmed that a conflicting edit blocks import until rescued, both versions remain accessible, and import works after recovery. At 320 CSS pixels in Indonesian, a keyboard user can type in the phone editor, resume a job and clear it. The development dashboard returned 200 and the Worker rejected anonymous matching with 401.

**Performance.** Network requests for initial JavaScript totaled 34,288 gzip bytes on the homepage, 49,627 in My documents and 44,450 in the example editor. All fit the 50,000-byte budget, with only 373 bytes to spare on My documents. Vite still flags large PDF chunks loaded on demand. In five cold runs per entry, `npm run measure` gave medians of 872, 990 and 625 ms respectively. Opening the first editable field took 196 ms. The first PDF took 1,806 ms and the repeat took 355 ms. Input to next frame took 23.3 ms at the 95th percentile across 100 edits. The test used desktop Chrome with a 390 × 844 viewport, 100 ms latency and a fourfold CPU slowdown.

## Contextual AI Tailor MVP

**Local pilot.** Open [Tailor for a job](http://127.0.0.1:5173/dashboard/?tailor=1) with a personal resume and choose **Match with AI**. The job step extracts requirements on the device. Writers can skip the separate job analysis and save a credit. In English or Indonesian, the writer can review, redact or deselect requirements and examples, then inspect suggested evidence and gaps. A suggestion requires confirmation before editing. The writer can pick a different example, skip, write a new bullet, or request a separately consented rewrite. Compare the original and proposed edits, then create a new copy and PDF. Private comparison, editing and export remain available without an account.

**Data and cost controls.** The [new endpoint](../../backend/src/tailor.ts) accepts up to five reviewed job lines and twelve examples, the interface language and explicit consent. Automatic masking is incomplete. Check the preview for names and confidential details. The model sees numbered lines and can only select existing examples. The Worker returns references or a gap. An invalid answer releases the credit, and a valid answer costs one even if every task is a gap. Matching has no automatic retry. The [daily limits](../../backend/README.md#free-tier-controls) remain three valid results and ten starts per account, with a shared 9,000-Neuron budget.

**Independent examples.** A [new evaluation](AI-RESEARCH.md#contextual-matching-on-unseen-jobs) scored 46/48 individual decisions per language on selected tasks. It found one false match and three missed examples. Twenty of the 24 fictional roles had every decision correct. Real applicants and long, unstructured postings remain untested.

**Same scoring as before.** On the [previous 210 short postings](AI-RESEARCH.md#same-210-short-postings-as-the-earlier-comparison), correct quotes, priorities and evidence together rose from 48 to 92 of 105 English cases and from 51 to 86 of 105 Indonesian cases. Both are below 90%. Incorrect suggestions fell from 77 to seven. Test evidence for alternatives and submission instructions again with new examples.

**Free account.** The new trials, probes and two browser comparisons used approximately 3,544 Neurons in total. They used fictional inputs, the production prompt and response checks, and direct inference on the separate ResumeSuper account. The calls used provider capacity outside the development app’s ledger and charged no applicant accounts. No paid fallback was added.

**Live check.** An isolated Chrome profile, signed fictional identity, temporary Worker and SQLite ledger used the dedicated personal ResumeSuper account for real model inference. The first comparison missed a general customer service requirement. A second check with five requirements and a single redacted example returned two suggestions and three gaps. The meter recorded one start, 16.63 Neurons and two remaining credits. A private edit appeared in a separate PDF with searchable text and the source stayed unchanged. Authentication was simulated. No personal drafts, company resources, paid settings or public deployments were involved.

**Verification.** Root `npm run verify` passed 852 browser checks across Chrome (418), WebKit (217) and Firefox (217). Backend `npm run verify` passed 95 tests and `npm run test:browser` passed three Worker integrations with simulated services. The [context tests](../../tests/ai-context.spec.ts) cover exact redaction and consent, keyboard use, an emulated phone in Indonesian, cancellation, malformed results, sign-out and preserving approved edits. The running dashboard returned 200 and an anonymous matching request returned 401. The new and historical evaluations replayed offline. No physical device, live Google sign-in or applicant session was used for these checks.

**Performance.** Initial JavaScript measured 34,143 gzip bytes for the homepage, 49,377 for My documents and 44,284 for the editor example. All stayed under 50,000 bytes. The build still flags large on-demand PDF assets. Five cold loads per page in throttled desktop Chrome with a 390 × 844 viewport gave median times of 874, 997 and 622 ms. The first editable field took 187 ms, first and repeat PDF exports took 1,802 and 360 ms, and 100 insertions measured 22.2 ms at the 95th percentile.

## Reviewing job evidence

**What changed.** The local matcher now considers the action, the object, who performed the task, the requested method and the target language of a translation. A file format or deadline may describe ordinary work. When two alternatives specify different tasks, the matcher can compare them separately. Review prompts point out close calls and possible conflicts. In **Tailor for a job**, use **Compare full examples** to read the original lines, select an overlooked one or skip the requirement. With six or more visible bullets, a local search filters by entry label and text. New bullets remain available even when the tool suggests an example.

**Result.** The [fresh comparison](AI-RESEARCH.md#new-comparison-on-unseen-jobs) missed the 90% goal. With the same 210 fictional postings and recorded replies, the previous and current assisted versions both got 48/105 English cases exactly right. Indonesian improved from 45/105 to 51/105. Fully local comparison scored 49/105 and 56/105. A point needs the right quote, priority and top example or a correct decision to leave it empty. The new assisted path produced 77 wrong first suggestions, down from 87. Of those 77, 70 required an extra check before use. The previous assisted version flagged 72 of 87. No suggestion automatically changes the document. Replaying the earlier examples after development gave 97/105 and 98/105 with assistance.

**Privacy and cost.** A separate test on the dedicated ResumeSuper Workers Free account sent only fictional job excerpts through the analysis adapter. The 210 provider requests recorded about 162.19 Neurons including conservative allowances for failures. The test used no applicant credits. The browser alone compared the bullets. No change to the three-credit allowance, shared budget, sign-in or separate consent for a one-bullet rewrite. Nothing was deployed.

**Verification of the new comparison.** The final `npm run verify` passed all 834 checks in Chrome (412), WebKit (211) and Firefox (211). Targeted keyboard and phone checks used fictional drafts and isolated browser profiles. A manual selection from a search for a word beyond the menu preview led to an editable line and left the original intact. The narrow Indonesian flow covered skip and reselect. We inspected the full examples at 320 and 1,160 CSS pixels and checked overflow at 390 as well. The initial scripts measured 34,040 gzip bytes on the homepage, 49,374 in My documents and 44,283 in the example editor. The optional analysis chunk is 105.5 kB gzip. No physical devices or applicant sessions were used.

**Performance and integration.** In five cold runs per entry, `npm run measure` reported median load times of 873 ms on the homepage, 973 ms in My documents and 612 ms in the example editor. The first PDF took 1,777 ms and the next 347 ms. The browser emulated a 390 × 844 screen with 100 ms network latency and a fourfold CPU slowdown. Backend verification passed 89 tests and both browser integrations. The end-to-end tests use local SQLite and simulated external services. One caught an omitted email subject in the submission checklist. A regression test now covers both languages and distinguishes a reference to subject matter experts. The offline WebKit test also waits for self-hosted fonts before observing all requests from the first posting edit. It passed ten consecutive runs.

## Bilingual job matching

**Local comparison.** Tailor for a job, My profile and Review now rank visible examples on the device using [task and language signals](../../src/job-ranking.ts). A single approved request can add English and Indonesian wording for a job excerpt. It cannot see the candidate bullets. The writer can choose another example or skip it. A possible match that relies on translation, weaker wording or a near tie must be confirmed before editing, rewriting or watching it. Changing the selection clears confirmation. Rewriting a bullet remains a separate, consented action.

**Accuracy.** The [third comparison](AI-RESEARCH.md#earlier-comparison-on-unseen-jobs) fell short of the 90% target. On 105 new fictional examples per language, the earlier local matcher scored 27 in each language. The new local path scored 63 English and 49 Indonesian. With assistance it scored 65 and 52. Of 55 wrong first suggestions, 20 did not trigger the extra confirmation. Keep manual selection and review. Do not advertise a match score or use these results to predict hiring decisions.

**Free account.** Three batches of 220, 210 and 210 fictional job excerpts used the separate personal ResumeSuper Workers Free account. We checked the real Granite API directly with the Worker’s input builder and response validator. No candidate bullets, logins or documents went into these model requests. The batches accounted for about 577 Neurons, including conservative reservations when usage was missing. Small prompt checks brought the estimate to about 588. This used the account allowance outside the app's ledger and no applicant credits. Sign-in, the three-credit limit, ten starts per account and the 9,000-Neuron application budget are unchanged. No deployment or billing changes were made.

**Scope.** These experiments used authored examples, recorded responses and browser automation. The browser-to-Worker tests use a fictional signed identity, a temporary database and simulated external services. They cover budget recovery and an approved import through analysis, a consented rewrite and export of an independent PDF. On the running local server the dashboard returned 200 and the anonymous balance and analysis requests each returned 401. No physical device or real applicant session was involved.

**Verification.** The root `npm run verify` passed 823 browser checks across Chrome (403), WebKit (210) and Firefox (210). Backend `npm run verify` passed 89 tests and `npm run test:browser` passed both integrations. We also replayed all three sets offline, verified the fixture formatting and checked the earlier 152 examples. Initial scripts measured 34,040 gzip bytes on the homepage, 49,382 on the dashboard and 44,289 in the example editor. The optional comparison loads a separate 90 kB gzip chunk. There is no browser model download.

## Job link to PDF

**Import.** [Tailor for a job](../GUIDE.md#tailor-my-resume) accepts a description or public Greenhouse, Lever or SmartRecruiters link. Loading a job and accepting its editable preview are separate actions. A live check from the local build in an isolated Chrome profile loaded one listing each from Lever US, Lever EU, SmartRecruiters and Greenhouse EU. The four descriptions ranged from 2,262 to 6,502 characters and each reached local comparison. Board access varies by listing. The [import tests](../../tests/ai-import.spec.ts) use simulated responses to check unsupported links, dropped tracking data, expired posts and failures without losing existing text. Paste remains available.

**Matching.** A writer can shorten a long excerpt on the device after redacting it. The local matcher uses the quoted requirement and visible examples. It distinguishes common tasks and tools across languages, flags submission instructions and explains the proposed match. See [bilingual results and limitations](AI-RESEARCH.md#bilingual-matching-trials). A person still checks each suggestion. A missing example can be skipped or added manually to a visible entry.

**Review and export.** Compare each edit, undo it if necessary, check application instructions, name the copy and choose the saved design or a standard single-column PDF. The [guided checks](../../tests/ai-tailor-copy.spec.ts) cover keyboard use, a 320-pixel Indonesian viewport, guest edits, retrying after failure, stale drafts and PDF text. Submission reminders stay outside the saved document. The original keeps its design and content.

**Worker integration.** The [browser test](../../backend/tests/budget.browser.mjs) runs a fictional account against the local Worker and temporary SQLite. A simulated Lever import, an Indonesian job excerpt, an English example and an approved rewrite led to a searchable standard PDF. Checking the allowance showed three credits initially, two after analysis and one after the rewrite. The PDF included only the approved change, and the original reopened unchanged. This run used simulated Google and model responses. It used no live AI allowance and changed no account, deployment or billing settings.

**Unseen cases.** With 20 new fictional cases in each language, the expected label and first suggestion or correct blank rose from 5 to 9 in English and from 8 to 10 in Indonesian. Across both languages wrong suggestions fell from 15 to 3. The matcher found 10 of the 28 available examples and missed 18. The [replay script](../../scripts/measure-matches.mjs) reports these separately from the 112 development cases.

**Verification.** Root and backend `npm run verify` passed with 815 checks across Chrome (397), WebKit (209) and Firefox (209) and 88 backend checks. Both additional browser-to-Worker tests passed. Initial JavaScript measured 34,040 gzip bytes on the homepage, 49,368 on the dashboard and 44,278 in the example editor. The larger PDF engine still loads on demand. In five runs of `npm run measure` with a throttled 390 × 844 browser, the example editor's median first PDF took 1.814 seconds and the next took 0.368 seconds. Tests used emulation and fictional documents. Real applicant sessions and physical device checks remain open.

## Shared AI budget

All five actions draw from the same [9,000-Neuron budget](../../backend/README.md#free-tier-controls) each UTC day. The [ledger](../../backend/src/budget.ts) reserves a model-specific estimate and then replaces it with reported use, including for a rejected suggestion. A retry must fit after settling the first call. A response without usable cost data leaves its initial estimate in the ledger. Existing unmetered starts are conservatively priced when upgrading during a day.

The pilot keeps three validated results per account, ten starts per account, request deduplication, a regional burst limit and an 8,000-start backstop for SQLite writes. The app may pause a request while cheaper actions still fit. Check the allowance again after a temporary pause. Editing and export stay available. Each Worker state meters only its own traffic. Direct development calls and other installations on the same account use the same provider allowance separately.

**Capacity replay.** We repeated 192 fictional rewrite cases with recorded responses and costs through the local Worker and SQLite. The first refusal came after 1,260 requests and 1,298 model calls, including 38 retries. Of those requests, 1,228 returned validated suggestions and 32 used no credit. That covered three results each for 409 accounts and one for a 410th. The ledger recorded 8,949.662806 Neurons. The next rewrite needed a larger reservation than the 50.337194 left. This simulation consumed no live allowance. Actual capacity depends on the mix of requests.

**End to end.** The [offline browser test](../../backend/tests/budget.browser.mjs) passed with a concurrent hold, a refused request and a smaller edit whose retry fit after settlement. A separate isolated Chrome run used a signed fictional identity, local SQLite and real Workers AI on the dedicated ResumeSuper Free account. The meter recorded 0.464175 Neurons for job analysis and 6.301177 for a rewrite after rounding up. Two simulated unsafe responses in between cost 8.75 Neurons in the test ledger and no user credit. The approved edit appeared in the PDF, the posting stayed out and the original reopened unchanged. The test bridge used its own timeout. A separate local Wrangler check confirmed both native AI calls with the Worker's timeout signal and usage reporting. Live Google sign-in was outside this test.

**Verification.** Both verification suites passed with 88 backend checks and 788 browser checks across Chrome (382), WebKit (203) and Firefox (203). Initial JavaScript measured 34,040 gzip bytes at home, 49,330 on the dashboard and 44,238 in the example editor. The usual local servers refused unsigned access to the balance and all five actions. No deployment or billing change was made.

## Rewrite quality and credits

The [local pilot](../GUIDE.md#optional-ai-tools) shares three result credits per verified account across all five AI actions each UTC day. The [Worker](../../backend/src/api.ts) holds a credit before inference and charges it only after validation. A rejected response, provider error or timeout releases the hold. Choosing **Keep original** after a valid proposal still uses one credit. If the client loses the connection after settlement, check the balance again. The [ledger](../../backend/src/budget.ts) expires abandoned holds after 45 seconds. Earlier attempts stay counted until the next reset.

**Earlier abuse controls.** This version limited model starts to ten per account and 800 overall per day. The [shared AI budget](#shared-ai-budget) supersedes the 800-call limit. Duplicate submissions cannot trigger another call. No paid fallback, public endpoint or billing change was added.

**Rewriting.** The writer approves the exact input and one possible retry. The Worker can isolate an action sentence, then restore supporting sentences verbatim. It checks quantities, role, timing, tools, negative phrases and changes in meaning before returning the proposal. These checks can miss mistakes. The writer still reviews both versions before applying an edit. See the [bilingual results and limitations](AI-RESEARCH.md#bilingual-rewrite-checks).

**Quality.** Across 192 fictional inputs the final development replay produced 187 suggestions. A separate AI reviewer judged 89/96 English and 90/96 Indonesian edits useful, including missing responses in the denominator. All 12 original cases passed this time. The new set of sixty scored 19/30 and 14/30 on first exposure, then 27/30 per language after revisions. The replay cannot establish a 90% success rate for unseen inputs. Human review remains open.

**End to end.** Isolated Chrome used a signed fictional identity, the bundled Worker in Miniflare and a temporary SQLite ledger. The test binding forwarded only verified fictional inputs to the real Workers AI API. No live Google sign-in or personal application credits were used in these runs.

- English analysis left 2/3 credits. Two injected unsafe rewrite candidates left 2/3. The editor cleared consent and kept the original. Fresh approval and a real rewrite left 1/3. The exported PDF contained the approved line and excluded the job posting. The original reopened unchanged after sign-out.
- At 360 × 760 CSS pixels in Indonesian, two real rejected outputs left 3/3. A different approved request produced a real proposal and left 2/3. It preserved the supporting sentence. Canceling the phone edit left the document unchanged. Another live run showed that a retry accepted during evaluation could instead be rejected. A controlled two-call success verified that an accepted retry costs one credit. This was browser emulation on a desktop.

**Verification.** Both local verification suites passed. The backend passed 74 checks covering signed sessions, parallel requests, replay protection, refunds, abandoned holds, legacy records and the last shared call. Chrome passed 380 browser tests, WebKit 201 and Firefox 201. Initial JavaScript measured 34,018 gzip bytes at home, 49,322 on the dashboard and 44,229 in the example editor. Guest checks at the usual development origins returned 401 for the balance and all five protected actions.

## Guided tailoring and sign-in

The [homepage example](http://127.0.0.1:5173/#ai) shows two ways to present the same fictional experience. Switching roles, editing and previewing use no requests. The [account dialog](../../src/ai-account.ts) opens from My documents or the editor. Its allowance and reset time come from the Worker. Google login checks the allowance and enables optional generation for up to an hour in that tab. Reload and sign-out end the session. Nothing syncs to an account.

**Tailor for a job.** The [guided workflow](../../src/tailor-copy.ts) takes a pasted description or a confirmed public Greenhouse import. The writer selects one role or passage, then compares on-device or reviews the excerpt for a separate AI request. A match points to a visible bullet. Each proposed edit needs approval. Going back to the same job retains redactions and provides access to the existing analysis without another generation. Review allows removing individual changes before saving an independent resume or saving and downloading its PDF. The original revision and new name are checked in the same transaction. The copy preserves hidden sections, omits a paired letter and excludes the posting. Practice creates no draft.

**Real model and local integration.** The dedicated ResumeSuper account showed Workers Free. An isolated Chrome run with a signed fictional identity used the Worker in Miniflare, the SQLite allowance ledger and two real Granite calls on that account. The test substituted the identity provider and connected the test AI binding to the Workers AI API for exactly the two expected fictional inputs. Both requests returned 200. Analysis used about 0.46 neurons and the rewrite used 0.48. The balance went from three to one. The approved line appeared in the exported PDF, the posting stayed out and the original reopened unchanged after sign-out. This run used a separate test ledger. It did not consume personal login attempts.

The regular development site opened the isolated Google sign-in frame and completed the guest practice path in personal Chrome. Browser approval review blocked access to the Google account picker, so this round did not complete the new path with a real Google identity. See the [earlier live login and Greenhouse checks](#ai-editor-integration). We did not use company accounts, change the existing paid plan or enable public hosting.

**Rewrite quality.** At `96b1a00` all 59 backend checks passed. The [bilingual trial](AI-RESEARCH.md#bilingual-rewrite-checks) used the same twelve fictional inputs three times during revision. The final round showed four English and two Indonesian edits for review. Six were withheld, including a valid paraphrase. The Worker now sends the reviewed bullet and up to six shared words to the model. The optional requirement goes to the Worker for validation and word selection. Checks can still miss factual changes. Editing privately remains available when a generation fails.

**Interface checks.** The [homepage](../../tests/home-ai.spec.ts), [account](../../tests/ai-account.spec.ts) and [copy](../../tests/ai-tailor-copy.spec.ts) tests use simulated external services. They cover mobile layouts, keyboard use, sign-in interruption, shared attempts, redaction, consent, approval, cancellation, competing revisions and text read from an actual PDF. A touch regression exposed clipping of the example name at tablet widths. Keeping the home icon in place of the full wordmark at intermediate sizes fixed it. A separate Chrome sweep checked the toolbar and example name at 32 widths from 320 to 1,440 CSS pixels, in English and Indonesian, signed out and with a simulated balance. The compact account button retains an accessible name. Storage and backup dialogs now load on demand. Cold Chrome sessions loaded 33,785 gzip bytes of initial JavaScript on the homepage, 49,327 on the dashboard and 44,234 in the example editor. All three fit the 50,000-byte budget.

**Verification.** At `bf78dcd`, `npm run verify` passed formatting, TypeScript, the build and all 770 browser tests. Chrome passed 376, WebKit 197 and Firefox 197. This includes reading order and page breaks for all 82 designs in Chrome. On the usual local ports, the Worker allowed the app’s preflights and refused unsigned quota reads and generation requests on all five routes.

**Performance.** The final `npm run measure` used five isolated Chrome runs at 390 × 844 with a 4× CPU slowdown and throttled network. Median times were 853 ms for home, 985 ms for the dashboard, 613 ms for the example editor and 201 ms to the first field after starting. First and repeat PDF downloads took 1,784 and 351 ms. The 95th percentile of 100 edits was 22.1 ms.

**Remaining work.** Physical devices, new applicant sessions and unseen bilingual examples remain open. The [validation tasks](VALIDATION.md#guided-tailoring-and-sign-in) cover those limits. A deployment, public authentication, paid services and spending decisions are outside this pilot.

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

## Specialized collections

The [brief](../../ULTRA.md#specialized-collections) extends `c22bbe3` to **82 free designs**. The [browsing guide](../GUIDE.md#choose-a-format-for-your-work) links to all six collections. There are 49 single-column and 33 two-column layouts. The 63 profession starts remain a separate way to get started.

- **Discovery.** Seven new compositions each for editorial work, portfolios, academia, executives, international applications and entertainment. Each collection has a direct link, a short explanation and seven original examples. The separate two-page comparison holds the content constant. All 82 comparison images decoded at 794 × 1123 and passed through the correct design IDs in both positions in an isolated Chrome run.
- **Writing.** Fresh starts offer an outline with relevant headings. Inline edits to headings refresh prompts and accessible labels. General interview answers keep general section names. An existing draft retains its sections when changing styles. The picker searches layout information only and builds personal previews as needed. Blank setup uses local guides. The 168 new resume and letter guides decoded in English and Indonesian.
- **Projects.** Seven new portfolio layouts and Canvas Pro support a local image beside a project heading. Oversized headings can flow across pages with the image in its own block. Profile copies require explicit selection of project images. The standard PDF omits the artwork. Existing backups, storage version and draft identifiers are unchanged.
- **Review.** Inspected the [gallery](http://127.0.0.1:5173/#portfolio), original example sheets, setup and chooser in isolated Chrome captures including 1360 and 320 CSS pixel widths. Targeted Firefox and WebKit runs covered switching fields, the keyboard path, localized starts, transferring a project image between designs and downloading a standard copy.

The implementation is in `99fd17a` and regression coverage in `dec2f21`. `npm run verify` passed formatting, strict TypeScript, production build and **614 checks** in series. Chrome ran 324, WebKit 145 and Firefox 145. The [download and print comparison](../../tests/templates.spec.ts) covered all 82 layouts on A4 and US Letter with three lengths each, for 492 combinations. A separate isolated Chrome pass exported one identical fictional application as Standard PDF from every design. Each file had the same text and order on one US Letter page (612 × 792 points), with zero image objects. Each export restored the selected design.

The production startup audit counted **31,551 bytes** of gzip JavaScript on home, **44,189** in the example editor and **49,239** on the empty dashboard. The budget is 50,000 per default route. The editor fetches the full chooser and its descriptions on demand. Vite still flags the large optional PDF code. The scripts and examples remain on the local origin.

`npm run measure` used Chrome 159.0.8154.113 at 390 × 844 CSS pixels, 4× CPU slowdown, 100 ms latency and 500,000 / 125,000 bytes per second down / up. These are browser measurements. The five-run p95 values are the slowest samples.

| Operation | Median | p95 |
|---|---:|---:|
| Home ready | 869 ms | 887 ms |
| Empty dashboard ready | 981 ms | 988 ms |
| Example editor ready | 606 ms | 632 ms |
| Section choice to first field | 191 ms | 204 ms |
| First three-page PDF | 1,815 ms | 1,849 ms |
| Repeat PDF | 380 ms | 402 ms |
| Edit on three pages, 100 insertions | 21.1 ms | 22.5 ms |

Physical-device, screen-reader and applicant checks remain open. The international styles are original designs without official endorsement. No ATS compatibility or hiring results were measured. See the [observation protocol](VALIDATION.md#specialized-collections).

## Creative Collection

The [collection brief](../../ULTRA.md#creative-collection) builds on `c514f98`. Local commits `122e59f`, `b7fd383` and `3cced0c` cover project data, gallery and layout work, and paired outputs.

- **Find a style.** The [gallery](http://127.0.0.1:5173/#templates) has 40 designs, 25 single-column and 15 two-column. [Creative](http://127.0.0.1:5173/#creative) has 18, including ten new designs. Grid view, column filters and comparison work across the collection. The 63 profession starts span 12 fields. The 160 localized guides cover resumes and letters in English and Indonesian. Gallery examples use fictional English content. Studio uses guides or the applicant’s own work.
- **Show work.** Project titles can link to work samples. Canvas Pro can put a local 3∶2 thumbnail next to each project heading. Images stay in editable backups even when hidden by another layout. The career profile copies project images only with explicit selection. [Project tests](../../tests/project-media.spec.ts) cover data validation, round trips, hidden entries, opt-in copies and older drafts. Older builds may reject a backup with the new optional image field.
- **Send a file.** Quick download keeps the current design. **Design → Creative or standard PDF** and the arrow beside **Download PDF** show both choices for a resume or letter. Standard PDF uses Classic with one column and omits pictures, decorative drawings and icons. It keeps the current paper size and page numbering. Reflow can change page breaks. The [export tests](../../tests/creative.spec.ts) check link destinations, hidden text, storage stability, retry, print fallback, a long Indonesian resume at a 320px viewport and separation of letter and resume content.
- **Visual review.** Checked isolated browser captures of the gallery and chooser at desktop and phone widths. Corrected a rule that shrank the previews to icon size. Inspected the ten new designs with the same fictional applicant in downloaded PDFs and checked an image-free standard export from each. The [print comparison](../../tests/templates.spec.ts) exercises 240 combinations across all 40 designs, A4 and US Letter, and three lengths. It compares text, order and page breaks with browser output. It does not certify accessibility or employer screening results.

On the final production build, an isolated Chrome audit measured **25,223 / 43,878 / 48,493 gzip bytes** of initially requested JavaScript on home, the example editor and the dashboard respectively. All three stayed under 50,000 bytes. Verified all 40 comparison images and start links in both positions. The existing large PDF dependency still triggers Vite’s chunk warning and loads on demand.

`npm run measure` used Chrome 159 at 390 × 844 with 4× CPU slowdown, 100 ms latency and a 500,000 bytes/s download limit. In five local runs, medians were 818 ms for the homepage, 939 ms for the empty dashboard, 554 ms for the example editor, 178 ms to the first field after choosing a start, 1,795 ms for the first PDF and 351 ms for a repeat. The 95th percentile of 100 edits was 21.8 ms. These are simulated lab conditions.

The first full run identified two regressions. Restored focus to **Compare a job description** after the deferred Review dialog opens and restored the exact Word command in the bilingual FAQ. The eight focused checks passed after the fixes.

The final `npm run verify` passed formatting, strict TypeScript, production build and **557 automated checks** (277 in the main suite and 140 each in WebKit and Firefox). An additional isolated Chrome run used the same example on US Letter across all 40 templates. Each standard PDF had the same extracted text in the same order, one 612 × 792 point page and no image objects. Each export restored the original template. The separate Canvas Pro link test used an explicitly linked project title.

[Applicant sessions](VALIDATION.md#creative-collection), physical devices, assistive technology sessions, commercial screening tools and physical printing remain untested. No publication or external service was added.

## Template selection and interface consistency

At `574b020`, `7c9484c` and `b86d1c1` the homepage separates **Guide me** and **Continue editing** when a draft exists. Template studio opens with focus on a choice and restores focus to the launcher on return. The [shared controls](DESIGN.md#template-selection) cover select spacing and distinguish a static dialog title from an interactive field.

At that milestone, the gallery and studio grouped the same 30 designs by purpose. Studio keeps the active design while browsing other collections. **Compare designs** uses one [fictional English example](../../ASSETS.md) across all 30 templates. The two images load on demand. A narrow screen shows one sheet at a time. Only the template choice goes into setup. The English and Indonesian controls both lead to the same blank start.

Reviewed desktop and narrow Chrome captures from 320 to 1440 CSS pixels in isolated profiles. Fixed collapsing studio cards, a misleading first result in Technical and a redundant single-item range. The [gallery](../../tests/home-gallery.spec.ts), [returning draft](../../tests/home-returning.spec.ts) and [studio](../../tests/studio.spec.ts) checks cover keyboard return, touch, ordering, sizing, sample isolation and filter combinations.

`npm run measure` used Chrome 159 at 390 × 844, 4× CPU slowdown, 100 ms latency and 500,000 bytes/s download. Five runs gave median times of 837 ms to the homepage including fonts and the front sheet, 952 ms to the empty dashboard, 556 ms to the example editor, 168 ms from choosing the work path to the first field, and 1,789 ms and 352 ms for first and repeat PDF export. The 100 edits took 19.1 ms median and 20.8 ms at p95. The homepage median was 16 ms higher than the previous five-run sample. These are lab results. Physical devices, screen readers and real applicants remain untested in this pass.

`npm run verify` passed formatting, strict TypeScript, the production build and 528 browser checks (258 main, 135 WebKit and 135 Firefox). These included 180 PDF and print comparisons across 30 designs, three lengths and two paper sizes. A separate Chrome check decoded all 30 comparison images at 794 × 1123 pixels in each panel, verified their setup links and found no browser errors or unexpected requests.

Default initial JavaScript measured 24,153 gzip bytes on the homepage, 43,685 in the example editor and 48,302 on the empty dashboard. Compared with the previous [flagship results](#three-flagship-experiences), the homepage added 2,180 bytes. The empty dashboard has 1,698 bytes left under the shared 50,000-byte limit. These totals exclude images, CSS, fonts and optional modules such as the Indonesian editor translations. The build still warns about the on-demand PDF bundle size.

## Bullet rewriting and local review

**20 December 2026 · Local pilot.** The [tracker](AI.md) now includes five signed-in actions. F05 is the only action that accepts resume text. Public hosting, paid inference and a standalone account control remain deferred.

**Rewrite one bullet.** Open the bullet menu, Writing help or a matching example in Review. The [editor](../../src/ai-rewrite.ts) previews the plain text and optional requirement, accepts redactions and requires fresh consent after any change or submission. Only the reviewed fields, language and consent flag go in the request body. This earlier Worker passed both text values to the model. The [current pilot](#guided-tailoring-and-sign-in) restricts the requirement context. The writer compares the original with an editable proposal and chooses whether to use it. Uniquely matched phrases can keep their formatting. Ambiguous formatting or link loss needs separate approval. The phone sheet still offers Done and Cancel. Unapproved proposals are discarded on sign-out or expiry.

**Local tools for guests and signed-in writers**

- **A04 · Smart Fit.** In a job comparison, explicitly watch a requirement and one or more supporting bullets. After closing, exact matching checks the original visible entries. A wording change can trigger a warning even when the meaning survives. Keep the edit or restore a separate marked bullet to a visible entry with space. Clear the checks at any time. Leaving the document discards them.
- **A06 and A08 · Interview practice.** Review a real example privately or work through six fictional order rows, including a duplicate and a quantity mismatch. The hand-written exercise and notes stay in memory, with no claims added or scores saved.
- **A07 · Compare job postings.** Compare two or three distinct postings locally. Check up to eight overlaps using the original wording and one possible example. The rules cover a small bilingual vocabulary, skip passages above 360 characters and can miss or mislabel requirements.

**Live model checks.** Four fictional cases used the Worker’s prompt builder and response validator with Granite on the dedicated Workers Free account. Early trials exposed a dropped spreadsheet detail and overstated responsibility. After revising the bilingual examples and checks, all four final outputs passed. For example, “I was responsible for checking 24 orders every morning and recording changes in a spreadsheet.” became “Checked 24 orders each morning and recorded changes in a spreadsheet.”

| Final fictional example | Elapsed seconds | Neurons |
|---|---:|---:|
| English · daily checks on 24 orders | 1.633 | 0.509 |
| Indonesian · daily checks on 24 orders | 1.342 | 0.725 |
| English · helping with checkout tests | 1.176 | 0.516 |
| Indonesian · answering product questions | 2.155 | 0.651 |

The earlier real login had already consumed its three daily attempts. These were direct model checks, separate from the editor tests with simulated sign-in and responses. The local development server served the editor and the Worker accepted browser preflights and denied unsigned POSTs for all five routes. No personal documents or company credentials were used. The tests cannot establish accuracy or capacity in public use. The writer still needs to check the proposal for omitted details or unsupported claims.

**Verification.** The backend at `0b6a9b8` passed all 43 checks, including consent, authorization, duplicate request IDs, rejection of invalid results and shared quotas. The [rewrite](../../tests/ai-rewrite.spec.ts) and [Smart Fit](../../tests/ai-fit.spec.ts) checks cover the exact payload, edited and canceled requests, losing formatting, undo, pending phone edits, two examples, print and reload. [Postings](../../tests/ai-opportunities.spec.ts) and [practice](../../tests/ai-practice.spec.ts) cover bilingual requirements, duplicates, hidden examples, private notes, corrected answers and page exit.

The final `npm run verify` for `2ad2fa8` passed formatting, type checking, the production build and all 719 browser checks across Chrome (359), WebKit (180) and Firefox (180). The first full run had one WebKit timeout opening Review in Indonesian. The comparison test now waits for the document before using the keyboard. All three posting tests passed ten consecutive times on WebKit before the clean full rerun. Visual checks used isolated Chrome profiles and fictional examples, including a replay of the 24-order suggestion on desktop and a 320 × 590 viewport. Vite still reports large deferred chunks.

**Size and timing.** Separate cold Chrome contexts loaded 31,551 gzip bytes of initial JavaScript on the homepage, 49,825 on the dashboard and 44,778 in the example editor. All remained below 50,000. Five throttled runs at 390 × 844 with a 4× CPU slowdown produced median times of 878 ms for home, 986 ms for the dashboard, 612 ms for the editor and 188 ms to the first field after starting. First and repeat three-page PDFs took 1,816 and 379 ms. The 95th percentile of 100 edits was 24.8 ms. Physical devices, applicant sessions, a live signed-in rewrite and a larger held-out factual review remain open.

## AI editor integration

The initial integration offered [four optional actions](../GUIDE.md#optional-ai-tools) locally in English and Indonesian. The [tracker](AI.md) distinguishes what can be tried today from the remaining applicant studies. Editing, applying a design, creating copies and exporting work without a Worker or an account.

- **F01 · Coaching.** Guide me and Writing help share a choice of eight local prompts and a signed-in request for two questions. Answers stay on the device. In the editor, review a detail before appending it and undo the change in one step.
- **F02 · Tailoring.** My profile and Review accept a pasted posting or a separately requested public Greenhouse lookup. Choose one role or highlight a passage. The local comparison and the AI preview are separate. Generate sends only the reviewed excerpt and language. The Worker resolves quoted lines from the source. The browser suggests possible supporting lines, including a small English–Indonesian vocabulary. My profile previews exclusions and offers an undo before creating a copy.
- **F03 · Letter planning.** A field, task and language produce three questions. A paired resume can provide an on-device reminder. A standalone letter works independently. Only applicant-written text can be appended.
- **F04 · Profession suggestions.** If local search and aliases find no role, ask for up to two section arrangements. The model ranks a task-specific shortlist of existing roles and the browser preserves the chosen design and job title.

**Actual service checks.** On the personal Workers Free account, the isolated [sign-in frame](../../backend/src/sign-in.ts) ran at the local Worker origin after adding it to the personal Google test client. The real Google flow showed the exhausted account’s reset at 07:00 GMT+7. Signing out left the local editor available. A public Greenhouse listing returned 4,779 characters of editable plain text. The preview was dismissed without sending the listing to AI. No live applicant data, company accounts, paid plans or public deployments were used.

**Model checks.** The [earlier coaching run](#coaching-backend) used the signed-in Worker and real inference. With that login’s three attempts already consumed, the other three actions were tested directly against Granite with fictional inputs, using the Worker's request builders and response checks. Browser tests used simulated sign-in and model responses. These samples measure individual calls. They do not establish a daily user capacity or how often the suggestions help an applicant.

| Action | English example, Neurons | Indonesian example, Neurons | Observation |
|---|---:|---:|---|
| Coaching | 0.464 | 0.719 | Two questions |
| Job analysis | 1.944 | 2.482 | Longer samples took 5.4 and 6.4 seconds. Both showed the PDF instructions. |
| Letter plan | 0.786 | 1.208 | Three questions about a service role |
| Profession suggestions | 0.611 | 0.687 | Ranked existing options for order handling |

An early job analysis treated a role heading as a requirement and missed a submission direction. The [validator](../../backend/src/analyze.ts) now skips labeled titles, treats alternatives and negations conservatively and restores explicit submission directions when possible. An early profession prompt produced overly long explanations. The final version returns IDs with reviewed reasons. Labels, suggestions and cross-language matches can still be wrong. The writer decides what to use.

**Browser review.** Isolated Chrome screenshots used fictional content and simulated responses at 350 × 700 and 1200 × 840 CSS pixels. More space for the selects fixed text overlapping the dropdown arrows. None of the four panels caused horizontal scrolling. Two WebKit tests initially rejected an approved detail because a field behind a modal reported that it was temporarily uneditable. The editor now checks the underlying editing mode and original field binding. The focused WebKit rerun passed all ten coaching, comparison and import checks, including expired sign-in with edited text.

**Timing checks.** The keyboard-only application test exhausted its Tab loop while Review still displayed “Opening…”. Waiting for the controls before counting key presses passed five consecutive trials through PDF download. A separate WebKit check for focus after canceling a slow import failed once. All ten isolated repeats passed without changing the import or its test. The cause of that one failure remains unconfirmed.

**Final verification.** The Worker in `fadda63` passed `npm run verify` in `backend/`, including formatting, generated types, strict TypeScript and 37 offline tests. The editor in `56f4c30` passed root `npm run verify` in one clean run. Formatting, strict TypeScript, the production build and **671 browser checks** passed, with 343 in Chrome, 164 in WebKit and 164 in Firefox. Each engine ran all 19 AI workflow checks. The backend and browser suites ran sequentially. No public services are needed for the automated checks.

**Startup.** The default routes loaded 31,551 gzip bytes of JavaScript on home, 49,562 on the empty dashboard and 44,514 in the example editor. All three remain below 50,000 bytes. The optional PDF bundle still triggers Vite’s size warning. In `npm run measure`, five throttled Chrome samples had median times of 888 ms on home, 1,000 ms on the dashboard, 612 ms in the example editor, 186 ms to edit the first field, 1,802 ms for the first PDF and 369 ms for a repeat PDF. The median across 100 edits was 20.5 ms. These are desktop simulations.

**Earlier limits.** This version reserved at most three attempts per verified Google account and 800 total per UTC day. A rejected answer or timeout could consume an attempt. The [current credit policy](#rewrite-quality-and-credits) supersedes these limits. The ledger runs on this machine. Sign-in and AI are restricted to local development. Real account switching, incognito, physical devices, public load and the [held-out accuracy comparison](AI-RESEARCH.md#how-to-decide) remain unverified. Applicant sessions and launch decisions remain open.

## Coaching backend

The initial [optional Worker](../../backend/README.md) at `df5d611` used its own package and lockfile. That version verified a Google ID token per request, read the remaining allowance and accepted a catalog topic, setting and language for two follow-up questions. The same SQLite Durable Object now limits all five actions together.

**Live sign-in and inference.** A temporary local page at the approved development origin used Google Sign-In and the [local Worker](../../backend/README.md#local-worker-with-real-ai) on a separate Workers Free account. A guest quota read returned 401. Sign-in returned three attempts. A deliberate English request returned two questions and left two attempts. Repeating its ID returned 409 with two left. An Indonesian request left one. Restarting the Worker and signing in again still showed one. The third request returned two complete Indonesian questions and zero remaining. A new fourth request returned 429 with `account_limit`. The test page was removed. No editor data was read, no documents were sent and no public route was deployed.

**Provider behavior.** Granite returned chat completion choices where the generated types described a text response. Some early outputs contained a single question, trailing punctuation or a clipped Indonesian word. The Worker now requests two language-specific openings through JSON Schema and checks both complete questions locally. The output length check happens after generation. The same checks apply to both response formats.

**Measured examples.** A separate local Worker run used a fictional signed test identity and the real AI binding. The final English orders example used 97 input tokens and 31 output tokens (0.464 Neurons). Indonesian class teamwork used 137 input and 50 output tokens (0.719 Neurons). Usage varies with the length of each response. Earlier runs included generic or hypothetical questions. Compare against reviewed local prompts before enabling the feature.

**Regression checks.** In `backend/`, `npm run verify` passed formatting, generated Worker types, strict TypeScript and 28 offline tests on Node 22.24.0. They include all 80 catalog combinations, both provider formats, a simulated launcher with unrelated environment credentials, concurrent duplicate requests, account exhaustion, three accounts competing for the final shared slot and failure handling. The root `npm run verify` passed formatting, TypeScript, production build and 614 browser checks (324 main, 145 WebKit and 145 Firefox) in an isolated copy of `35e283c`. The scratch Playwright port was 14180. The existing PDF bundle size warning remains. No editor or frontend dependencies changed.

**At that milestone.** The ledger ran locally. Multi-tab logout and the [input decision](AI.md#hosted-services-and-decisions) were still open. A signed token stays valid until expiry or the one-hour age limit. Client code must discard it on sign-out. No provider credentials belong in this repository.

## Guest flow audit

The [journey audit](AI-FLOWS.md) maps the guest experience and four proposed additions in the [tracker](AI.md). Every live AI action requires sign-in. The local pilot uses Google and three daily attempts. Public input permissions and rollout remain open. This earlier review changed documentation only.

In an isolated Chrome walkthrough of the working build, an English desktop session took a fictional stall helper from Guide me through writing help, job comparison, a tailored copy and a matching letter. **Keep only matches** kept cash handling and omitted the WhatsApp orders example. Restoring all items and returning from design selection preserved the comparison. Creating the copy left the source unchanged. PDF text extraction confirmed the resume and letter content. Canceling import and returning from the studio created no extra drafts. The walkthrough detected no external requests or job marker in checked storage snapshots or PDFs.

A separate Indonesian touch session at 360 × 720 exercised the guided questions, suggested wording, preview and cancellation without creating a draft. These were browser checks with fictional data. Physical phones, real applicants and live sign-in interruptions remain untested.

Documentation checks covered 26 unique tracker IDs, 42 local links, table consistency and four capacity calculations. To isolate concurrent interface work, `npm run verify` ran on a clean copy of `574b020`. Formatting, TypeScript, the production build and 513 browser checks passed (253 main, 130 WebKit and 130 Firefox). Vite warned that Node 22.9.0 falls below its supported 22.12+ range for Node 22.

## AI Tailor research

At `da31ca4`, the [proposal tracker](AI.md) and [research notes](AI-RESEARCH.md) recorded eight feature candidates and separate decisions about hosting, account limits and sustainability. The ten fictional word comparisons produced the same results at `9bca94a` and `6242ae4`. The matcher recognizes literal terms even in negated statements and can miss related English and Indonesian phrases. These examples establish a baseline for testing applicant-confirmed evidence.

This is documentation only. Checks covered 22 unique tracker IDs, local links, table structure and four capacity calculations. `npm run verify` passed formatting, strict TypeScript, production build and 510 browser checks (252 main, 129 WebKit and 129 Firefox). Cloudflare capacity figures are estimates. No model calls, real applicant sessions, account integration, charges or changes to data handling took place.

## Three flagship experiences

The [brief](../../ULTRA.md#three-flagship-experiences) began at `35155c5`. The integrated build is `6242ae4`. [Local entry points and instructions](../GUIDE.md#three-ways-to-get-started) cover English and Indonesian.

| Path | Implementation | Boundary |
|---|---|---|
| Guide me | `bb02465` asks about a goal, informal or paid experience, projects, volunteering, education, skills and contact details. The live preview follows edits. The applicant can compare wording, revisit facts and approve the finished page. | Rules combine the applicant’s own details. Setting, scope and results can prompt different follow-ups. No model, posting or service is needed. Wording can miss nuance. An unfinished interview is discarded when closed. |
| Template studio | `9bca94a` and `bb02465` bring the catalog to 30 designs, with 19 single-column and 11 two-column layouts. Each has English and Indonesian resume and letter guides. The 53 professions cover 12 fields with suggested headings, writing questions and an initial design. | Choosing a profession starts a new document. Styling existing work preserves its text, hidden sections and order. The enlarged first page approximates the layout. The editor calculates actual page breaks. |
| My profile | `fa9f231` uses a local reference to a regular resume. Choose jobs, achievements and individual skills, review shared phrases with a posting, try another design and optionally start a fresh matching letter. | Shared terms can miss synonyms. Job text stays in memory. Existing hidden content, previous letters, tags and history stay out of the new copy. The letter starts with a subject and recipient when supplied. |
| Connections | `6242ae4` links all three tools from home and the dashboard. The setup dialog offers guidance and the studio. Profession choices follow the applicant into writing help. | Only catalog identifiers travel in example links. No personal details are placed in a URL. Blank creation, import, existing drafts and standalone letters remain available. |

**Storage and recovery**

The existing metadata store holds the source ID. Choosing it leaves the document revision and backup format unchanged. Creating an application compares both the ID and the source revision inside the write transaction. An edit, switch or removal in another tab blocks a stale copy. An approved new profile that cannot be linked follows normal new-document recovery. Moving the source to Trash unlinks it. Restoring from Trash or a portable backup requires choosing the source again. Clearing the device also checks for intervening profile changes. People with access to this browser profile can read saved drafts.

**Browser review**

Isolated fictional sessions exercised the dashboard, new-document setup, profession filtering, live page, enlarged view, personal styling, guided answers, optional wording and selecting content for another job. Screenshot review included 320, 360, 820 and 1360 CSS pixel widths. The review identified clipped controls on compact setup, an obscured font label and loss of studio selections on Back. The fixes shorten labels, reserve picker space and keep the studio state. Automated regressions also cover corrected facts, a shared example city, a real second browser tab, mobile editing, stale sources and the final PDF text. All 18 additional gallery examples rendered as one page apiece.

**Performance of the three paths**

`npm run measure` used isolated Chrome 159 with a 390 × 844 touch viewport, 4× CPU throttling, 100 ms latency and 500,000 bytes/s download. Each navigation and export uses five samples. Editing uses 100 changes. With five samples the reported p95 is the slowest. The expanded studio preview received one more adjustment after this timing run. Default startup does not open that preview.

| Task | Previous median | Current median | Current p95 |
|---|---:|---:|---:|
| Homepage | 773 ms | 821 ms | 826 ms |
| Empty dashboard | 937 ms | 933 ms | 936 ms |
| Example editor | 533 ms | 550 ms | 568 ms |
| Section choice to first phone field | 179 ms | 172 ms | 176 ms |
| First three-page PDF | 1,788 ms | 1,792 ms | 1,804 ms |
| Repeat PDF | 345 ms | 350 ms | 358 ms |
| Edit and paginate | 20.1 ms | 19.8 ms | 21.0 ms |

Default gzip JavaScript in the verification build totals 21,973 bytes for home, 43,636 bytes for the example editor and 48,253 bytes for the empty dashboard. This includes the shared modules on each path. The empty dashboard has 1,747 bytes of headroom. PDF generation, optional tools, the editor’s Indonesian language pack and populated personal previews add separate downloads. A session with those features can exceed the default budget. The large PDF bundle warning remains. Homepage and example editor median loads increased by 48 ms and 17 ms respectively in these lab samples.

**Verification of the three paths**

`npm run verify` passed formatting, type checking, production build and 510 browser tests. Chromium passed 252, WebKit 129 and Firefox 129. Chromium compared PDF downloads with browser print output across 180 combinations of 30 designs, two paper sizes and three resume lengths. The measurements above came from a separate `npm run measure` run.

An additional isolated Chrome walkthrough used a family food stall as a first job. It found zero saved drafts before approval, then created independent cashier and stock assistant applications with different skills, layouts and matching letter recipients. Editing the copies preserved the source and the other application. A marker from the job description stayed out of browser storage. The default pages loaded the script totals above. The walkthrough detected no external requests or page errors.

The same one-off script exported 60 short standalone letters across all 30 designs and both paper sizes. The first run timed out waiting six seconds for the fifth download. With a ten-second wait and diagnostics, two full reruns passed without application changes. The final pass checked one page per file, both dimensions, extracted applicant and body text and text bounds. The cause of the first timeout is unconfirmed.

The [applicant tasks](VALIDATION.md#three-flagship-experiences) still need people and physical devices. No participant sessions, physical phones, assistive technology or physical printing are claimed.

## Shared interface design

The [six-step brief](../../ULTRA.md#interface-redesign) and [interface guide](DESIGN.md) cover this local revision. The UI uses existing CSS, TypeScript, local fonts and icons. There is no new runtime dependency, storage migration or file format change.

| Area | Result |
|---|---|
| Foundation and controls | `8a18dae` provides shared spacing, type, elevation, focus, motion and control states. CSS enhances native single-choice popups for fine pointers on supported browsers. Touch and unsupported browsers keep the platform picker. |
| My documents | `ea3f29b` separates the active and hovered views. Setup, template guides, document and letter actions, filters, backups and Trash share the same controls. The tag and sort fields stack through 380px so both Indonesian labels fit. |
| Editing | `8a18dae` groups the navigation by visible column, keeps the action buttons within their own headings and moves entry and bullet actions to the outer margin. The same section ID follows a drag, keyboard move or undo. Interrupting a drag releases the handle. Preview, print and file generation remain separate from screen controls. |
| Homepage | `ba73c1c` updates the header, tour, examples, actions, previews, language control and closing sections. Escape dismisses the open picker before its surrounding menu or editor panel. |
| Review | `e9e2770` adds cross-browser checks for grouping, drag cancellation, long names, keyboard sorting, picker dismissal and editing controls. An independent agent reviewed desktop and phone-sized captures of the implemented design. A second agent reviewed drag cancellation, focus and print isolation. |

The first full run detected that the editor wordmark fetched DM Sans before the applicant selected a template that uses it. `60a72e1` keeps the editor wordmark on the existing interface font. The original no-early-font assertions remain in place.

**Browser evidence**

Screenshots used isolated profiles and fictional documents. Chrome and WebKit rendered the styled sort popup. Firefox retained its native popup, which the headless screenshot did not capture. Its keyboard path was tested with typeahead. The checks include the five originally reported layout problems, all twelve designs and English and Indonesian labels.

**Performance**

At `60a72e1`, `npm run measure` used Chrome 159 at 390 × 844 with touch emulation, 4× CPU throttling, 100 ms latency and 500,000 bytes/s down. Each entry started in a cold browser context. The earlier figures come from the [previous editor run](#editing-on-the-page). These timings include only local lab observations.

| Task | Previous median | Current median | Current p95 |
|---|---:|---:|---:|
| Homepage | 777 ms | 773 ms | 783 ms |
| Empty dashboard with fonts and artwork | 942 ms | 937 ms | 942 ms |
| Example editor | 532 ms | 533 ms | 540 ms |
| Starting sections to first phone field | 141 ms | 179 ms | 188 ms |
| First three-page PDF | 1,799 ms | 1,788 ms | 1,799 ms |
| Repeat PDF | 342 ms | 345 ms | 358 ms |
| Edit and paginate | 20.3 ms | 20.1 ms | 21.6 ms |

Editing used 100 changes. Each other row uses five samples, so p95 is the slowest observation. The tap to first field was 38 ms slower at the median. Monitor this path on a phone with a software keyboard. The five-run differences do not establish a speedup.

| Default initial JavaScript | Before, gzip bytes | After, gzip bytes |
|---|---:|---:|
| Homepage | 20,372 | 20,452 |
| Example editor | 42,065 | 42,316 |
| Empty dashboard | 46,379 | 46,707 |

Totals include the shared catalog. The dashboard has 3,293 bytes left under the default 50,000-byte budget. HTML, CSS and fonts are separate. Personal previews add 1,743 gzip bytes. The Indonesian translation module adds 21,751 bytes when selected or restored, so a returning Indonesian session can exceed the default budget. Large PDF chunks still generate a build warning and load on demand.

**Verification**

At `60a72e1`, `npm run measure` and `npm run verify` passed sequentially. The three targeted personalization tests passed with the original font request check. The full run passed formatting, strict TypeScript, a production build and **444 browser checks** (218 Chrome, 113 WebKit and 113 Firefox). Coverage includes the existing import, migration, storage recovery, PDF text order, print, Word and backup checks. The final editor sweep measured 28 widths from 320 through 1600 CSS pixels in each language across editing, Design, download options, a letter and the example. None of the 280 combinations flagged overflow in the measured controls with a two-pixel tolerance.

See the [interface checks](VALIDATION.md#interface-checks) for the remaining hands-on review. Physical devices, assistive technology and real applicant sessions remain unverified. Publishing, SEO, marketing, donations and outreach remain deferred.

## Editing on the page

The [signed-in review and scope](EDITOR.md) describe the competitor controls inspected, without recording personal documents or inferring results from unavailable services. The [editor journeys](JOURNEYS.md#editing-on-the-page) map the changes to regression tests.

| Area | Implementation and limits |
|---|---|
| Workspace | `68e527c` adds direct design controls, a wide-screen area for writing and managing drafts and a **Tools** tab in smaller windows. Phones get **Edit details** and **Templates**. A matching letter explains which changes it shares and stays open when the pair is copied. |
| Editing | The design thumbnail and font sample follow the writer’s edits. Four font and color presets and three spacing presets work with manual changes and undo. Bullets keep emphasis and links when moved or duplicated. Section moves respect the current column. A deleted entry cannot redirect a saved passage into its neighbor. |
| Output | `cd3fc6f` adds optional page numbers, selectable in PDF, printed below the text and represented by page fields in Word. **Hide photo** affects both parts of a matching pair. The image remains in the draft and editable JSON backup. The optional settings are validated without changing IndexedDB v2. Older builds can reject JSON containing the new fields. |
| File choices | The arrow next to PDF offers a file name for PDF, Word or plain text. Only the active document’s visible words go into the TXT file. It omits formatting, page numbers and link destinations. Backups and printing are separate choices. `95593c1` preserves the chosen name on retry or fallback and keeps replacement photos hidden when the original was hidden. |

**Local review.** Used isolated browser profiles with fictional applicants. Reviewed desktop and phone-sized screenshots and swept 28 widths from 320 to 1600 CSS pixels across five states (editing, Design, file options, a letter and the example) and both languages. The 280 combinations produced no remaining toolbar or button overflow flags in the measured controls with a two-pixel tolerance. This review led to the laptop Tools tab, a single-line Indonesian page count and a larger phone Review target. A keyboard test exposed a disabled menu after Word export. The fix restores both download buttons. The tests now also exercise simulated failures during file saving, a copied letter that stays open and a hidden photo replacement.

**Performance.** At `95593c1`, `npm run measure` used Chrome 159 with a 390 × 844 touch viewport, 4× CPU throttling, 100 ms latency and 500,000 bytes/s down. Five samples per action, except for typing, gave these local results.

| Action | Median | p95 |
|---|---:|---:|
| Homepage | 777 ms | 791 ms |
| Empty dashboard with fonts and artwork | 942 ms | 946 ms |
| Example editor | 532 ms | 541 ms |
| Starting sections to first phone input | 141 ms | 161 ms |
| First three-page PDF | 1,799 ms | 1,815 ms |
| Repeat PDF | 342 ms | 347 ms |
| Edit and paginate, 100 edits | 20.3 ms | 22 ms |

`8e09397` moves the editor’s icon paths into an inert HTML template and defers file parsing until selection. The default editor and catalog total 42,065 gzip bytes of JavaScript. The cold English dashboard adds 4,314 for a total of 46,379 against the 50,000-byte budget. These are script sizes, excluding HTML, styles and fonts. Personal thumbnails load 1,743 additional gzip bytes. The separate Indonesian language pack adds 21,747 when selected, including when restored from a prior visit.

**Verification.** At `95593c1`, `npm run measure` and `npm run verify` passed sequentially. Verification covered formatting, strict TypeScript, the production build and **417 browser checks** (209 Chrome, 104 WebKit and 104 Firefox). The build still reports large deferred PDF chunks. An earlier run identified a test that navigated away from the letter after making a copy. It now asserts that the letter remains open with all 86 lines before editing the copy and checking both documents in the backup. Separate targeted Chrome checks passed for the hidden photo, long matching letter and retry paths. The retry check also passed in WebKit and Firefox.

These are local browser measurements. Physical phone keyboards, screen readers, human applicant sessions and employer screening systems remain unverified. The [editor observation guide](VALIDATION.md#editor-observation-guide) describes the remaining usability work. No competitor file was uploaded or downloaded and no public service was deployed.

## My documents and cover letters

The [signed-in walkthrough and plan](DOCUMENTS.md) record the controls observed and what stayed untested. Changes are local. The dashboard and editor share the [development origin](http://127.0.0.1:5173/dashboard/). The homepage links directly to the [letter view](http://127.0.0.1:5173/dashboard/?letters).

| Area | Implementation and limits |
|---|---|
| Layouts | `4a7b15c` adds 48 guides for twelve resume designs, their matching letters and two languages. The dashboard offers one- and two-column filters and an enlarged view. With text, `75df93d` renders local first-page thumbnails for the design picker and personal cards. These are approximations. Use the editor preview to check pagination and the exported PDF for final output. |
| Letters | Start independently without creating a resume. A matching letter shares details, photo and design with one resume. A separate copy retains the letter, profile and styling and excludes resume sections. Back and Forward preserve the active document type and check the live draft. |
| Find and reuse work | The **All** view groups each matching pair. The **Cover letters** view includes matching and independent letters. Search by title, name, role, subject or tag. Filter by tag and sort by date or title. `0aaa38b` adds seven Saved content categories with search, copy, deliberate insertion, undo and stale deletion protection. Existing uncategorized entries remain under Achievements. |
| Storage | `846694f` preserves the v2 database and reads previous backups. Optional `kind` and `tags` are validated and travel with copies and JSON. Older builds can reject those new fields. Back up with the current build. Saved content and version history remain local and separate from document backups. |
| Interaction | Freelancer puts projects first. Matching letters explain shared changes on narrow screens. Changes to the current typeface also update a name sample. `3f54815` defers writing examples until requested. |

**Local review.** Reviewed Chromium screenshots from the homepage through both types of letters, personal documents, tags, Saved content and the design picker. A width sweep of 114 combinations across two languages and three collection sizes found no page overflow or clipped buttons at 19 widths from 320 to 1440 CSS pixels. Further visual review caught a small letter illustration overlapping the instructions on a phone. The corrected layout has a regression check at five narrow widths. The setup checks require all four section choices and both file controls to fit at 320 × 590 in English and Indonesian. A blocked clipboard in Firefox exposed trouble leaving the selected passage on touch. The fallback now selects a read-only text field. Three targeted runs per engine passed in Firefox and WebKit.

**Performance.** At `75df93d`, `npm run measure` used Chrome 159, a 390 × 844 touch viewport, 4× CPU throttling, 100 ms network latency and 500,000 bytes/s down. Five samples gave the following timings. The cold dashboard's initial scripts total 47,617 gzip bytes against the 50,000-byte budget.

| Action | Median | p95 |
|---|---:|---:|
| Homepage | 788 ms | 790 ms |
| Empty dashboard with fonts and artwork | 943 ms | 953 ms |
| Example editor | 524 ms | 527 ms |
| Starting sections to first phone input | 139 ms | 149 ms |
| First PDF | 1,775 ms | 1,793 ms |
| Repeat PDF | 337 ms | 353 ms |
| Edit and paginate, 100 edits | 20.4 ms | 22.1 ms |

**Verification.** At `a61ab16`, `npm run verify` passed formatting, type checking, the production build and all 381 browser checks (195 Chrome, 93 WebKit and 93 Firefox). The new journeys include reading standalone letter text from PDF and Word exports, preserving the original when copying a matching letter and recovering a letter after a failed save. An earlier run found a 78-pixel difference in a short-screen scroll check. The test now waits for the paper to fit the resized workspace before recording the starting position. Eight isolated repeats passed with the same five-pixel tolerance.

These are local browser measurements. Real applicant sessions, physical phones, hardware keyboards on those devices, screen readers and employer screening systems remain unverified. See the [observation guide](VALIDATION.md#dashboard-observation-guide) and the [journey checks](JOURNEYS.md#document-and-letter-review).

## Personal dashboard

The following results describe the previous dashboard before the My documents update.

[My resumes](http://127.0.0.1:5173/dashboard/) connects the homepage and editor on the existing local origin. The [research](RESEARCH.md#dashboard-follow-up) and [UI/UX journey review](JOURNEYS.md) in `541956c` cover thirteen goals from exploration through recovery. Implementation and regression tests are in `4113cc0` with the Firefox export fix in `89f02ad`. The IndexedDB version, portable backup format and Phase 1 fixtures are unchanged.

| Applicant goal | What changed |
|---|---|
| Start with my own details | Choose a blank layout, bring a PDF or DOCX, or restore a backup. All twelve layouts use original anonymous outlines in setup, design controls and empty trials. Canceling setup leaves no draft. Public examples remain in the homepage tour. The editor demo requires a deliberate choice. |
| Return to work | My resumes is always available from home. Continue editing appears for personal work without revealing the applicant’s name on the homepage. A single resume has a prominent Open resume button. With multiple resumes, search by title, name or job and sort by title or edit time. |
| Apply again | Open a document’s paired letter directly. More groups rename, tailoring a copy, editable backup and moving to Trash. Restore from Trash or confirm permanent deletion separately. Existing saved examples remain available with a label. |
| Keep work safe | The editor finishes pending saves before switching. Back and Forward look up live drafts using an internal key outside the URL. The dashboard checks for changes when revisited. Conflicting actions require review. Storage failure and unreadable data get explicit recovery paths. |

**Visual and interaction review.** Reviewed wide and narrow Chrome captures of setup, the editor and the dashboard. The UI/UX review led to fewer controls for one document, a visible Open resume action and separate cover letter access. A separate Chrome sweep checked the empty, single and multiple states in both languages at 19 widths from 320 to 1440 CSS pixels. All 114 combinations, including long names and 80-character titles, fit without page overflow or clipped button text. The template row scrolls horizontally. A 33-second scripted Chrome recording shows blank creation, entering fictional details, naming an application, tailoring a copy, changing its design and searching the two saved resumes.

**Issues found during verification.** Two keyboard tests treated the hidden example banner as evidence that setup had finished. They now wait for focus in the name field. Both passed twice in focused reruns. A Firefox download from the Bold homepage choice exposed duplicate registrations of DM Sans 700. One face remained unloaded, so the PDF check correctly stopped export. Reusing the editor’s font registration fixed the check. The first-application test downloaded and read back the PDF in three consecutive Firefox runs.

**Final verification.** At `89f02ad`, `npm run measure` and `npm run verify` passed in sequence. Verification covered formatting, TypeScript, the production build and **338 browser test executions**. Chrome passed 180, WebKit 79 and Firefox 79. All three engines covered eight dashboard scenarios, including keyboard navigation, touch, stale saves and permanent deletion after another tab restored a draft. The [performance sample](#performance) measured a 948 ms median cold start for My resumes and 158 ms from choosing sections to the phone input appearing.

**Limits.** These checks use isolated profiles and fictional documents. Drafts remain in this browser. Moving devices requires an editable backup. See the [dashboard observation guide](VALIDATION.md#dashboard-observation-guide) for outstanding applicant, assistive technology and physical device checks.

## Phase five · Local homepage

The [brief](../../ULTRA.md#phase-five-development-brief) and [roadmap](../../ROADMAP.md#phase-five--homepage-and-visual-identity) started at `0ecbf23` with planning commit `059fbd8`. Implementation `87b42ab` connects [the homepage](http://127.0.0.1:5173/) and [the editor](http://127.0.0.1:5173/editor/). The browser workflows are in `cd2adcc`. Both pages keep the original origin. No schema or draft conversion was required.

### Homepage navigation, value and examples

In `304220f`, the homepage shows what is free, what a resume builder handles for the applicant and how a finished resume can look in their field. The editor, shared template catalog, storage and file generators are unchanged. The owner’s screenshots informed the information hierarchy. All new illustrations and examples are original.

| Area | What to check |
|---|---|
| Navigation and templates | A floating header links to templates, examples, the comparison and pricing. Features and Help open with keyboard or touch. Test Escape, outside clicks, switching menus on a phone, language and returning to a saved draft. |
| Why ResumeSuper | Compare the same two bakery jobs before and after formatting. Switch to the illustrative PDF text view and find **Test PDF text order** in the editor’s Review menu. The example explains selectable text and ordering. It does not use a third-party applicant tracking system, predict screening or load the PDF reader. |
| Tool directory | Eight illustrated links lead to the design, writing, fit, review, job comparison, copy, backup and file format examples. |
| Examples | Use the nine field and career-stage choices, enlarge the selected resume, and close the preview with focus restored. Keep gallery filters and personal data intact. Switch languages and start a blank Ledger resume from Finance. The writing tips and controls are bilingual. The full-page gallery artwork is in English. |
| Free offer | Show a total of $0 or Rp0 for all twelve designs, extra pages, copies, cover letters and downloads. Explain PDF and editable Word separately. |
| Help and project | Ten app questions fit in two columns. Phones show five questions first with a button for the other five. The footer links to usable features and third-party credits. Repository and license details are explicitly pending. |

**Review and fixes.** The comparison, feature illustrations and industry browser were developed separately. QA flagged a tap that could move off its target when the feature menu collapsed. The integrated menu waits until the tap finishes. In a 320 × 590 WebKit check, about 86% of the first template was visible when tabbing into the gallery. The gallery now checks placement on the next animation frame and reserves space for the focus ring. Five repeats each in WebKit and Firefox passed for all 24 gallery controls. Chrome passed the same flow.

**Visual checks.** Reviewed wide and narrow Chrome captures and the recorded 1440 × 900 walkthrough. The final recording included the header, template filters, comparison, example editor, illustrated shortcuts, industry previews, free offer, FAQ and footer. It recorded no backward scroll jumps over four pixels and no animations still running at the end. A separate layout check covered 45 widths from 320 to 1440 CSS pixels in English and Indonesian, including both header actions. The checked content fit without page overflow or overlapping controls. The gallery remains horizontally scrollable by design.

**Verification.** At `304220f`, `npm run measure` and `npm run verify` passed in sequence. The latter checked formatting, strict TypeScript, the production build and **314 browser test executions**. Chrome passed 172 cases, WebKit 71 and Firefox 71. Each engine ran 38 homepage cases. The Chrome suite included 72 PDF and print comparisons. The [performance sample](#performance) measured 790 ms median homepage readiness and 20,379 gzip bytes of initial JavaScript.

**Limits.** These are isolated browser checks with fictional applications. Applicant sessions, physical devices, real screen readers, native Safari and Edge, fluent Indonesian review and publication remain open. The [observation guide](VALIDATION.md#homepage-observation-guide) includes the new comparisons, industry choices, pricing and project status.

### Thirteen-section homepage

The tour began in `134152b`. After the owner found the activity log and application names confusing, `fb7012b` replaced them with two visible resumes. The download section now answers which file to send. The homepage offers an inline practice preview and never downloads a fictional application. The measurement script waits for the new preview control. The editor, template catalog, file generators for personal resumes and storage are unchanged.

**First impression.** The owner found the template names and a single sentence about a transit map confusing on arrival. The first screen now shows what the visitor can make, what it costs and where to start. Modern, Bold and Simple bring Olivia, Nico and Maya to the front of the stack. Choosing a style sets the starting design in both invitations to create a resume. Writing advice accompanies the editable line under How it works. The gallery retains all twelve named designs.

**Motion.** The example changes every six seconds while the stack is mostly visible. Hovering over a sheet or the start actions suspends the timer. Choosing a style or focusing the controls by keyboard pauses it until the visitor selects Play. Background waves follow native scrolling and settle when scrolling stops. Reduced motion disables rotation and decorative animation. A recording exposed a jump when switching the practice page to preview. Removing the input reduced the page height and scrolled the page back 58 CSS pixels on desktop and 91 at phone widths. In `abd74c5`, edit and preview share the same space. The inactive controls are hidden and inert. Repeated toggles at 320, 390 and 1440 pixels kept the button and scroll position steady. The final 1440 × 900 Chrome recording had no backward jumps over four pixels or running animations at the end.

| Walkthrough | Engineering checks |
|---|---|
| Choose a style and practice | Enlarge the front page, choose Bold by keyboard, start with Signal and extract the applicant’s own text from the PDF. Filter the gallery, edit Jamie’s volunteer experience, preview it and resume editing. Check that language changes preserve practice edits, leaving clears them and no download starts. |
| Design and writing | Try four typefaces, twelve colors and one or two columns on Amina’s application. Change the language with choices intact. Compare draft and revised lines for five kinds of work. |
| Fit and review | Move Ravi’s skills from a second sheet and undo. Check the original text, page count and position in the production build. Remove a repeated line from Maya’s resume, check again and reset without losing keyboard focus. |
| Applications | Compare two job postings and view Olivia’s matching resume and cover letter. Compare Alex’s original with a café application showing Barista first and a retail application showing Cashier first. The original always starts with Tutor. The examples leave draft storage unchanged. |
| Privacy, file formats and app help | Check the transfer instructions, PDF and Word guidance and absence of sample downloads. Expand and collapse all nine answers by keyboard in both languages. Verify the destinations for import, saved resumes and backup restore. The help covers changing designs, reusing a line, recovering an earlier version and exporting the visitor’s own resume. |

**Review and fixes.** UI/UX reviewed desktop and phone captures. Frontend built the design controls, template engineering handled page fit, storage engineering kept the library demonstration isolated, and QA covered keyboard and browser interactions. The lead integrated the tour and checked the production build in English and Indonesian at 32 widths from 320 to 1440 CSS pixels. The final sweep found no horizontal overflow or overlaps in the checked controls and illustrations. Separating the horizontal and vertical movements kept the skills block on the right sheet after CSS minification. The app help uses the labels found in the editor. The actual download controls remain in the editor.

**Loading.** The first build of the tour measured 1,162 ms to readiness. The browser fetched fonts for later examples while the main text waited. In `363741f`, the homepage preloads Inter and requests the sample typefaces as the visitor approaches the tour. A quoted family name lets Source Serif 4 render correctly on Amina’s page. The [lab sample](#performance) measured 738 ms at `abd74c5`. The earlier homepage took 623 ms.

**Verification.** At `abd74c5`, `npm run measure` and `npm run verify` passed in sequence. Verification checked formatting, strict TypeScript, the production build and **299 browser test executions**. Chrome passed 167 cases. Playwright WebKit and Firefox passed 66 each. Each engine exercised 33 homepage cases, including keyboard access, phone-sized touch, reduced motion, bilingual guidance, preview without downloading, personal draft privacy and clean starts. Chrome compared PDF and print in 72 combinations of twelve templates, two paper sizes and three lengths.

**Limits.** All applications were fictional. The [observation guide](VALIDATION.md#homepage-observation-guide) includes the style switcher, waves, separate copies and file choices. Real applicants, physical phones, screen readers, native Safari and Edge, Microsoft Word and fluent Indonesian review remain untested. No public deployment or outreach took place.

### Earlier homepage at `db73bb5`

**Design review.** The initial review compared centered and split layouts. The first draft used a tilted mockup and decorative elements. The revised page anchors the introduction on an upright example and a working template chooser. The featured writing sample changes with the chosen design. The primary action and final invitation start the same template.

**Scope.** The earlier template work in `0b7d466` added Folio, Signal, Ledger, Atlas and Journal to the original seven layouts. The owner then asked us to focus exclusively on how the homepage shows existing tools. The revised presentation and tests in `db73bb5` leave the editor, shared catalog, storage and file generation unchanged. A second review of [Novorésumé](https://novoresume.com/) informed the choice to pair short explanations with product examples. The artwork, content and motion are original.

| Path | Engineering evidence |
|---|---|
| First application | Switch the featured design by keyboard, enlarge the example, start a blank Graduate resume, enter education and project details, then extract the finished PDF. Check reading order and absence of fictional example details. Start all twelve designs independently. Use the four gallery filters, page the results and cycle through the filtered selection in the preview dialog. |
| Import and return | Review and cancel fictional PDF and Word imports, then save corrected versions separately and reopen the original. Check root bookmarks, a legacy draft, blocked storage, Trash, a second start and a library backup. The homepage checks for a live draft in a read-only transaction. No saved name or portrait appears in the page. |
| How it works | Change the layout and edit one sample bullet. Try a suggested rewrite, undo, switch languages and leave the page. The sample never becomes a saved draft. The one-page example PDF includes the practice line. Tests cover accented words, long unbroken text, unsupported characters, retry and Indonesian output. |
| Feature illustrations | Show terms found and missing in a job comparison, a highlighted duplicate and three separate applications. Preview the matching letter and resume, switch documents by keyboard, zoom, close and check focus return. Use fictional content throughout. |
| Navigation | Firefox initially displayed only 89% of the first template button on keyboard focus at 320 pixels. Account for the sticky header and both axes of the gallery. Repeat all 24 preview and start controls with keyboard input. Check the skip link, menu dismissal and Indonesian handoff. |
| Visual review | Inspect Chrome renders on desktop and phone-sized viewports. Move the writing sample clear of the template controls on tablets and keep the pages inside the envelope. A layout sweep across 25 widths from 320 to 1440 in both languages found no page overflow or overlap with the chooser. |
| Motion | Capture the homepage in Chrome at 1440 × 900. Check writing highlights, the repeated line, paper reveal and final spread. Animations settled with none running at rest. Check the static examples with reduced motion at 320 pixels. |

The frontend, storage and PDF specialists implemented the practice editor, return detection and sample download. Independent QA covered keyboard access and narrow layouts. The product lead integrated these modules, updated editor entry points, reviewed rendered pages and owns the final checks.

**Verification.** At `db73bb5`, `npm run measure` and then `npm run verify` passed. The latter checked formatting, strict TypeScript, the Vite production build and **272 test executions**. The main Chrome run passed 158 cases. Playwright WebKit and Firefox each passed 57. These totals include 24 homepage cases per engine and the Chrome suite’s 72 PDF and print comparisons across twelve designs, A4 and US Letter, and three lengths. The [lab measurements](#performance) include the shared module on both entries.

**Limits.** These are synthetic workflows. The [homepage observation guide](VALIDATION.md#homepage-observation-guide) is ready for future sessions. Five-second recognition, independent completion, physical device performance, real screen readers, native Safari and Edge, Microsoft Word, Indonesian language review and deployment rollback remain unverified. No publication or recruitment has taken place.

## Phase four · Editor polish

From `bfa8e0f`, the [phase four brief](../../ULTRA.md) and roadmap (`1f36dd1`) organized five independent walkthroughs around first use, editing, templates, phones and recovery. The table records engineering observations using fictional data and isolated profiles. The [editor guide](../../README.md) describes the resulting controls.

| Walkthrough | Friction found | Change and evidence |
|---|---|---|
| Graduate | Import was behind a second dialog. Switching to Design moved the example by 79 CSS pixels in one phone layout. Field advice fell below the fold on short laptops. | The example now offers a clean start and file import together. Switching tabs keeps the document in place. Advice appears above the section list on personal resumes. Checked 23 widths, two languages and four editor states in Chrome, plus the first-job PDF at 1440, 390 and 320 pixels. |
| Retail worker | Tabbing after the role landed on the photo, so a typed email went nowhere. Enter dropped focus. Adding Languages selected its heading. | Tab now moves from job title to email. Enter advances through short fields. The sidebar highlights the current section. Standard sections open at their first detail, custom sections at the heading. Tested correction, undo, review and keyboard access to the portrait. |
| Career changer | Small thumbnails made designs hard to compare. Each change required reopening the gallery. In narrow columns, separators could wrap alone and empty dividers continued down later pages. | Larger samples and previous and next controls allow comparison before a single Apply. A blank draft shows a labeled example outside the document. Regenerated all seven thumbnails. Checked long names, dates, links, photos and secondary columns. Independent scripts compared 37 pages of PDF with print across 21 career-change variants, plus 14 one-page samples. |
| Indonesian phone applicant | Next selected section headings. The navigation label disappeared at small widths, and a landscape keyboard could leave too little room for the controls. Reload could discard an unconfirmed edit. | Next skips headings, which remain editable by tapping. Progress identifies the field within its section. Tested consecutive edits, rotation, Cancel, reload and a one-page PDF in Indonesian. Checked 18 viewport sizes per engine with English and Indonesian controls. Confirmed that dismissing a Chrome reload prompt preserved a pending line. |
| Returning applicant | An older file read could replace a later backup. A competing change or deletion after opening a conflict prompt could discard edits in favor of an unseen revision or the example. | Canceled reads lose access to the later dialog. Review shows both versions, checks the saved revision again and offers a copy or backup. Tested another write, Trash, recovery and a slow save. Two tailored copies and a master transferred to another profile with identical draft data and new IDs. |

**Independent checks.** QA ran [tasks A–C](VALIDATION.md) in both interface languages in Chrome and in Indonesian in WebKit and Firefox. A keyboard path through task A took 29 Tab presses using Enter for short fields. The count describes that script only. A delayed import could open over an active phone edit after cancellation. Loading is now cancelable, and the late module cannot replace the new task. Keyboard checks covered the gallery and template controls down to 320 × 320 CSS pixels. Reviewed rendered example, first-job and career-change documents and phone and desktop captures.

**Verification.** `npm run verify` passed at `d7a906c` with Prettier, strict TypeScript, Vite and **193 browser runs**. Headless Chrome 159.0.8154.110 passed 127 cases. Playwright WebKit 27.2 and Firefox 162.0.1 each passed 33. This adds 17 main cases and 15 per additional engine since phase three. All 42 comparisons of selectable PDF and browser print passed across seven designs, A4 and US Letter, and three document lengths. The separate `npm run measure` results are below.

**Code history.** `495cc4d` covers field navigation, `a5d365b` phone editing, `c887e9b` the welcome screen, `f9389e6` template output, `4a12394` comparison, empty previews and import cancellation, `10ed758` recovery and `d7a906c` exit warnings and additional browser coverage. Draft formats and the Phase 1 fixtures are unchanged.

**Limits.** Browsers may suppress exit warnings or terminate a mobile tab without firing a warning. Confirm phone edits with **Done** or a field navigation button and check the save indicator. A design example on an empty resume illustrates the layout with fictional data. It never populates the draft. The optional PDF generator still produces a build size warning. See [performance](#performance).

**Human validation is pending.** No five-second recognition or unaided completion rate has been measured. No real applicant, physical iPhone or Android, screen reader, native Safari, Edge or Microsoft Word, fluent Indonesian review or staged rollback session was performed. The [observation guide](VALIDATION.md#phase-four-observation-guide) separates first impressions from timed tasks.

## Phase three · Earlier build at `bfa8e0f`

The four [phase three improvements](../../ULTRA.md) and editor refinement are available locally. From `6f8993d`, the commits cover scope (`6d73714`), portable design settings (`ee32960`), first use (`3dcd2b5`), templates and export (`9e21ceb`), writing help (`ede3cdc`), review and job comparison (`c572a22`) and regression tests (`edd1a9d`). See [how to use the tools](../GUIDE.md#tailor-and-check-a-resume).

| Area | What changed | Checks and findings |
|---|---|---|
| First use | The example has a clearer **Start yours** action, a larger touch target and a preview of the starting design. The chooser explains what goes into a new draft. | Inspected desktop and phone captures. Tested keyboard selection, Escape, 320-pixel screens, both languages and long draft names. A clean start keeps the chosen design and leaves example details behind. |
| Detailed review | Structure, writing and readability suggestions link to fields and design settings. A separate test generates a temporary PDF and extracts its text locally. | Checked correction targets, hidden content, empty text, multiple pages, print fallback, cancellation and retry. Fixed extracted text covering the return button on short screens. |
| Job comparison | The browser looks for up to 24 terms from an English or Indonesian posting in the job title and visible entries. It shows where it found each match. | Checked that pasted text stayed out of storage, JSON, logs and requests. A separate Chrome test found that Back could restore an open comparison. The editor now clears it on page exit. Retested a browser cache restore with the resume intact and the posting gone. |
| Design | Added DM Sans, Lora, six more accent colors, photo shapes, heading styles and optional decorative icons. Existing drafts keep their defaults. | Checked formatting, images, print, downloads, reset, undo, reload, history, stale restores, invalid files and backup transfer. The optional settings use the existing IndexedDB v2 and JSON formats. |
| Writing guidance | Action verbs, prompts and before-and-after examples cover ten occupation groups in both languages. Guidance considers the selected bullet, including an unsaved phone edit. | Verified that opening help leaves the draft untouched and Cancel discards the phone edit. Fixed a caret race that could scramble typing immediately after closing help. |

**Verification.** At `edd1a9d`, `npm run verify` passed formatting, strict TypeScript, Vite and **146 browser runs** with fictional data in isolated profiles. Headless Chrome 159.0.8154.110 ran 110 cases. Playwright WebKit 27.2 and Firefox 162.0.1 each ran 18. The suite includes applicant paths A–C and the 42 comparisons of PDF and print across seven designs, two paper sizes and three lengths. The Phase 1 fixtures are unchanged. Additional scripted checks compared text page by page on 15 sheets across four long, personalized layouts. Reviewed sample renders and narrow and wide editor captures. See [performance](#performance) for the separate lab run.

**Interpretation.** Job comparison accepts up to 30,000 characters. It can miss synonyms and count words out of context. Readability suggestions are optional. PDF comparison normalizes characters, case and spacing and uses the local reader limits below. Different readers may extract text differently. These tools give no hiring prediction or guarantee about employer software. They never gate downloads. Word keeps editable text and omits decorative section treatments. Older builds can reject the new design fields.

**Still open.** Applicant sessions, physical phones, assistive technology, native Safari, Edge and Microsoft Word, fluent Indonesian review and a staged rollback remain unverified. The [follow-up tasks](VALIDATION.md#follow-up-tasks-for-phase-three) describe the next usability checks.

## Phase two · Earlier build at `6f8993d`

The local editor implements all three priorities in [ULTRA.md](../../ULTRA.md). The starting checkpoint was `e0467c9`. The brief is in `ab2369f`, draft validation and revisions in `89a29ac`, template and PDF work in `b480430`, document tools in `8a89387`, PDF link corrections and notices in `0b381c6`, bilingual tools in `392da7c`, editor integration in `10f8136` and the final workflow tests in `97ab5ea`.

| Priority | What changed | Checks and findings |
|---|---|---|
| Editing and guidance | Bold, italics, safe links, page-break excerpts, contextual tips, complete first-job and experienced examples, ten previous saves per draft | Checked selection, split bullets, cancel, undo, reload, backups and concurrent restore. Fixed selection loss after closing writing help, a clipped phone toolbar, and a missing line break when continuing a letter. |
| Design and output | Duo and Rail, main and side section placement, Inter and Source Serif 4, line and letter spacing | All 42 combinations of seven designs, two paper sizes and three lengths passed PDF and print checks. Tested wrapped links, long columns, photos, hidden fields and page order. A URL with an unmatched parenthesis exposed a PDF annotation error. Encoding link targets as hex strings fixed it. |
| Document workflows | Local PDF and DOCX text import, editable Word downloads, paired letters, saved achievements and Indonesian controls | Checked corrections and cancel before import, protected and malformed files, hidden text, letter separation, copies and language switching. Verified that document text matching interface labels survives. Switching documents on a narrow screen keeps the keyboard closed. |

**Verification.** `npm run verify` passed formatting, strict TypeScript, Vite and **115 browser runs** in isolated profiles using fictional data. Headless Chrome ran 89 cases. Playwright WebKit and Firefox each ran 13, including four new workflows for Word and PDF, letters, layout changes and language switching. The earlier applicant paths A–C remain in the suite. The Phase 1 fixtures are unchanged.

**Visual checks.** Reviewed desktop and narrow-screen captures of the editor, writing help, formatting and letter controls, plus rendered PDF and Word samples. Validated the structure of three exported DOCX samples and checked a LibreOffice rendering. No native Microsoft Word session was performed. The local [homepage direction](../../ROADMAP.md#homepage-direction) describes proposed first-use checks. Its public implementation remains on hold.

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

Tested the production build on an Apple M3 Pro Mac (Mac15,6), macOS 26.6.2, Node 22.17.0 and headless Chrome 159.0.8154.110. Cold JavaScript with the default English interface totals **20,372 gzip bytes for home**, **48,011 for My resumes** and **44,941 for an existing resume or the explicit example**. Each total includes the 1,045-byte shared catalog. The dashboard adds 3,070 bytes to the shared editor shell. All three fit the 50,000-byte target. The Indonesian language pack loads separately when selected. At `304220f` the homepage used 20,379 bytes and the editor used 44,360. Vite reports a large on-demand PDF and font chunk (507 KB gzip). The reader, PDF worker, Word generator and the editor’s review, job comparison and writing tools load only when needed.

Run `npm run measure` for the [throttled lab sample](../../scripts/measure.mjs). It uses a fresh browser context for each navigation, a 390 × 844 CSS pixel viewport, fourfold CPU slowdown, 100 ms network latency, 4 Mbps down and 1 Mbps up. Homepage readiness includes the initialized practice controls, decoded featured image, fonts and next frame. Dashboard readiness includes the new resume button, decoded folder illustration, fonts and next frame. The first field measurement starts just before tapping Experienced and ends when the phone input is visible. Editor readiness uses the explicit example to preserve the historical comparison and includes the example fields, start button, fonts and next frame. PDF times run from invoking the download to a completed local file. Both exports use the same three-page input in each context.

Times below are in milliseconds. Each pair gives the median followed by the maximum for loads and downloads, or the 95th percentile for edits.

| Lab check | Samples | Earlier median | Phase two | Phase three | Phase four | Phase five | Homepage refinement | Homepage at `304220f` | Dashboard at `89f02ad` |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Cold homepage readiness | 5 | — | — | — | — | 623 / 634 | 738 / 747 | 790 / 798 | 779 / 786 |
| Cold dashboard readiness | 5 | — | — | — | — | — | — | — | 948 / 953 |
| Choose sections to first input | 5 | — | — | — | — | — | — | — | 158 / 163 |
| Cold editor readiness | 5 | 476 | 497 / 504 | 522 / 533 | 521 / 613 | 552 / 555 | 567 / 594 | 551 / 588 | 537 / 550 |
| First PDF including module and fonts | 5 | 1,804 | 1,781 / 1,799 | 1,804 / 1,816 | 1,776 / 1,843 | 1,832 / 1,837 | 2,024 / 2,051 | 1,809 / 1,858 | 1,866 / 1,885 |
| Repeat PDF | 5 | 337 | 320 / 326 | 337 / 345 | 324 / 349 | 353 / 368 | 550 / 590 | 343 / 353 | 361 / 385 |
| Synthetic insertion to next frame, throttled | 100 | 19.3 | 19 / 20.7 | 18.8 / 20.1 | 19.6 / 21 | 20.7 / 21.8 | 37.1 / 38.8 | 20 / 22.2 | 20.7 / 22.5 |
| Synthetic insertion to next frame, unthrottled desktop suite | 100 | 18.7 | 19 / 19.8 | 19.6 / 20.9 | 19.9 / 21.4 | 18.7 / 20.7 | 36.7 / 38.7 | 19.2 / 19.9 | 18.4 / 19.9 |

The measured entries meet the proposed 2.5 s readiness target. Synthetic edits exercise on-page insertion and pagination and meet the 50 ms target in this setup. Physical phone performance, soft keyboard timing and end-to-end user interaction latency remain unmeasured.

## Recovery and rollback

Before phase two, an isolated Chrome profile ran the earlier editor, the previous alpha at `7a15ebd`, then the earlier editor again. The alpha opened a master and a copy with photos, hidden text and Letter settings intact and saved an edit. The earlier editor reopened that revision and restored the older collection into another profile with distinct IDs and identical document data. This check predates phase two and three fields and does not cover a staged deployment rollback.

1. Keep the original browser origin stable. Preserve a JSON backup before replacing a build or clearing local data. A library backup includes drafts in Trash. Hidden content and photos remain in the file.
2. For Phase 1, import `resumesuper:draft:v1` once. Commit the upgraded draft and a migration marker together. Verify content through a new connection before removing the original key. If the source is unreadable, retain it for recovery.
3. A rollback to Phase 1 cannot open the new IndexedDB collection. Keep a compatible build available on the original origin to export version 2 backups. A valid original Phase 1 JSON can be opened by the current importer. Do not downgrade a collection by writing one draft into the old slot.
4. Before a public release, rehearse rolling back a staged build and restoring into a clean profile. A successful backup import alone does not verify deployment rollback.

## Next development priorities

1. Repeat the automated keyboard path with assistive technology and a human tester. Verify field labels, focus return, contrast and error messages. Prioritize any blocked edits, data loss or example leakage.
2. Run the [applicant protocol](VALIDATION.md) and record unaided completion and the first point of confusion. Use the evidence to refine the starting screen and field guidance.
3. Check desktop Safari and Edge. Test file opening, editing, orientation and PDF sharing on physical iPhone and Android devices. Repeat the timing protocol on an agreed midrange phone. Playwright WebKit is browser-engine evidence only.
4. Rehearse recovery and rollback on an authorized staging deployment before release. Keep public work parked until the product experience has been validated and release is authorized.
