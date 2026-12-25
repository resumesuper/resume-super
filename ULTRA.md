# ResumeSuper development handoff

## Local release preparation

Follow the [release procedure](docs/RELEASE.md) and [current verification record](docs/product/DELIVERY.md). MIT is the selected license. Preserve Git history. The default server and standalone files have AI off. Only the explicit pilot and isolated fixture builds expose sign-in. No publication, remote changes, deployment, spending or outreach is authorized. The briefs below describe earlier development.

## Engineering, community and craft

The owner reopened the catalog after the editor work. Keep all 103 layouts, the original IDs and the [nine collections](docs/GUIDE.md#choose-a-format-for-your-work). Compare designs using the same resume, including the placement of dates, titles, sections and supporting information. Preserve both languages, both document types and both PDF choices. See the [checks and limits](docs/product/DELIVERY.md#engineering-community-and-craft).

## Application walkthrough

Keep the [contact, file import and matching checks](docs/product/VALIDATION.md#recheck-the-application-walkthrough) with the [latest results](docs/product/DELIVERY.md#application-walkthrough). Draft reminders are optional. Check the first suggested example before a rewrite, preserve manual editing and keep the original resume separate.

## Editor 2.1

Keep the [document toolbar and sidebar](docs/product/DELIVERY.md#editor-21) compact. The toolbar changes in place when a field is active. Repeated section names get sidebar numbers only. Preserve the keyboard route and the full-size phone editor.

## Editor 2.0

The owner reopened the editor after the initial freeze. Keep direct page editing, phone confirmation, free exports and local recovery intact. The [delivery record](docs/product/DELIVERY.md#editor-20) covers the toolbar, field tools, formatted exports and picker.

## Approved feature freeze

On 22 December 2026 the owner froze the feature set at `9af8c37`. Focus on validating the [16 application journeys](docs/product/UX-AUDIT.md#journey-coverage), fixing reproducible defects and protecting the existing experience with regression tests. Keep the six AI actions in their local pilot. The development briefs below describe existing work.

The [automated checks](docs/product/DELIVERY.md#approved-feature-freeze) passed. Use the [short release checklist](docs/product/VALIDATION.md#go-or-hold) for the standalone app. Skip the formal beta. The owner can check the main flow alone. Outreach, deployment, public source, licensing and spending still require separate owner approval.

## Application journeys

Use the [audit and release checklist](docs/product/UX-AUDIT.md) and [current measurements](docs/product/DELIVERY.md#first-and-second-applications) when changing a flow. Protect unsaved writing during dismissal. Keep the explicit job handoff through setup in this tab only. Practice comparisons run locally, even for a signed-in applicant.

## Optional AI pilot

The [six AI actions](docs/GUIDE.md#optional-ai-tools) are integrated into local development. The homepage includes a fictional interactive example. **Tailor my resume** connects a reviewed posting to an independent copy and PDF. Guests can finish every step with private edits. **Sign in for AI** in My documents or the editor only checks the allowance. Generation needs separate confirmation each time. Rewrite consent includes one possible automatic retry with identical text. The three daily credits cover validated results. Each model call, including a retry, needs its own reservation against the [9,000-Neuron shared daily budget and per-account limits](backend/README.md#free-tier-controls). Keep the Worker on the dedicated Free account. The earlier briefs below describe the offline baseline.

Keep documents, files, answers, private notes and searches local. **Match with AI** can send up to five reviewed requirements and twelve selected examples after explicit consent. Return only references to those lines or a gap. **Rewrite with AI** may separately share one editable bullet and optional requirement after the writer explicitly consents to that request. The Worker gives the model the reviewed bullet or one sentence from it and up to six words shared with the requirement. Keep the Before/After comparison and approval local. A separate job analysis may send a reviewed posting excerpt. A confirmed public Greenhouse, Lever or SmartRecruiters lookup sends the company and job ID to that board and never starts inference. Keep private credentials outside the checkout and the [Worker](backend/README.md) on the dedicated Free account. See the [tracker](docs/product/AI.md) and [verification record](docs/product/DELIVERY.md#contextual-ai-tailor-mvp) before extending the pilot. Public hosting, payments and release remain on hold.

## Specialized collections

Extend the `c22bbe3` catalog from 40 to 82 designs. Build seven new layouts each for editorial work, portfolios, academic CVs, executives, international applications and entertainment credits. Create original compositions with distinct information hierarchy, professional examples and layouts for longer content. The geographic names identify visual influences. They do not claim government approval or a national standard.

- **Find and try.** Give each new collection a direct route and responsive controls. Compare the same content. Keep the editor and dashboard neutral on first use. Provide English and Indonesian controls and layout guides for both document types.
- **Write.** Let applicants begin with relevant sections such as publications, credits and board appointments. Offer optional project thumbnails across portfolio designs, with explicit inclusion in profile copies. Preserve existing drafts, links, hidden material, and all previous templates.
- **Export and check.** Preserve both PDF styles, browser print, long text, links and section order. Keep per-route startup JavaScript below 50,000 bytes gzip and load optional work on demand. Run the [validation protocol](docs/product/VALIDATION.md), `npm run measure` and `npm run verify` sequentially. Record what was actually tested.

The [delivery record](docs/product/DELIVERY.md#specialized-collections) and [browsing guide](docs/GUIDE.md#choose-a-format-for-your-work) describe the implemented scope. Keep future additions subject to the same visual, content, export and performance checks. User observation remains open.

## Creative Collection

Starting from `c514f98`, make choosing a layout a reason to use ResumeSuper. Grow the gallery to 40 with ten original designs. Keep the existing 30 available with their original IDs and preserve all saved work.

- **Design and discovery.** Muse, Mono, Bloom, Frame, Neo, Forma, Reel, Canvas Pro, Play and Signature span fashion, Swiss typography, illustration, photography, poster design, architecture, production credits, portfolio work, playful graphics and personal branding. Show realistic, work-led examples on the homepage and neutral guides or the applicant’s own words in setup and studio. Support English, Indonesian and both document types.
- **Portfolio.** Give project work a visible place and make Canvas Pro project thumbnails optional, local, portable and reversible. Preserve links and hidden entries. Never copy sample art into a personal resume.
- **Two PDF choices, one draft.** Keep the quick download for the chosen design. Offer a standard single-column resume from the same visible text and links, without pictures or decorative elements. Give matching and standalone letters the same choice. Respect paper size, filenames, sample review, print fallback and keyboard return. Leave the design, content, undo history and saved versions intact. Avoid screening guarantees.
- **Acceptance.** Inspect the rendered collection. Exercise A4 and US Letter, short and long content, links, hidden details, failure paths, reload and backup. Check the 50,000-byte default JavaScript budget. Run `npm run measure` and `npm run verify` sequentially and record the actual [results](docs/product/DELIVERY.md#creative-collection). Keep all work local.

Implemented locally. Open the [Creative Collection](http://127.0.0.1:5173/#creative) or the [project image guide](docs/GUIDE.md#creative-collection). The [verification record](docs/product/DELIVERY.md#creative-collection) separates automated checks from pending applicant sessions.

## Three flagship experiences

Start from `35155c5`. Deliver one local journey across the homepage, dashboard and editor, with all three entry points available independently. Keep the fast blank start, import, letters, twelve existing templates and all saved work compatible.

1. **Guide me.** Ask for facts in plain language, including informal work, projects, volunteering and study. Build a live page as answers arrive. Offer editable, optional wording without inventing employers, numbers or accomplishments. Back, skip and cancel must be safe. Create a draft only on approval.
2. **Template studio.** Expand to 30 distinct designs and at least 50 profession starts across 12 fields. Carry the chosen profession into section suggestions and writing help. Keep visual style independent of profession. Let people try fonts, color and layout against their own content. Use original examples only outside personal drafts. Preserve export quality across paper sizes, long content and letters.
3. **My profile.** Let the applicant choose or build an editable master, then select experience and achievements for a new role. Support optional local job comparison and preview, styling and independent applications. Keep the master intact and respect concurrent edits, hidden fields, sample warnings, Trash, recovery and portable backups. Never send answers or job descriptions to a service or put them in a link.

Use the [shared interface guide](docs/product/DESIGN.md), English and Indonesian, keyboard, narrow screens and reduced motion. Load new work on demand. Check the 50,000 gzip byte default startup script budget. Run isolated browser flows, inspect rendered screenshots, run `npm run measure` and `npm run verify` sequentially, and record results and limits. No public launch, marketing, licensing or donations.

Implemented locally in English and Indonesian. The 103 designs support 63 profession starts across 12 fields. See the [guided paths](docs/GUIDE.md#three-ways-to-get-started), [automated evidence and limitations](docs/product/DELIVERY.md#three-flagship-experiences) and [applicant observation tasks](docs/product/VALIDATION.md#three-flagship-experiences). Suggestions use local wording rules. Public launch and any optional model integration remain outside this assignment.

## Interface redesign

At `aa39d90` the owner approved the desktop study of the dashboard, sorting, navigation, field focus and two-column editing. Use our lightweight design system throughout the existing app. Keep Vite, static HTML, CSS and TypeScript, local assets, old documents, keyboard access and the paper renderer. No framework migration or new dependencies.

1. Establish shared spacing, typography, color, elevation, focus and motion rules. Keep UI defaults separate from resume typography.
2. Build reusable controls for actions, icon buttons, tabs, forms, single-choice menus and dialogs. Support selected, hover, focus, disabled and error states, keyboard dismissal, touch and reduced motion.
3. Apply them to My documents, including setup, empty and populated states, document types, layouts, filtering and sorting, recovery and Trash.
4. Rework the workspace, design, help, review and download controls. Group sections by column, preserve drag and keyboard ordering, keep actions clear of focus rings, text and column boundaries. Keep controls out of output.
5. Carry the same visual identity through the entire homepage tour, anchor menus, calls to action and footer. Keep the original illustrations, content and clean start paths.
6. Have a reviewer outside each implementation inspect rendered states. Measure actual spacing, clipping, active states, keyboard and touch paths, English and Indonesian at narrow and wide widths. Compare script sizes and throttled timing with the last editor run. Verify PDF, printing, backups and migration. Run `npm run measure` and `npm run verify` sequentially and record actual results in [delivery](docs/product/DELIVERY.md).

The six steps are implemented locally. Follow the [interface guide](docs/product/DESIGN.md) for changes and see [results and remaining checks](docs/product/DELIVERY.md#shared-interface-design). All earlier development briefs below provide context. Publication and release decisions remain deferred.

## Editor follow-up

The [editor walkthrough and implementation plan](docs/product/EDITOR.md) follows the document work below. Keep the page central. A new writer should be able to change layouts, reuse a passage, write a letter, check the result and download the right document without leaving the editor.

- Keep the **Tools** tab and the wide-screen writing controls equivalent. Test keyboard focus, phone editing and both interface languages. Preserve a clean start and keep examples opt-in.
- Preview the writer’s own details when available. Preserve formatting and links when moving bullets. Check both columns and make style changes easy to undo.
- Test the visible content of each file. Keep a hidden photo out of previews and outgoing files while retaining the image in the editable backup. Check numbered pages in print, PDF and Word.
- See [editor journeys](docs/product/JOURNEYS.md#editing-on-the-page) for coverage and [delivery](docs/product/DELIVERY.md#editing-on-the-page) for local results and limitations. Applicant observations and physical device sessions remain open.

## My documents and cover letters

Follow the [signed-in comparison and implementation plan](docs/product/DOCUMENTS.md). Make letters a first-class choice, show readable layouts and personal previews, and support finding and reusing work safely. Preserve the local-only data model, old backups, keyboard access, bilingual interface and startup budget.

## Dashboard development brief

Starting at `846a3c7`, extend the homepage handoff into a personal [dashboard](http://127.0.0.1:5173/dashboard/). This assignment includes editor entry, navigation and template previews. Keep the existing homepage tour as a place to explore fictional examples. The phase five scope below is historical.

1. Review the [research](docs/product/RESEARCH.md#dashboard-follow-up) and [full journey](docs/product/JOURNEYS.md). Make My documents a destination from both home and editor, with separate first visit, saved work, search, Trash and recovery states.
2. Use neutral layouts throughout setup, design and blank trials. No example appears automatically. Preserve old bookmarks, opt-in examples and existing work. Canceling a setup must never create a draft.
3. Open the selected resume or its matching letter, rename and tailor safely, and find, back up, restore or remove documents. Finish pending writes before navigation. Validate revisions on every destructive action.
4. Check phone and desktop layouts, keyboard, both languages, blocked storage, browser history, sample isolation and actual output. Run measure and verify sequentially. Maintain the initial script budget and record limitations before any applicant sessions.

## Current handoff

[Home](http://127.0.0.1:5173/), [My documents](http://127.0.0.1:5173/dashboard/) and the [editor](http://127.0.0.1:5173/editor/) use the original development origin. A fresh editor visit opens the dashboard. Keep the homepage’s illustrative gallery separate from the localized guides for all 103 resume and letter designs. A template or start bookmark opens setup on the dashboard. The editor may open a saved example only on explicit selection or reloading that work. Leave prior drafts intact.

The [delivery record](docs/product/DELIVERY.md) covers current and earlier checks. Follow the [roadmap](ROADMAP.md), [journey audit](docs/product/JOURNEYS.md) and [dashboard observation guide](docs/product/VALIDATION.md#dashboard-observation-guide). Public deployment, SEO, marketing, outreach, donations, licensing and release decisions remain deferred.

For phase six, prepare to use the [homepage observation guide](docs/product/VALIDATION.md#homepage-observation-guide) and applicant tasks A–C. Distinguish the [direct editor baseline](docs/product/VALIDATION.md#phase-four-observation-guide), first impressions and timed homepage tasks. The five scripted walkthroughs used fictional applications. Real applicants, on-screen keyboards on physical phones, screen readers and release gates still need independent evidence. No outreach or publication is authorized.

Keep comparisons temporary, writing suggestions optional and old documents readable. Recheck browser Back after leaving an open comparison, delayed file tools after cancellation and concurrent changes during recovery. The [editor guide](docs/GUIDE.md#tailor-and-check-a-resume) gives the steps.

Protect the first application, second copy and browser transfer as the editor evolves. Check all 103 designs with both paper sizes and three document lengths. Check the resume and letter separately, including Word reflow, formatted links, language switching, import review, previous versions and categorized saved content. Treat the original brief below as historical context.

## Phase five development brief

Build a welcoming, original homepage for people who have never written a resume. Show what the existing tools do through fictional examples. Keep changes to the homepage, its tests and documentation. Compare visual concepts, inspect the integrated design at phone and desktop sizes, and refine the result. Keep the existing editor accessible directly and preserve its performance, privacy and data formats.

The owner’s follow-up to the thirteen-section tour asks for clearer navigation, practical comparisons, examples by field, visible pricing and a shorter FAQ. Use the supplied screenshots for design direction. Keep the artwork and copy original and the examples specific to this app.

Keep a floating header with direct access to templates, examples, the comparison and pricing. Features and Help should open by click, touch or keyboard. Keep the language and return controls easy to find. Use these sections in order.

1. Open on a stack of fictional applications. Offer Modern, Bold and Simple with a pause control and a larger preview. Keep both start links in sync.
2. Show all twelve templates with filters, paging, zoom and clean starts.
3. Show Nina’s two jobs before and after formatting. Compare the finished layout with an illustration of its PDF text order. Explain what the actual check in Review does and why results can vary across applicant tracking systems.
4. Let visitors edit Jamie’s practice line, preview it in place and return to editing.
5. Introduce eight tools with original illustrations and links to their examples.
6. Let visitors change the type, color and layout of Amina’s resume.
7. Compare drafts with specific examples from several occupations.
8. Show Ravi’s skills moving from page two to page one and back.
9. Let visitors remove a repeated bullet from Maya’s resume and check it again.
10. Compare Olivia’s skills against either of two job postings.
11. Open a matching resume and cover letter.
12. Compare Alex’s original resume with the copy for a café or store. Highlight what moves into first place.
13. Browse nine examples by field or career stage. Pair each with a writing tip, an enlarged preview and a way to start with the layout alone.
14. Show where drafts live and how to move a private backup.
15. Make the zero price explicit for templates, extra pages, copies, letters and downloads. Help people choose PDF or Word. Keep actual downloads inside the editor.
16. Answer ten practical questions using real control names. Use two independent columns on desktop and reveal the second group on demand on phones. Repeat the clean start and import actions.

Group useful links and credits in the footer. Describe open source as planned until the owner publishes the code and chooses a license. Keep those future links out of the live navigation until they have real destinations.

Keep wave motion subtle, tied to native scrolling and separate from reading and input. Disable automatic motion for reduced-motion preferences. Never use real drafts to populate examples.

### Continuing requirements

1. **First impression.** Use a luminous gradient, readable type and an original illustration built around an example resume. Make a clean start, PDF or Word import and returning to local work obvious. Say what is free and where drafts live.
2. **Template gallery.** Show all twelve existing templates. Offer first-job and column filters, larger previews, zoom and direct starts. Leave existing work intact.
3. **Learn by doing.** Show how to choose a design, write a stronger line and preview the finished result. Avoid sample downloads. Keep example changes out of personal drafts and the library.
4. **Features and support.** Make the job comparison, writing check and saved copies easy to reach from the feature index. Let visitors switch between the matching letter and resume in one preview. Use restrained motion to draw attention to each result and show the finished state with reduced motion. Explain free downloads, editable Word files, privacy, local backups and limits. Include concise answers to common questions and a clear final action. Avoid fabricated reviews, usage figures and hiring claims.
5. **Integration.** Serve the homepage at `/` and the editor at `/editor/` on the original development origin. Preserve bookmarked editor actions. Support English and Indonesian, keyboards, touch, narrow layouts, zoom and reduced motion. Never expose personal document details on the homepage. Defer editor and file code until needed.

The UI/UX, frontend, storage, PDF and QA specialists own separate reviews and implementation areas. The lead owns design selection, navigation, integration, tests and local commits. Exercise a first application from the homepage, import, a return visit and safe second copies with fictional data. Check initial requests and the 50,000 gzip byte JavaScript budget for both entries. Run `npm run measure` and `npm run verify` sequentially. Record actual evidence and keep real applicant and device validation open.

## Phase four development brief

Make the existing editor easier to understand and trust. Run five independent walkthroughs with fictional data in isolated profiles. Capture what goes wrong, fix the highest impact problems and repeat the affected steps on the integrated build. Keep the seven designs, language choice, shortcuts, free exports and local recovery intact. Leave marketing, the website, SEO, donations, licensing, deployment and outreach on hold.

1. **First use.** As a graduate with no paid experience, recognize the example, choose a suitable starting order, enter real fields and finish without sample text or a photo. Make the invitation to start obvious on the first screen.
2. **Editor refinement.** As a retail worker, edit contact and job details, find a section, correct a mistake and review the result. Reduce unnecessary steps, distracting controls and ambiguous labels. Check keyboard focus and empty states.
3. **Template quality.** As a career changer, compare layouts and inspect the selected design with realistic content. Check short and long names, columns, page breaks, links, hidden sections and photos. Keep the gallery, editor, print and selectable PDF consistent.
4. **Mobile experience.** As an Indonesian applicant, complete a resume in a narrow viewport. Check field progression, cancel, rotation, zoom, preview and export. Test the equivalent paths in English.
5. **Reliability.** As a returning applicant, tailor two copies, reopen them, undo a change and transfer the collection. Stress slow saves, concurrent tabs, canceled actions and recovery. Confirm that the original and exported content are correct.

The UI/UX lead, frontend, template and PDF, storage and QA specialists work on separate files. The product lead owns shared commands, the integrated walkthroughs, sequential suites and commits. Record specific evidence in [delivery](docs/product/DELIVERY.md). Run the 42-case output matrix, `npm run measure` and `npm run verify`. Keep initial JavaScript below 50,000 gzip bytes. Five-second recognition and independent completion by 8 of 10 applicants in ten minutes are [human validation goals](docs/product/VALIDATION.md). Do not infer them from scripts.

## Phase three development brief

The owner approved the four improvements below and an editor usability pass. Keep applicant data on the device, require no paid service, and keep all downloads available without a check or a score. Public website development, SEO, launch, donations and marketing remain on hold.

1. **Review.** Flag readability, incomplete descriptions, inconsistent formatting and possible parsing problems. Explain each concern, point to a specific field or setting where possible, and let the applicant decide. Check only printable content. Avoid hiring predictions or a fabricated applicant tracking score.
2. **Job comparison.** Compare a pasted job description with the visible resume. Distinguish phrases already used from possible gaps, state the limits of word matching and discourage invented skills. Keep the posting out of drafts, backups, logs and requests. Clear it on exit.
3. **Personalization.** Extend the available fonts and colors and offer portrait shapes, section icons and heading styles. Preserve defaults for existing drafts. Test reload, undo, backup, export and rejection of unrecognized settings. Keep text selectable and icons decorative.
4. **Writing help.** Highlight weak or repetitive wording and show action verbs and concrete occupation-specific examples. Make advice relevant to the selected field. Never insert sample facts into a personal document automatically.

The UI/UX lead owns the first-use and mobile experience. Frontend engineering owns the local comparison. PDF and template engineering owns rendering. Storage and data reliability reviews persistence and privacy. QA and accessibility checks the integrated workflows independently. The lead owns commands, shared UI, review, writing assistance, acceptance and local Git commits. Rotate assignments across available slots.

Review the real interface at desktop and phone widths using isolated profiles and fictional documents. Include keyboard, touch, English and Indonesian flows. Re-run the existing regression matrix, measure performance against the 50,000 gzip byte initial JavaScript limit, run `npm run verify` and document the evidence. Keep applicant and physical-device validation separate.

## Phase two development brief

Start from the verified local editor at `e0467c9`. The owner approved all three priorities below. Keep the earlier applicant journeys and recovery guarantees as regression criteria. Marketing, SEO, donations, hosting and release decisions stay deferred.

1. **Editor experience.** Let people emphasize selected text, use italics and attach safe links on desktop and touch. Preserve formatting in history, backups, print, PDF and Word. Offer typeface selection, useful page-break feedback, contextual writing help and complete fictional examples for first applications and experienced applicants. Keep previous saved versions available across reloads, with a way to inspect and recover one.
2. **Design flexibility.** Add original two-column and sidebar options. Keep the header legible, let people move sections between columns and tune line and letter spacing. Preserve natural reading order and accurate page boundaries on both paper sizes. Compare all seven designs with short, medium and long content.
3. **Practical productivity.** Read text from PDF and DOCX locally, review the result before creating a new draft and handle unreadable input without losing work. Generate editable Word files. Pair a matching cover letter with each resume, make achievements reusable and offer an Indonesian interface. Keep the person's wording intact when switching languages.

Use the five roles in [delivery status](docs/product/DELIVERY.md), rotating active assignments as needed. The lead owns shared commands, format validation, integration and sequential test runs. Check the initial compressed bundle against 50,000 bytes and load expensive document tools only on demand. Exercise keyboard, responsive, invalid-input, privacy and cross-profile cases with synthetic documents. Record the tested limits of document conversion and distinguish automated evidence from observed applicant or device sessions.

## Original development handoff

> Take over ResumeSuper as product and engineering lead. Read AGENTS.md and ULTRA.md, then execute the development brief in this repository. Spin up a dedicated UI/UX lead and delegate independent engineering and QA work. Own the decisions, integration, tests and local Git commits. Work through the full brief without stopping at a plan. Keep marketing, SEO, donations and publishing on hold.

## Where to begin

The working alpha is already committed on local `main`. The original application checkpoint is `96d1384`. Start from the current working tree and inspect subsequent commits. The owner wants an easy, fast editor for non-technical users and does not want to coordinate agents.

1. Read [delivery status](docs/product/DELIVERY.md), [roadmap](ROADMAP.md) and [applicant tasks A–C](docs/product/VALIDATION.md). Use [research](docs/product/RESEARCH.md) for design context. Its prototype observations describe an older version.
2. Check the [homepage](http://127.0.0.1:5173/) and [editor](http://127.0.0.1:5173/editor/). If needed, run `npm run dev -- --host 127.0.0.1 --port 5173 --strictPort`. For a clean checkout, see [setup and verification](README.md). Existing dependencies and test browsers may already be available.
3. Walk through the product with synthetic resumes in isolated browser profiles before changing it. Check a fresh visit, a return visit, a phone-sized viewport and keyboard-only operation. Capture the most consequential failures and their causes. Fix any reproducible data loss, privacy issue or broken export first.

The alpha supports on-page editing, mobile field controls, five templates, A4 and US Letter, PDF download and print fallback, review, a local library, backups, Trash and conflict recovery. The starting baseline is 45 Chrome tests plus seven portable workflows in each of WebKit and Firefox. Preserve the coverage and add regression cases. Passing automated tests does not establish applicant usability.

## Team and assignment

Launch the UI/UX lead first. Use available parallel slots for independent work and reuse them as tasks finish. Agree on interfaces before changing shared files.

| Owner | Work |
|---|---|
| Product and engineering lead | Own the user journey, shared commands in `src/app.ts`, integration, scope decisions, performance, final verification, documentation and commits. |
| UI/UX lead | Inspect desktop and phone interactions. Improve hierarchy, labels, touch, focus and accessibility. Own the agreed UI, CSS and touch files. Review the integrated result at the end. |
| Draft and recovery engineer | Exercise concurrent and interrupted writes, migration, backup and restore, library and example separation. Own storage, session, backup and library files. |
| PDF and QA engineer | Check rendered output and print across designs and paper sizes. Own layout, templates, PDF and corresponding tests. After integration give an independent reviewer the three applicant tasks. |

## Finish the development work

Work through these outcomes in order of user impact. Verify suspected gaps in the running build. Keep working interactions intact and avoid unrelated rewrites.

1. **First application.** Make the path from example to a clean personal draft obvious. Support template choice, first job and experienced sections, returning drafts and backup restore. Improve guidance for empty fields without inserting invented content. Check the risk of exporting an edited example when someone changes only a role or bullet. Keep intentional example downloads possible. Complete task A using the keyboard and again in mobile emulation.
2. **Confident editing.** Make add, edit, reorder, hide, recover, undo and redo discoverable on both desktop and touch. Check caret and scroll restoration, dialog focus, keyboard traps, zoom, narrow screens, photo actions and long pasted text. Ensure review links land in the intended field. Confirm page-fit suggestions preserve words, show the layout changes and undo in one step.
3. **Safe second application.** Run tasks B and C end to end. Exercise two tailored copies of one master, a deletion and recovery, a full collection backup and a restore in an independent profile. Compare hidden content, photos, style, paper size and original text. Test concurrent saves and failed writes, including an emergency backup. Keep deterministic regression tests for failures found.
4. **Trustworthy output.** Keep the 30-case comparison across five designs, two sizes and three content lengths. Inspect rendered PDF pages for clipped or overlapping text, isolated headings, long links and photo placement. Verify fallback and retry paths. Check reading order against extracted PDF text. Keep empty hints, hidden content and controls out of the output.
5. **Speed and accessibility.** Check cold and repeat export time separately, initial JS size and input latency on a three-page document. Test keyboard navigation, visible focus, accessible names, recovery announcements and contrast. Use [the quality targets](docs/product/VALIDATION.md). Label the device, browser, measurements and limits.

## Completion and reporting

- Run targeted tests, then `npm run verify`. Check the final state visually on desktop and mobile. Verify that local commits contain only intentional changes. Keep running independent work if a particular test requires unavailable hardware or participants.
- Update [delivery status](docs/product/DELIVERY.md) with fixes, evidence, remaining risks and unverified gates. Preserve the distinction between implemented features, automated checks and observed human tasks. Physical iPhone and Android, screen readers, real applicant trials and a staged rollback remain unverified at handoff.
- Report the working local URL, key improvements, test results and commit IDs. State any genuine blockers precisely. Do not publish or contact people. The earlier public-site experiment is parked locally under `tmp/deferred/site/`, outside Git and the build. It is unnecessary for development.
