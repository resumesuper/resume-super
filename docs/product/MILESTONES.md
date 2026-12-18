# Milestones from discovery to v1 and beyond

[Roadmap](../../ROADMAP.md) · [Development status](DELIVERY.md) · [M2 backlog](M2.md) · [Release checks](VALIDATION.md)

The maintainer owns product scope and release decisions. The developer owns the working demo, migrations and automated tests. A design or QA reviewer owns independent task observation and the device matrix. One person can perform multiple roles, but the developer's own run cannot replace a first-time applicant session.

## M0 · Discovery and baseline

**Status** — Competitor research complete. Applicant baseline outstanding. Run this in parallel with M2 using the M1 experience.

- Use the [research findings](RESEARCH.md) and observe five non-technical applicants. Include a student with no paid experience, a returning applicant and at least two people who normally apply by phone.
- Ask them to start, edit, review and open a PDF using the same supplied facts. Record the first wrong turn, requests for help, time and any stray sample data.
- Rank issues by damage first, then by how many people encountered them. A single case of lost work outranks a repeated cosmetic complaint.

**Exit** — Five anonymous observations, the three biggest obstacles, and a decision about each before M3. The plan contains hypotheses until these sessions happen.

## M1 · Editor and PDF proof of concept

**Status** — Complete for the prototype. Keep it working as later milestones land.

The original M1 build supported inline fields, bullets, section controls, ordering and visibility, adjustments to styling, photos, undo and redo, one locally saved draft, preview and multipage A4 export. The [project guide](../../README.md) records the scope and [browser suite](../../tests/editor.spec.ts) exercises ten scenarios. It had one design, and printing handled text outside the direct exporter’s supported font.

**Evidence** — The prior production run passed ten tests. The initial JavaScript bundle measured about 13 KB compressed. The export module was about 505 KB compressed and loaded on demand. Local Chrome timings are a development baseline only.

## M2 · Safe drafts and interchangeable templates

**Engineering checks passed.** See [the current build](DELIVERY.md) for later features and open release checks. The original estimate was 8–12 developer days.

Preserve the existing draft, separate examples from real content and give each personal resume its own identity. Add a portable backup, recovery and a simple switcher. Extract a common layout contract and prove it with two genuinely different designs. Keep Vite, TypeScript, static hosting and browser-side export while the evidence supports them.

**Exit demo** — Open a previous draft, back it up, try another design, cancel, apply and undo. Restore the backup into an empty browser. Open a matching PDF with no missing fields. Simulate a stale tab and a failed save. Neither silently replaces an existing draft. [Full backlog and test cases](M2.md).

## M3 · Guided editor alpha

**Depends on** M2 and the M0 findings. **Estimate** 7–10 days.

- Offer a recommended template, browse, or restore. Show “Continue editing” first if a draft exists. Keep the example an explicitly labeled sandbox.
- Offer First job, Experienced and default section choices. First job starts with education, projects, skills and volunteer work. Experienced starts with work. Use the same underlying fields for all paths. Reordering an existing draft requires confirmation and must preserve text.
- Show one contextual example for the focused empty field. A bullet prompt can ask what changed and who benefited. Never invent a result or require a metric.
- Make add, duplicate, move, hide, restore and remove discoverable beside the section or entry. Support inline corrections, sensible multiline paste, undo, plain links and visible focus. Replacing text should leave the cursor where the user expects.
- Display where the draft lives, and provide a backup action near that message. Keep Preview and Download visible. Introduce touch editing here and test it again in M6.

**Exit demo** — Four of five fresh applicants complete [task A](VALIDATION.md) in ten minutes with no moderator intervention. Nobody exports an unintended example. A keyboard-only tester can complete the same task. Re-test a failed flow before adding more templates.

## M4 · Gallery, review and PDF quality

**Depends on** M3. **Estimate** 8–12 days. Includes the two M2 designs.

| Template | Use | Layout requirement |
|---|---|---|
| Classic | General use | Evolve the existing one-column template, photo optional and off for new drafts |
| Compact | Longer work history | Tighter hierarchy, plain header, company and dates arranged differently |
| Graduate | First job | Prominent education and projects, room for coursework, no dependency on paid jobs |
| Editorial | Experienced professionals | A more formal typographic hierarchy and clear longer descriptions |
| Studio | Portfolio-oriented roles | Emphasize projects, links and an optional photo while keeping linear text order |
| Duo | A longer project list alongside qualifications | Two columns split 58/42 with a full-width header |
| Rail | Detailed employment history with short supporting sections | A 68/32 layout with a tinted sidebar |

- Show a small gallery with realistic thumbnails, use cases and a recommended starting point. Let someone preview their own content before switching. Where a template suggests an order, apply it only to a new document or by explicit choice.
- Add Letter alongside A4. Offer readable type sizes, spacing, margin presets and contrast-checked accents. Keep pagination automatic with no artificial page cap. Never delete words to fit. A fit suggestion must disclose its changes and undo in one step.
- Review locally for likely mistakes such as missing contact details, incomplete dates and invalid links. Provide a short reason, jump to field, edit or dismiss. Make warnings optional. Block only unusable or empty output and direct users to a recovery path.
- Offer an expected reading-order view if feasible. Test separately against extracted PDF text. Distinguish unsupported fonts, missing assets and layout overflow in error messages. Keep the draft editable after every error.

**Exit demo** — Every released design passes [the PDF matrix](VALIDATION.md) at both paper sizes. Switching designs preserves hidden content, visible content, order and media. For Duo and Rail check main then side on each sheet, including when one column finishes early.

## M5 · Local library and job-specific copies

