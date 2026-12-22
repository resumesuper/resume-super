# Feature freeze · Product review and decision log

Baseline `2d56f24` on local main. The [verified build](DELIVERY.md#feature-freeze-review) ends at `8829a8e`. This review follows the [earlier audit](UX-AUDIT.md). The target remains a truthful first PDF, a separately tailored second version and a recoverable original. No new features, expanded sharing, service or storage changes. The product lead owns integration, shared commands, acceptance and commits.

## Audit before implementation

The team walked isolated local browser profiles with fictional information. Research and design covered first use and the gallery. Product, mobile and accessibility covered the library, transfer and keyboard paths. The AI designer and bilingual writer reviewed local and simulated signed-in paths. Integration covered the workspace, output and product hierarchy. We used a graduate without paid employment, a returning professional and a first-time writer with a phone as scenarios. We tested English and Indonesian, keyboard, touch emulation, guests, failed requests and exhausted accounts. These are reproducible interface observations and design judgments. They do not tell us how real applicants think or how fast they finish.

P1 protects writing, private choices and completion. P2 removes friction and clarifies the product. A check marks a change or a deliberate decision to preserve behavior, with evidence below. The open research questions at the end need people and devices.

| Done | Priority | Task and observed friction | Decision |
|---|---|---|---|
| [x] | P1 | Reopen a guided experience and go Back after changing it. A correction disappears. | Preserve the correction or confirm discard. Keep untapped questions skippable. |
| [x] | P1 | Choose Edit myself in a matched example. Escape silently loses typed changes. | Guard edited text on dismissal, including keyboard exit. Keep the source unchanged. |
| [x] | P1 | Return to two applications on a 375 × 667 Indonesian phone. Open resume starts at y1097. | Put saved work first and compact the actions. Make local storage evident before scrolling. |
| [x] | P1 | Tab through the default gallery to the profession link. 164 card actions intervene. | Offer a keyboard bypass in both views. Preserve all designs and comparison. |
| [x] | P1 | At 360 × 700 with zero credits the user can review consent before seeing the limit. A final successful rewrite opens with the limit. | Explain each blocked state early, keep a clear local exit and lead with successful results. |
| [x] | P1 | Reopen a narrow phone editor. The save message is truncated and the button called Tools opens Content with another Tools tab. | Give save status room and distinguish the drawer from its tools. |
| [x] | P1 | Type in a short guided viewport. The fixed navigation covers the input. | Keep the current question and actions reachable. |
| [x] | P2 | First visit leads with a demo, repeats price and gives the actual page little room at phone widths. | Lead with the document and the free guest path. Keep import, guidance, tailoring, practice and return accessible. |
| [x] | P2 | The 320 × 590 gallery opens on filters without a page. Guided progress stays at part two for seven screens. | Shorten the route to layouts and explain progress within experience. Carry selections through to blank or guided creation. |
| [x] | P2 | Blank setup offers ten actions. Template controls precede the section decision. | Make choosing an order the first task. Keep existing setup exits and specialist suggestions. |
| [x] | P2 | Comparing, tailoring and duplicating look interchangeable beside the page. | Group tools by purpose, distinguish copying from matching and give the page visual priority. Keep direct keyboard access. |
| [x] | P2 | Review places job tools ahead of output checks. The selected PDF is called Creative even for conservative designs. | Put output checks together, describe both PDFs consistently and distinguish the private backup. |
| [x] | P2 | Recovering a document can leave a moved-to-Trash success message. A collection restore opens just one document. | Show accurate recovery feedback and make restored items easy to find. |
| [x] | P2 | DOCX failure and retry, corrected import, paired and separate letters, profile copying, template studio, long documents, hidden content, versions and storage failure. | Preserve the existing local safeguards. Verify links, undo, migration and real downloaded content. |

## Findings from implementation and independent review

| Done | Priority | Evidence | Resolution |
|---|---|---|---|
| [x] | P1 | An Indonesian applicant who completed the guide landed inside a second name prompt. This obscured the editor at 320 × 568 and 667 × 320. | [Guided handoff](../../tests/interview.spec.ts) opens the finished page. A new blank resume retains its initial edit. |
| [x] | P1 | A deactivated tab loaded its new document list after the applicant had already started typing in another view. Holding that resource reproduced an editor stuck at “Saving…”. | [Recheck the view](../../tests/refine-library.spec.ts) after the last await. The late list cannot detach the editor. Verify the new text after reload. |
| [x] | P1 | A language request could finish while a phone field was open. A failed editor load also risked an empty saved draft. | [Cancel the language switch](../../tests/refine-editor.spec.ts) before it can redraw the page. Load input handlers before creating a draft. Keep JSON backup usable independently. |
| [x] | P1 | An interrupted list load after successfully importing a collection could encourage a duplicate restore. Profile selections and typed company details needed protection during source changes. | [Report a committed restore](../../tests/refine-library.spec.ts) separately from a display error. Keep unsaved profile edits when returning from the picker and ask before abandoning them. |
| [x] | P2 | A filtered rename could appear to lose a draft. | Clear only filters that would hide the saved result and restore focus to it. |
| [x] | P2 | Contact details alone received a clean review. | Suggest education, a project or skills and link to the first available field. Keep the check optional. Exclude cover letters. |
| [x] | P2 | Undo and Redo competed with the saved message at 320 × 500. | [Dock one pair of controls](../../tests/refine-editor.spec.ts) with the phone writing actions, including short portrait screens. Preserve scroll space below the last entry and focus across rotation. |
| [x] | P2 | An intermediate populated dashboard loaded over 51 kB of compressed JavaScript. | Load the document list or starter templates as needed. Defer editor inputs until starting or opening work. Serve the existing Indonesian vocabulary as a versioned same-origin data file. Count both the script and the additional data in [delivery](DELIVERY.md#feature-freeze-review). |

## Journeys and acceptance evidence

The references below distinguish inspected browser journeys from regression coverage. The comparison file and scratch captures use isolated sessions. They live under the ignored `tmp/refine/` folder on the development machine. Open `comparisons.html` for 15 paired views. The repository retains the decisions and reproducible checks, without storing documents, logs or browser profiles.

| Journey | Decision and evidence |
|---|---|
| First impression and new user onboarding | Lead with writing and free PDF or Word output without an account. On the 390 × 844 Indonesian screen, the top of the create button moved from 430 to 251 CSS pixels. Import, guidance, local storage and optional assistance stay in view. See [entry routes](../../tests/home-entry.spec.ts) and [guest return](../../tests/home-returning.spec.ts). |
| Discover, filter and compare templates | Keep all 82 designs and the same fictional content for comparison. At 320 × 590, the first card begins at 393px. A keyboard link reaches the profession shortcut without traversing 164 card actions. Verify [both gallery modes](../../tests/refine-discovery.spec.ts), [comparison](../../tests/home-gallery.spec.ts), [specialties](../../tests/specialties.spec.ts) and [studio](../../tests/studio.spec.ts). |
| Blank and guided creation | A graduate can choose education and projects with the first Tab after Close. A professional can start directly with work. The guide keeps family work, volunteering and education useful even with no paid employment. Name each step within Experience. The 320 × 320 input now fits above the bottom edge. Scrolling still reaches the navigation. Check [edits and cancellations](../../tests/refine-discovery.spec.ts). |
| Import and correction | Preserve local review before creation, corrected text and a fresh document identity. A fictional broken Word import followed by a valid file exercised retry. See [file handling](../../tests/import.spec.ts) and [slow import cancellation](../../tests/phase4-access.spec.ts). |
| Dashboard and repeat applications | The first Open resume action on a 375 × 667 Indonesian screen moved from 1,097px to 542px with two applications. Keep first-session guidance available below existing work. A returning writer can search, sort, open a letter, rename or copy. Verify [library behavior](../../tests/refine-library.spec.ts), [saved content](../../tests/saved-content.spec.ts) and [profile-based selection](../../tests/career-profile.spec.ts). |
| On-page editing and navigation | Keep direct typing, menu and keyboard alternatives, formatting, undo, layout, fonts and page controls. Group writing, job and management commands beside the page. Tools opens the narrow sidebar. Actions contains the shortcuts. Inspect [editing](../../tests/phase4-editor.spec.ts), [formatting](../../tests/format.spec.ts), [reordering](../../tests/interface.spec.ts) and [phone fields](../../tests/phase4-mobile.spec.ts). |
| Cover letters | Preserve the difference between matching contact details and a standalone copy. Confirm the active document before exporting. Check [pairs, independent letters and emergency backup](../../tests/dashboard-documents.spec.ts), [letter planning](../../tests/ai-letter.spec.ts) and [letter preview](../../tests/editor-paths.spec.ts). |
| Guest and signed-in assistance | Guests retain direct editing, local examples, comparison and downloads. An account check cannot send a generation request. Separately exercise [account expiry](../../tests/ai-account.spec.ts), [guidance](../../tests/ai-coach.spec.ts), [design suggestions](../../tests/ai-studio.spec.ts), [practice](../../tests/ai-practice.spec.ts) and [multi-job comparison](../../tests/ai-opportunities.spec.ts). |
| Job text, links and evidence | Keep pasted text in memory. Supported links require deliberate board access. Check [approved, invalid and delayed imports](../../tests/ai-import.spec.ts), [matching and redactions](../../tests/ai-context.spec.ts), [local term comparison](../../tests/job-match.spec.ts) and [the first application](../../tests/ai-first-application.spec.ts). Preserve a private route through every comparison. |
| Credits, consent and results | At zero credits the 360 × 700 matching dialog fits the reset and local path in about 408px. The former panel required scrolling through approximately 1,085px of content. An approved last rewrite leads with success. Rejecting a request preserves the edit and requires new consent. Check [quota and cancellation](../../tests/refine-trust.spec.ts) and [rewrites](../../tests/ai-rewrite.spec.ts). |
| Tailoring and private copies | Distinguish Make a copy from Tailor my resume. Protect manual wording, accepted edits and a typed copy name. Keep focus and text on cancel. Review individual changes, accept into a new version and reopen the source. Check [guest and signed-in copies](../../tests/ai-tailor-copy.spec.ts) and [two applications](../../tests/workflows.spec.ts). |
| Review, preview and downloads | Prioritize page count, Preview, writing checks and text order before applications. Keep PDF, Word and text in Download options. Distinguish private backup from files an employer should receive. Four sets of before and after A4 downloads had identical extracted text order and rendered pages. See [PDF comparison](../../tests/templates.spec.ts), [standard output](../../tests/creative.spec.ts), [Word](../../tests/productivity.spec.ts) and [unsupported text and font failures](../../tests/phase3-qa.spec.ts). |
| Draft safety, versions and recovery | Preserve IndexedDB v2 and the original Phase 1 fixtures. Verify [legacy migration, conflicts and quota](../../tests/storage.spec.ts), [versions](../../tests/versions.spec.ts) and [stale recovery and cancellation](../../tests/phase4-reliability.spec.ts). One active backup opens the editor. A collection returns to the list with a restored item focused. An all-Trash collection opens Trash. |
| Mobile, tablet, language and accessibility | Reviewed English and Indonesian from short 320px screens through tablet and wide desktop. Tested keyboard focus order, reduced motion, rotation, modal exits and focus restoration. Inspect [touch](../../tests/touch.spec.ts), [dashboard access](../../tests/dashboard-access.spec.ts), [narrow layouts](../../tests/home-access.spec.ts) and [keyboard paths](../../tests/refine-editor.spec.ts). |
| Empty, loading, success and failure states | Start from an empty dashboard or zero search results, recover a filtered draft, wait for local modules, cancel the language switch and recover from a load failure. Exercise rejected AI, quota, export failure and backup recovery with the same core tasks. See the four `refine-*.spec.ts` files. |

## Design direction

The applicant's page is the illustration. Use the existing ink, cobalt and teal, one strong action at a time, plain backgrounds, readable local type and restrained control surfaces. Let the paper, saved documents and reviewed wording carry the detail. Put local options before account choices. Keep advanced tools available without forcing an expert through onboarding. Avoid motion as a requirement for discovery. Preserve the applicant's layout, marks and printed typography.

## Research and trade-offs

We used public product descriptions and help pages, with no competitor account sessions or independent measurements. These sources describe interaction patterns. Their marketing claims are outside the evaluation.

- [Novorésumé](https://novoresume.com/) pairs creating and importing. [Reactive Resume](https://rxresu.me/) shows an example application up front. Keep both routes and a real page, without adding testimonials or hiring claims.
- [Canva](https://www.canva.com/create/resumes/) groups templates by style and purpose. [Kickresume](https://www.kickresume.com/en/resumes/) connects examples, sections and customization. Retain optional examples and a short route around the catalog. Personal drafts start clean.
- [Resume.io](https://help.resume.io/en/articles/3785216) emphasizes a live expandable preview. Keep direct editing and make checking the printable result easy before export.
- [Teal](https://www.tealhq.com/tool/resume-job-description-match) relates job keywords to existing resume material. Favor inspecting evidence over optimizing a score. A missing word does not establish missing experience.
- [GOV.UK](https://design-system.service.gov.uk/patterns/question-pages/) focuses each question on one decision. [Google Docs](https://support.google.com/docs/answer/6033474) lets writers inspect individual changes. Apply both ideas to reversible steps without adding a mandatory wizard.

## Implementation and verification record

- [x] `8a8be10` covers discovery, visual hierarchy, keyboard bypass, guided editing and the shared discard confirmation.
- [x] `5d98106` covers optional AI, private comparison, consent, limits and protecting individual edits.
- [x] `4787202` covers saved applications, profiles, local loading, translation, recovery and stale background work.
- [x] `8829a8e` covers setup, editor controls, mobile status, Review and downloads. The four new test files run on every supported test engine.
- [x] The final sequential run passed 943 browser checks, 95 backend checks and three simulated integrations. Review [timings, budgets and test limits](DELIVERY.md#feature-freeze-review) alongside the outcomes.

## Remaining validation

- [ ] Watch first-time applicants complete an honest application without coaching. Include a graduate without paid work, an experienced returning writer, an Indonesian speaker and a phone-only guest. Ask each to reopen the source after changing a copy.
- [ ] Test proofreading on physical phones with a software keyboard. At 320px, 37% fit-to-width is useful for layout and difficult for proofreading. Observe whether an applicant finds zoom or Check text order and corrects a planted typo.
- [ ] Check VoiceOver, TalkBack and a desktop screen reader. Keyboard automation and visual inspection cannot establish assistive technology quality.
- [ ] Keep AI evidence advisory. The previously recorded end-to-end matching sample is below the 90% goal in both languages. The UI work did not retest model quality. Verify live owner-approved sign-in and quota behavior separately from these simulations.
- [ ] Before any release decision, inspect real file imports, Word reflow and unsupported scripts on target devices. Follow the [validation protocol](VALIDATION.md). Keep licensing, hosting and any external participation with the owner.
