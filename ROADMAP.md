# ResumeSuper product roadmap

## Current decision · 22 December 2026

**Feature freeze approved.** The next milestone is an observed beta of the existing product. Start at the homepage and follow a first resume through a correct PDF, a second application that preserves the original and an editable backup restored in a fresh browser. Include both interface languages, with five applicants on computers and five on physical phones. The [pilot protocol](docs/product/VALIDATION.md#moderated-sessions) defines the tasks and pass criteria.

Use the [engineering results](docs/product/DELIVERY.md#approved-feature-freeze) to prioritize fixes. Treat the optional AI pilot separately so that the core experience can be assessed without a hosted service. After the journeys pass, review hosting and open-source options with the owner. Publication still requires the [release checks and owner decisions](docs/product/VALIDATION.md#go-or-hold). There is no committed launch date.

## Specialized collections

The [specialized collections](ULTRA.md#specialized-collections) bring the catalog to 82 free designs. Each of the six new fields has seven layouts and a suggested starting outline. [Browse the formats](README.md#choose-a-format-for-your-work) or see [verification and limits](docs/product/DELIVERY.md#specialized-collections).

| Collection | What the applicant can emphasize |
|---|---|
| Editorial | Bylines, selected stories and publication history |
| Portfolio | Work samples, captions and project links |
| Academic | Degrees, publications, research and teaching |
| Executive | Leadership, results and board service |
| International | Languages, qualifications and dated experience |
| Entertainment | Productions, roles, companies and credits |

The original 40 template IDs remain available. The two PDF choices apply to every design. The editor loads personal previews as they enter view. Next, use the [observation tasks](docs/product/VALIDATION.md#specialized-collections) to learn how quickly people can find an appropriate starting point and how they interpret the fields. Public launch remains deferred.

## Creative Collection

The [collection brief](ULTRA.md#creative-collection) adds ten original formats to the 30 existing designs. The [gallery](http://127.0.0.1:5173/#creative) leads to an editable resume and matching letter with two PDF styles. See [engineering evidence](docs/product/DELIVERY.md#creative-collection) and [applicant tasks](docs/product/VALIDATION.md#creative-collection).

| Area | Acceptance check |
|---|---|
| Discover | Browse 82 layouts and find the Creative collection directly. Compare the same resume and try a profession without importing sample information. |
| Show work | Showcase projects, production credits and links. In Canvas Pro and the Portfolio collection, add a local project image, hide the entry, undo the change and recover from an editable backup. |
| Apply | Export the chosen design and a single-column standard PDF. Verify visible text and links in both, art only in the chosen design, and an unchanged draft after success and recovery. |
| Validate | Test reading order, printing and responsive controls across browsers. Measure initial script size and throttled performance before applicant sessions. |

The local build passed automated verification. Next, observe whether applicants can choose a layout and send both versions without help. Public launch remains deferred.

## Three flagship experiences

The [development brief](ULTRA.md#three-flagship-experiences) connects three things a person should be able to do in one visit.

| Goal | Available locally | How to check |
|---|---|---|
| Turn ordinary experience into a resume | Guided questions, live page and editable suggestions based on the applicant’s own answers | A first-time applicant can describe family work, revise a line and export only what they approved. |
| Find a design for a particular role | 82 layouts, 63 profession starts across 12 fields, personal previews and style controls | A designer, developer and law student can each find relevant sections and writing help, then change the look independently. |
| Reuse a private profile | A reusable master, local job comparison, selective inclusion and independent applications | Apply to two roles. Confirm neither copy changes the source or includes discarded details, and check a stale profile in a second tab. |

Try [Guide me](http://127.0.0.1:5173/dashboard/?guide=1), [Template studio](http://127.0.0.1:5173/dashboard/?studio=1) or [My profile](http://127.0.0.1:5173/dashboard/?profile=1). The next product decision depends on whether first-time applicants understand the suggested wording, recognize their field and can explain which resume will change. Use the [observation tasks](docs/product/VALIDATION.md#three-flagship-experiences) and [delivery record](docs/product/DELIVERY.md#three-flagship-experiences). A general job tracker, public profiles, paid services and launch activities remain outside this work.

## AI assistance within existing flows

The [journey audit](docs/product/UX-AUDIT.md) covers the full application, including interrupted setup and AI practice. The next product decision depends on observed first and second applications in English and Indonesian.

The [six optional AI actions](README.md#optional-ai-tools) are available in local development. The [ResumeSuper AI example](http://127.0.0.1:5173/#ai) and **Tailor my resume** lead from one posting to an independent copy and PDF. Guests can compare and edit privately. Direct sign-in, the shared allowance, job analysis, [matching reviewed examples](docs/product/AI-RESEARCH.md#contextual-matching-on-unseen-jobs) and consent for individual rewrites are integrated. Next, [observe real applicants](docs/product/VALIDATION.md#guided-tailoring-and-sign-in) and assess missed claims and rejected improvements on [unseen bilingual examples](docs/product/AI-RESEARCH.md#bilingual-rewrite-checks). The [tracker](docs/product/AI.md) records remaining decisions. Public hosting and payments stay on hold.

## Shared interface design

The [six-step redesign](ULTRA.md#interface-redesign) is implemented locally. The [interface guide](docs/product/DESIGN.md) records shared control behavior. The next product check is whether people can find, edit and reuse their own work without help, particularly on a small screen.

- The homepage, dashboard, editor and dialogs use the same visual system, local fonts and build-time icons.
- The dashboard distinguishes selection from hover and gives sorting and filtering more space. Editor navigation groups sections by column. Paper controls stay clear of focused text and adjacent columns.
- Keep the [interface checks](docs/product/VALIDATION.md#interface-checks) and 50,000-byte default JavaScript budget in future changes. See the [delivery record](docs/product/DELIVERY.md#shared-interface-design) for measurements and remaining human checks.

## Editing on the page

The [editor review](docs/product/EDITOR.md) led to direct design controls, writing and document shortcuts, a full-size **Edit details** button on phones, live personal previews, letter guidance, bullet reordering and duplication, coordinated styles, optional page numbers and photo visibility. The new download menu offers PDF, Word and plain text with a file name for each download. See [local results](docs/product/DELIVERY.md#editing-on-the-page).

The next usability check is whether a first-time applicant can find the tools, adapt a copy, remove a photo from the outgoing document and choose the right file for an application form. Use the [editor observation guide](docs/product/VALIDATION.md#editor-observation-guide) before considering more controls.

## My documents and cover letters

The [signed-in comparison and implementation plan](docs/product/DOCUMENTS.md) informed the new document views, [cover letters](http://127.0.0.1:5173/dashboard/?letters), bilingual guides, personal previews, tags and Saved content. Next, observe whether first-time applicants can tell which details a matching letter shares before they change them.

**20 December 2026 · Development first · Guided writing and applications**

[Current build and test results](docs/product/DELIVERY.md) · [Local homepage](http://127.0.0.1:5173/) · [My documents](http://127.0.0.1:5173/dashboard/) · [Local editor](http://127.0.0.1:5173/editor/)

The local dashboard organizes resumes, letters, copies and backups. The editor includes 82 layouts, guided writing and draft recovery. It exports PDF, Word and plain text files. The bilingual homepage offers blank starts, local import, access to saved work and a short walkthrough from design to PDF. Applicant sessions and physical device checks remain open. SEO, marketing, donations and deployment are paused.

[Product research](docs/product/RESEARCH.md) · [Milestones and acceptance criteria](docs/product/MILESTONES.md) · [M2 implementation backlog](docs/product/M2.md) · [Usability and launch checks](docs/product/VALIDATION.md)

## The product decision

**Make a first resume easy to finish and a second version safe to create.** Someone with a short work history should be able to choose a suitable starting point, edit the actual page, check the result and leave with a clean PDF. When a different job opens up, they should be able to tailor a copy without risking the original.

Our primary audience is a first-time or occasional applicant who is unsure what belongs on the page. A returning applicant who has a master resume is the second audience. Test both with people outside software and design. A career-management suite is outside the first release.

**The commitment** is free and open-source software, no required account for local tools, no watermark, no paid templates or page quotas, and optional donations. Store drafts in the browser by default. Never require a donation, survey, email or sign-in to finish a download.

## The experience we want

1. **Start.** Show realistic examples on the homepage. Give the applicant a personal dashboard with readable layout guides, file import and backup restoration. Returning visitors can continue their last draft in one click.
2. **Choose a starting order.** Offer “First job”, “Experienced”, “Freelancer” or “Start with default sections”. First job puts education and projects above work history. This is one optional choice, reversible later.
3. **Write on the page.** Click or tap the name, heading or bullet. Examples sit beside empty fields. Keep advanced options behind Design. Never seed a real draft with someone else's claims or photo.
4. **Make it fit.** Show what moves to page two when trying a different look. Let the user keep two pages, reduce spacing within readable limits, or cancel. Preserve every word.
5. **Review and download.** A short, optional check links directly to fixes. Preview hides empty content. Download produces selectable text in reading order. Keep an editable backup available separately.
6. **Apply again.** Duplicate a master, reuse relevant achievements, tailor a few lines and the accompanying letter, then export. Keep the original intact.

## Personal dashboard · Before applicant validation

The collection dialog has become [My documents](http://127.0.0.1:5173/dashboard/). The [dashboard brief](ULTRA.md#dashboard-development-brief) and [journey map](docs/product/JOURNEYS.md) cover entry through recovery.

| Goal | Acceptance check |
|---|---|
| Start privately | No fictional identity or seeded draft in setup, design selection or blank trials. First use offers both document types, PDF or Word import and backup restore. Inspect all 82 guides before creating a draft. |
| Find the right draft | Find documents by type, tag, subject or name. Sort in either direction. Compare designs with personal text. |
| Write a letter | Start independently or from a resume. Explain shared fields on both screen sizes. Copy a letter independently without copying the resume sections. |
| Reuse wording | Save and find text by topic, copy or insert it deliberately, and undo an insertion. Keep this collection separate from document backups. |
| Keep work safe | Confirm permanent actions. Recover from Trash, blocked writes, concurrent changes and old backups. Browser history must never reopen deleted content. |
| Validate the whole journey | Exercise clean starts, existing examples, touch, keyboards, both languages, export and return visits. Keep independent user studies open. |

## Phase five · Homepage and visual identity

The [local homepage](http://127.0.0.1:5173/) connects the [phase five brief](ULTRA.md#phase-five-development-brief) to the editor. The [homepage revision](docs/product/HOMEPAGE.md) keeps the original three resumes, blue and teal controls and wave backgrounds. The opening explains free downloads and browser storage. The gallery leads to a 16-second walkthrough, the prewritten ResumeSuper AI comparison and eight selectable examples. The next product question is whether first-time users recognize the clean start, import and return paths in five seconds. See the [observation protocol](docs/product/VALIDATION.md#homepage-observation-guide).

| Area | Acceptance check |
|---|---|
| First visit | A clean start and import are visible. Return visits offer a private shortcut. |
| Navigation | Open Features and Help by keyboard or touch. Dismiss with Escape. Jump directly to examples, pricing or the FAQ. Keep the language and private return actions visible. |
| Templates and examples | All 82 designs have large previews and direct starts. Filters and paging work together. Browse nine applications by field or career stage. Enlarge one and start with the same layout and empty fields. |
| Why ResumeSuper | Compare the same job history before and after formatting. Show what the PDF text order check can reveal. Avoid promises about screening results. |
| How it works | Watch design selection, writing, preview and PDF download. Check pause, resume, replay and the still view for reduced motion. Start with the featured design and empty fields at any time. |
| Design and writing | Try all four fonts, twelve colors and one or two columns. Compare the draft and improved line in five fields. |
| Fit, review and job comparison | Fit an example on one page and undo. Remove a duplicate and recheck. Switch between two job postings and highlight different terms. |
| Letters and saved work | Enlarge both documents. Compare the order of experience on the original resume and two job applications. Keep the original visible. |
| Privacy and pricing | Explain browser storage, backup and transfer. Show the included features and zero total. Help people choose between PDF and Word without downloading a fictional resume. |
| Help and project information | Answer ten questions in two columns, with five visible initially on phones. Repeat the start and import actions. Link to local tools and credits. Reserve space for the planned source release and license. |
| Quality | Check both languages, keyboard, touch, reduced motion, responsiveness, speed, draft continuity and local-only requests. |

Phase six remains applicant validation and release preparation. Phase seven requires explicit approval for a public release.

## Phase four · Product polish and usability

All five [walkthroughs](ULTRA.md) have run with fictional applications. The [delivery record](docs/product/DELIVERY.md) describes the engineering checks and fixes. The next product decision is whether applicants can start and finish independently.

| Priority | Applicant | Implemented in the editor |
|---|---|---|
| P0 · First use | Graduate | A stable example screen with clean start and import side by side. Empty Preview explains what to do next. |
| P0 · Editor | Retail worker | Contextual advice, active section highlighting, consecutive contact fields and Enter to advance. Section navigation preserves existing words. |
| P1 · Templates | Career changer | Larger gallery examples, one-step comparison on the draft, a single reversible choice, more legible dates and improved wrapping. |
| P1 · Mobile | Indonesian applicant | Labeled field navigation skips headings. Editing controls fit short landscape layouts. Pending changes request a browser warning on exit. |
| P1 · Reliability | Returning applicant | Compare conflicting revisions before discarding edits. Canceled backup reads and slow imports leave the next task alone. |

Use the [direct editor baseline](docs/product/VALIDATION.md#phase-four-observation-guide) alongside the homepage protocol to check the first click and whether eight of ten applicants can complete a correct PDF in ten minutes. Require at least four of five in each device group, zero unintended example content and zero lost drafts.

## Phase three · Implemented locally

The immediate goal is to help a first-time applicant start confidently, explain their experience and check the result before downloading. Keep the most common actions visible and the optional tools easy to find. Preserve the familiar editing surface, local storage and free exports. [The phase three brief](ULTRA.md) defines the scope.

| Improvement | Applicant outcome | Engineering evidence |
|---|---|---|
| Detailed review | Find a concern, go to the field or setting and read back the actual PDF text | Checked visible content, correction links, multipage text order, cancellation and retry after a font failure |
| Job comparison | Compare a vacancy privately and see where terms appear | Checked English and Indonesian posts, hidden content, storage, backups, network traffic and browser Back |
| Personalization | Choose from four fonts, twelve colors, three portrait shapes, heading treatments and optional icons | Exercised undo, reload, saved versions, backup transfer, PDF, print and Word |
| Writing guidance | Strengthen a bullet with action verbs and examples from ten occupations | Checked both languages, immediate typing after help, unsaved phone edits and Cancel |
| Editor usability | Recognize the example and choose a clean starting point | Reviewed desktop and narrow layouts, keyboard focus and touch controls. Tested the chooser down to 320 CSS pixels |

The [delivery record](docs/product/DELIVERY.md) covers automated results. The next product decision depends on [observed applicant tasks](docs/product/VALIDATION.md), including whether the new guidance helps people write accurately and finish independently.

## Phase two · Implemented locally

The owner moved the following work into the local editor before release. Each priority builds on the existing first application, tailored copy and backup journeys.

| Priority | Applicant outcome | Acceptance evidence |
|---|---|---|
| 1 · Editor | Learn from complete examples, emphasize text, link to work, spot overflow and recover earlier work. | Keyboard and touch edits, print and PDF links, page-break review, reload and restore. |
| 2 · Design | Try two additional professional layouts, choose a typeface, set line and letter spacing and move sections between columns. | Seven designs × two paper sizes × three lengths, plus template cancellation, undo, hidden content and long fields. |
| 3 · Productivity | Bring a PDF or Word resume, review the text locally, reuse achievements, prepare a matching letter, download editable Word files and work in Indonesian. | File round trips, rejection and cancel paths, hidden text checks, persistence, language switching and independent review. |

Keep existing drafts readable, protect originals on import and keep file processing in the browser. [The engineering brief](ULTRA.md) sets out the full scope. The release gates below still apply.

## Homepage direction

The first screen names the product, shows the result and explains what stays on this device. Novorésumé is a reference for ease of use. ResumeSuper uses its own layouts, illustrations, examples and copy. Assess both languages separately.

- **Show a result people can imagine making.** Rail is the default. Selecting Rail, Signal or Classic sets the starting layout for the walkthrough’s start link and the other homepage invitations. The gallery includes all 82 designs, a larger view and zoom.
- **Explain existing tools visually.** Use Jamie Lee’s resume for the walkthrough and Alex’s work history for copies. Use Olivia for both the job comparison and the matching letter. Preserve choices when switching between examples. Let the background waves settle when scrolling stops. Keep meaning intact with motion disabled.
- **Give one clear next step.** Emphasize **Create my resume**. Offer **Import PDF or Word** alongside it. A returning visitor can continue on this device without putting a name, photo or document in public HTML. Starting fresh must leave existing work intact.
- **Remove uncertainty before the first click.** Say that downloading is free, no account is required and drafts stay in this browser. Show how the page changes when someone edits a line. Keep template browsing optional and advanced settings inside the editor.
- **Make the phone view equally useful.** Keep the action and a readable document excerpt on the first screen. Check keyboard order, large text, reduced motion and slow connections. Load the editor and file tools only when needed.

When applicant observation is authorized, show the first screen briefly to people outside software and design. Ask what they can make, where they would start and what they expect to pay. Watch the first click, record hesitation and run [task A](docs/product/VALIDATION.md) from that screen. Publication and outreach stay deferred.

## Delivery sequence

The effort column preserves initial estimates in developer days. Development ran in parallel across storage, templates, UX and integration. See the [delivery record](docs/product/DELIVERY.md) for what remains.

| Milestone | Outcome | Effort | Evidence to move on |
|---|---|---:|---|
| M0 · Discovery | Initial product comparison complete, applicant research pending | Run alongside M2 | Record where five applicants struggle with M1 |
| M1 · Proof of concept | **Complete.** Inline editor and local A4 export | Done | Ten browser checks and a [sample PDF](output/pdf/resume-super-sample.pdf) |
| [M2 · Safe drafts and templates](docs/product/M2.md) | Engineering checks passed for save, restore, conflicts and design changes | 8–12 | Load a legacy draft, try a second design, undo and restore in a clean browser |
| M3 · Guided editor | Keyboard and emulated phone paths passed with fictional facts. Applicant sessions pending | 7–10 | Four of five new testers finish unaided in ten minutes using supplied facts |
| M4 · Template gallery and review | Twelve designs in the 72-case PDF and print matrix. Review and reversible fit checked | 8–12 | Every published template passes the PDF matrix and content survives all switches |
| M5 · Local library | Automated checks passed for two tailored copies, Trash and full collection transfer | 5–8 | Create two variants, restore a deleted copy and migrate to another browser |
| M6 · Inclusive beta | Keyboard, browser and throttled lab checks run. Device, screen reader and applicant trials pending | 8–12 | Device, accessibility, performance and applicant trials pass |
| M7 · Public v1 | Public hosting, open repository and optional support | 5–8 | Reproducible build, release checklist, working rollback and owner approval |
| M8 · After launch | Repair the biggest measured failure, then choose an expansion | Days 7, 30, 90 | Publish a short decision record at each review |

The next review focuses on first use, keyboard editing, real phone keyboards and the quality of exported PDFs. Do not treat the original estimates as a countdown to launch.

## Scope decisions

| Priority | Include | Reason |
|---|---|---|
| Required for v1 | Direct editing, accessible section controls, meaningful defaults, safe sample mode, original templates, A4 and US Letter, readable multipage PDF, recovery, portable backups, local copies, mobile editing, launch documentation | Covers the complete application cycle |
| Implemented for validation | Seven templates, style and column controls, spacing suggestions, PDF text checks, job comparison, rich text, writing guidance, saved versions, PDF and DOCX import, Word export, Indonesian controls, cover letters and saved achievements | Check ease of use, fidelity and recovery in realistic tasks |
| Before release | Resolve any data loss, confusing example content, document clipping or blocked mobile and keyboard tasks first | Protect document safety, readability and access |
| Evaluate after v1 | Offline installation | Requires testing the complete export path and app updates offline |
| Requires a separate product decision | Public sharing, account sync, hosted AI, job tracking, third-party template execution | Adds personal data, operating cost or maintenance responsibilities |

**Launch assumptions.** English and Indonesian interfaces, A4 default with Letter available, Latin text for direct download and a visibly explained browser-print route for other scripts. Validate these assumptions with the first cohort. Keep strings translatable. No launch date, license, donation provider, domain or hosting vendor has been chosen.

## How we will know it works

The primary measure is **successful independent export**. In an observed first-use session, count a success when the applicant opens a usable PDF with the requested content and no leftover example details, within ten minutes and without moderator help. The beta target is at least 8 of 10, with at least 4 of 5 on each device group. Time starts at the public entry page. Participants receive prepared facts so this measures the tool, not writing speed.

Also measure whether applicants can tailor a second copy and restore a backup. A click on Download does not establish that a file opened successfully. Use observed tasks and opt-in feedback. No production tracking is required for the plan. [See the test protocol and stop conditions.](docs/product/VALIDATION.md)

## How to use this plan

Use the [delivery record](docs/product/DELIVERY.md) for current risks and evidence. A failed safety check takes priority over new features. Review the applicant and release criteria separately from engineering test results.