**Depends on** M2 storage and M4 template identifiers. **Estimate** 5–8 days.

- Turn the compact switcher into My resumes with previews, last edited time, rename, duplicate and resume editing. “Tailor a copy” opens an independent draft with its own history and filename. No tags or folders until search becomes difficult.
- Add recoverable deletion, an explicitly confirmed permanent delete and a clear way to remove local data on shared devices. Explain what remains in exported files. Never auto-purge a user's only saved version to make room.
- Restore one resume or an entire collection into new IDs. Show contents, duplicates and errors before confirmation. A backup includes hidden content and photos, so warn before saving or sharing it.
- Detect concurrent editing and unavailable storage, surface unsaved changes, and allow an emergency file backup even when persistence fails.

**Exit demo** — Create a master and two tailored copies, edit and delete one, recover it, close the browser and restore the collection elsewhere. Compare all three to the originals, including photos and hidden fields. Verify deleting one copy cannot affect another.

## M6 · Device, accessibility and performance beta

**Depends on** M5. **Estimate** 8–12 days.

- On small screens, tap the actual field to edit at a readable size above the software keyboard. Provide a clear Done action, a way back to the same location and visible controls without hover. Verify long text, paste, selection, orientation changes and sharing or saving the PDF.
- Check keyboard-only completion, screen-reader names and announcements, contrast, focus after dialogs, invalid input and zoom. Always provide a non-drag action.
- Test all target engines. Keep PDF code out of the initial bundle, load only necessary fonts and template assets, and check an ordinary phone under throttled network and CPU conditions.
- Conduct the observed beta and log results with the [release checks](VALIDATION.md). Fix high-severity failures and rerun affected tasks.

**Exit demo** — Pass the applicant, accessibility, performance and device gates. Report the test matrix with browser versions, device names and exceptions. Any untested critical path remains open.

## M7 · Public website and open-source release

**The local homepage is implemented. Publishing remains on hold.** The gallery shows all twelve layouts, including Folio, Signal, Ledger, Atlas and Journal added after M4. Check the thirteen sections, the style selector, the feature index, the original and copy comparison, file guidance, app help and reduced motion. See the [homepage direction](../../ROADMAP.md#homepage-direction) for the first screen and first-use checks.

**Depends on** M6. **Estimate** 5–8 days. Start writing public copy and contributor guidance during beta.

| Surface | Ship at launch |
|---|---|
| Home and template gallery | Static HTML with clear examples, free/no-account promise, template previews and a direct path to the editor |
| Template detail | One unique page per released design with use case, sample, layout trade-offs and “Use this template”. Keep a returning draft safe on entry. |
| Editor and documents | Private workspace, excluded from indexing. No personal data in public HTML, page titles, links, analytics or error reports. |
| Help and trust | Start, backup, restore, delete, browser-print fallback, supported characters, local storage limits, privacy, accessibility and contact or issue routes |
| Project and support | Source link, build guide, release notes, costs, contribution guide and an optional external donation link |

Generate public page titles, descriptions, canonical links and a sitemap for the chosen domain. Verify direct navigation, links and previews with JavaScript disabled on public pages. Keep the current static approach. [Google’s JavaScript guidance](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics) supports pre-rendered public content.

**Open-source release.** Select the project license with the owner before publishing. Recommend MIT if broad reuse is the goal. Review [GitHub’s licensing guide](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/licensing-a-repository), third-party notices, asset provenance and sample data. Include contribution and vulnerability reporting instructions, test commands, a template guide, a changelog and reproducible release instructions. Never ask for real resumes in public issues.

**Funding.** Plan for zero donations. Start with static hosting and no per-export service. Set a recurring cost ceiling with the owner and review expenses monthly. Use one provider after approval. Keep the donation link in the footer and an optional dismissible message after successful generation. Do not delay the file, infer a completed download or transmit resume data to the provider. No paid advantage.

**Exit demo** — A clean checkout builds and a fresh visitor can start from an indexed template page, export and leave. Rehearse deployment and rollback on test data. The owner approves public release, repository visibility, license, domain and any donation destination before activation. See the [go/no-go checklist](VALIDATION.md).

## M8 · Operate, learn and expand

**Day 7.** Review broken exports and lost-draft reports first. Reproduce with fictional data, issue fixes and update known limitations. Review hosting cost and time spent on support.

**Day 30.** Repeat first-use and repeat-application tasks. Compare with the beta. Choose one improvement using observed failure frequency, severity and maintenance cost. Publish aggregate findings without any resume data.

**Day 90.** Review the improvement against the same task. Keep, revise or remove it. Decide whether to expand based on evidence.

The first four candidates below moved into the second engineering phase. Use these questions to evaluate the local implementations with applicants. Offline installation remains deferred.

| Capability | User need to check | Boundary |
|---|---|---|
| Import PDF or DOCX | Applicants with a prior resume repeatedly abandon retyping | Local parsing first. Show uncertain matches and unassigned text. Review before creating a new draft. |
| Word export | Applicants report employers requiring editable files | Validate text, lists and reading order in common office apps. Explain possible reflow. |
| Indonesian interface and examples | Indonesian-speaking testers struggle with English labels or examples | Translate controls and headings with native review. Preserve user-entered content. |
| Cover letters or reusable bullet library | Repeat applicants spend significant time recreating these in another tool | Reuse local documents and the export system. Keep the main editor focused. |
| Offline installation | Applicants repeatedly lose access during editing or export | Cache the full export path, test offline and plan safe app updates. |

Hosted AI, account sync, public links, job tracking and community code execution require separate proposals covering actual demand, privacy, abuse cases, operating cost and a way to opt out. Keep the core resume flow independent of them.
