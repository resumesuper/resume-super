# ResumeSuper product roadmap

**18 December 2026 · Development first · Local editor build under validation**

[Current build and test results](docs/product/DELIVERY.md) · [Open the local editor](http://127.0.0.1:5173/)

The editor now includes draft recovery, five layouts, direct PDF export, mobile editing and a library. Work on the website, SEO, marketing and donations is paused. The milestone criteria below distinguish implemented features from outcomes that still require applicants and physical devices.

[Product research](docs/product/RESEARCH.md) · [Milestones and acceptance criteria](docs/product/MILESTONES.md) · [M2 implementation backlog](docs/product/M2.md) · [Usability and launch checks](docs/product/VALIDATION.md)

## The product decision

**Make a first resume easy to finish and a second version safe to create.** Someone with a short work history should be able to choose a suitable starting point, edit the actual page, check the result and leave with a clean PDF. When a different job opens up, they should be able to tailor a copy without risking the original.

Our primary audience is a first-time or occasional applicant who is unsure what belongs on the page. A returning applicant who has a master resume is the second audience. Test both with people outside software and design. A career-management suite is outside the first release.

**The commitment** is free and open-source software, no required account, no watermark, no paid templates or page quotas, and optional donations. Store drafts in the browser by default. Never require a donation, survey, email or sign-in to finish a download.

## The experience we want

1. **Start.** Show a recommended template with a realistic preview, a way to browse alternatives and a way to open a saved backup. Returning visitors can continue their last draft in one click.
2. **Choose a starting order.** Offer “First job”, “Experienced” or “Start with default sections”. First job puts education and projects above work history. This is one optional choice, reversible later.
3. **Write on the page.** Click or tap the name, heading or bullet. Examples sit beside empty fields. Keep advanced options behind Design. Never seed a real draft with someone else's claims or photo.
4. **Make it fit.** Show what moves to page two when trying a different look. Let the user keep two pages, reduce spacing within readable limits, or cancel. Preserve every word.
5. **Review and download.** A short, optional check links directly to fixes. Preview hides empty content. Download produces selectable text in reading order. Keep an editable backup available separately.
6. **Apply again.** Duplicate a master, rename the copy, tailor a few lines, export. Keep the original intact. Offer a quiet support link after export.

## Phase two · Approved for development

The owner moved the following work into the local editor before release. Each priority builds on the existing first application, tailored copy and backup journeys.

| Priority | Applicant outcome | Acceptance evidence |
|---|---|---|
| 1 · Editor | Learn from complete examples, emphasize text, link to work, spot overflow and recover earlier work. | Keyboard and touch edits, print and PDF links, page-break review, reload and restore. |
| 2 · Design | Try two additional professional layouts, choose a typeface, set line and letter spacing and move sections between columns. | Seven designs × two paper sizes × three lengths, plus template cancellation, undo, hidden content and long fields. |
| 3 · Productivity | Bring a PDF or Word resume, review the text locally, reuse achievements, prepare a matching letter, download editable Word files and work in Indonesian. | File round trips, rejection and cancel paths, hidden text checks, persistence, language switching and independent review. |

Keep existing drafts readable, protect originals on import and keep file processing in the browser. [The engineering brief](ULTRA.md) sets out the full scope. The release gates below still apply.

## Delivery sequence

The effort column preserves initial estimates in developer days. Development ran in parallel across storage, templates, UX and integration. See the [delivery record](docs/product/DELIVERY.md) for what remains.

| Milestone | Outcome | Effort | Evidence to move on |
|---|---|---:|---|
| M0 · Discovery | Initial product comparison complete, applicant research pending | Run alongside M2 | Record where five applicants struggle with M1 |
| M1 · Proof of concept | **Complete.** Inline editor and local A4 export | Done | Ten browser checks and a [sample PDF](output/pdf/resume-super-sample.pdf) |
| [M2 · Safe drafts and templates](docs/product/M2.md) | Engineering checks passed for save, restore, conflicts and design changes | 8–12 | Load a legacy draft, try a second design, undo and restore in a clean browser |
| M3 · Guided editor | Keyboard and emulated phone paths passed with fictional facts. Applicant sessions pending | 7–10 | Four of five new testers finish unaided in ten minutes using supplied facts |
| M4 · Template gallery and review | Five designs passed 30 print and PDF comparisons. Review and reversible fit checked | 8–12 | Every published template passes the PDF matrix and content survives all switches |
| M5 · Local library | Automated checks passed for two tailored copies, Trash and full collection transfer | 5–8 | Create two variants, restore a deleted copy and migrate to another browser |
| M6 · Inclusive beta | Keyboard, browser and throttled lab checks run. Device, screen reader and applicant trials pending | 8–12 | Device, accessibility, performance and applicant trials pass |
| M7 · Public v1 | Deferred website, open repository and optional support | 5–8 | Reproducible build, release checklist, working rollback and owner approval |
| M8 · After launch | Repair the biggest measured failure, then choose an expansion | Days 7, 30, 90 | Publish a short decision record at each review |

The next review focuses on first use, keyboard editing, real phone keyboards and the quality of exported PDFs. Do not treat the original estimates as a countdown to launch.

## Scope decisions

| Priority | Include | Reason |
|---|---|---|
| Required for v1 | Direct editing, accessible section controls, meaningful defaults, safe sample mode, original templates, A4 and US Letter, readable multipage PDF, recovery, portable backups, local copies, mobile editing, launch documentation | Covers the complete application cycle |
| Target for v1 | Five templates total, reversible spacing suggestions, a plain-text reading-order view, worked examples for first-job and returning applicants | Improves confidence and choice |
| First cuts if behind | Release three verified single-column designs and defer the other two. Keep page warnings and manual spacing if automatic fitting is unreliable. | Protect document safety, readability and mobile access |
| Evaluate after v1 | Assisted PDF or DOCX import, editable Word export, Indonesian localization, matching cover letters, reusable bullet library, offline installation | Each needs a demonstrated user problem and its own quality checks |
| Requires a separate product decision | Public sharing, account sync, hosted AI, job tracking, third-party template execution | Adds personal data, operating cost or maintenance responsibilities |

**Launch assumptions.** English and Indonesian interfaces, A4 default with Letter available, Latin text for direct download and a visibly explained browser-print route for other scripts. Validate these assumptions with the first cohort. Keep strings translatable. No launch date, license, donation provider, domain or hosting vendor has been chosen.

## How we will know it works

The primary measure is **successful independent export**. In an observed first-use session, count a success when the applicant opens a usable PDF with the requested content and no leftover example details, within ten minutes and without moderator help. The beta target is at least 8 of 10, with at least 4 of 5 on each device group. Time starts at the public entry page. Participants receive prepared facts so this measures the tool, not writing speed.

Also measure whether applicants can tailor a second copy and restore a backup. A click on Download does not establish that a file opened successfully. Use observed tasks and opt-in feedback. No production tracking is required for the plan. [See the test protocol and stop conditions.](docs/product/VALIDATION.md)

## How to use this plan

Use the [delivery record](docs/product/DELIVERY.md) for current risks and evidence. A failed safety check takes priority over new features. Review the applicant and release criteria separately from engineering test results.
