# ResumeSuper journey audit and release checklist

**Feature freeze.** The [refinement checklist](REFINEMENT.md) records the subsequent walkthroughs, decisions, evidence and open questions. This earlier audit remains a baseline.

**21 December 2026 | Local pilot.** Start with the [first applicant test](../../tests/ai-first-application.spec.ts), [delivery evidence](DELIVERY.md#first-and-second-applications) or [applicant protocol](VALIDATION.md#moderated-sessions).

**Decision.** Ready for an observed pilot. Keep public launch on hold. The outcome to measure is whether a first-time applicant can finish a truthful PDF, tailor a second application and still find the original. The next priority is observing where people get stuck.

## What we examined

The baseline was `742892e`. Independent agent reviews covered product research, interaction design, interface language, keyboard access and recovery. Integration included a separate review of the new changes. The reviews combined source inspection, test evidence and isolated browser journeys with fictional information. These are team assessments. We have no applicant interviews, physical device observations, conversion rates or retention data yet.

| Priority | What happened | Decision and verification |
|---|---|---|
| 1 | A first visit defaulted to a sample. Switching to import lost the pasted job even if the file picker was canceled. | Lead with import and creation. Keep the posting in memory through setup and provide a visible return and clear action. Check cancellation, completion, blank resumes, unrelated drafts and reload. |
| 1 | Practice could use a real credit for a result the writer could never download. | Use the device for practice, including when signed in. Check that no AI prompts, credit charges, saved drafts or exports occur. Importing a public job link still requires an explicit request to the job board. |
| 1 | Leaving guided writing, corrected import text or a letter plan could silently discard work. | Ask before discarding edits. Return focus to the field on cancellation. Leave untouched screens without a warning. Add no autosave of answers or unpublished notes. |
| 2 | Three choices competed before applicants understood what each would share. Reviewing five requirements and eight examples on a phone took over three panel heights. | Keep local comparison and matching visible. Move job-only analysis under a disclosure. Show sign-in before the selection, show all text to be sent, and group long results into expandable requirements. |
| 2 | A selected profession or design could be lost between preview, comparison and writing. My profile and job tailoring sounded interchangeable. | Carry explicit choices to the next step. Use My profile for reusable experience and Tailor my resume for a separate application. Preserve a neutral default for new visitors. |
| 2 | A keyboard user could encounter 164 template controls before reaching backup tools. Review placed Preview below all issues. Image failure recovery required leaving the dialog to find an alternative. | Offer a skip button, announce filtered counts, show page count and Preview first, and offer a one-column PDF without images directly after a photo failure. Preserve the requested filename. |

### How other products informed the decisions

- [Teal](https://www.tealhq.com/tool/resume-job-description-match) describes a comparison that surfaces job language and gaps. Our review asks which real example supports each requirement and allows a blank answer.
- [Reactive Resume](https://rxresu.me/) describes editing beside a live page and choosing whether to accept assistance. Keep changes on the page or in a reversible before-and-after review.
- [Novorésumé](https://novoresume.com/resources/features/ai-resume-builder) describes writing support by section. We limited the rewrite action to one approved bullet and kept the applicant in control of the facts.

These are public feature descriptions. We did not run a competitive usability study or verify anyone's claims about hiring outcomes.

## Journey coverage

Use the first column as an application task. The second records the product decision and exception to exercise. The final column points to repeatable checks for that path. Automated checks verify specific behavior. Observe applicants to learn how easily someone can discover it.

| Journey | Decision and failure to check | Evidence |
|---|---|---|
| Find a first step | Start blank, import or answer questions. Check returning visitors, language switching, demo isolation and small screens. | [Discovery](../../tests/home-discovery.spec.ts), [returning visitors](../../tests/home-returning.spec.ts), [demo](../../tests/home-ai.spec.ts) |
| Choose a layout | Keep the role when enlarging and comparing an industry example. Use neutral choices if a different design is selected. Verify the template persists into the guide. | [Gallery](../../tests/home-gallery.spec.ts), [home journey](../../tests/home-journey.spec.ts), [Studio](../../tests/studio.spec.ts) |
| Start without work history | Use projects, study or family responsibilities. Preview, skip, return to the prior answer and cancel. Never add a suggested achievement without approval. | [Interview](../../tests/interview.spec.ts), [coaching](../../tests/ai-coach.spec.ts) |
| Import a resume | Check PDF and Word text locally. Preserve unfamiliar lines and explain when the text lacks recognizable examples. Try a scan, password, invalid archive and canceled correction. | [Import](../../tests/import.spec.ts) |
| Manage documents | Find a draft, use a saved passage, rename a copy, recover from Trash and distinguish resume, paired letter and standalone letter. | [Access](../../tests/dashboard-access.spec.ts), [documents](../../tests/dashboard-documents.spec.ts), [saved content](../../tests/saved-content.spec.ts) |
| Reuse experience | Choose the source for My profile. Check hidden entries, exclusions and stale copies before creating a new resume. | [Career profile](../../tests/career-profile.spec.ts), [job filtering](../../tests/ai-tailor.spec.ts) |
| Edit on the page | Change a line, replace a link, reorder sections, undo, cancel a phone edit and restore keyboard focus. | [Writing](../../tests/editor-writing.spec.ts), [touch](../../tests/touch.spec.ts), [formatting](../../tests/format.spec.ts) |
| Customize and fit | Compare a design, undo a preset, adjust typography and paper, add or hide a photo and check pagination. | [Workbench](../../tests/workbench.spec.ts), [media](../../tests/project-media.spec.ts), [pages](../../tests/page-controls.spec.ts) |
| Sign in or stay private | Login checks quota. Reject stale responses after cancellation or an account change. Keep guest routes available during failures, depleted personal credits or shared limits. | [Account](../../tests/ai-account.spec.ts), [Worker integration](../../backend/tests/budget.browser.mjs) |
| Understand a job | Paste text or confirm a supported lookup. Check a blocked URL, long posting, role selection, submission instructions and a second listing. | [Imports](../../tests/ai-import.spec.ts), [opportunities](../../tests/ai-opportunities.spec.ts), [priorities](../../tests/job-priority.spec.ts) |
| Tailor my resume | Compare privately or choose what to send. Check redactions, missing evidence, wrong matches and skipped tasks. Confirm before editing. Keep the posting out of history, backups and the PDF. | [First application](../../tests/ai-first-application.spec.ts), [matching](../../tests/ai-context.spec.ts), [copy](../../tests/ai-tailor-copy.spec.ts) |
| Rewrite and verify | Remove confidential details, consent, inspect quantities and responsibility, then accept, edit or keep the original. Check rejected output and links. | [Rewrite](../../tests/ai-rewrite.spec.ts), [Worker checks](../../backend/tests/quality.test.mjs) |
| Prepare a letter | Select a paired or standalone letter. Keep handwritten paragraphs on dismissal, approve before appending, preview and undo. | [Planning](../../tests/ai-letter.spec.ts), [productivity](../../tests/productivity.spec.ts) |
| Check the final application | View page count and remaining suggestions, inspect text order, watch an example through Smart Fit and practice explaining it. | [Review](../../tests/editor-paths.spec.ts), [text order](../../tests/review-tools.spec.ts), [Smart Fit](../../tests/ai-fit.spec.ts), [practice](../../tests/ai-practice.spec.ts) |
| Download or print | Reopen the actual output. Verify selectable text, sheet order, images, missing fonts, paired exports, standard PDF recovery and Word and text files. | [Designs](../../tests/templates.spec.ts), [numbering](../../tests/numbering.spec.ts), [files](../../tests/workbench.spec.ts) |
| Return or recover | Check an older version, concurrent edits, failed save, editable backup, second browser and legacy migration. Confirm clearing the device does not silently imply a cloud backup. | [Versions](../../tests/versions.spec.ts), [storage](../../tests/storage.spec.ts), [legacy recovery](../../tests/phase3-storage.spec.ts) |

## Checklist for every changed flow

Copy this checklist into the review for the change. Record actual results, a reproducible check and anything still unverified. Mark an item inapplicable with the reason when the flow cannot reach it.

- [ ] Start in an empty profile and a returning one. Identify a primary action and a useful next step on success, cancellation and failure.
- [ ] Carry the user's language, explicit design, source and approved work across the transition. Clear the temporary job on exit. Check back navigation, reload, undo and stale revisions.
- [ ] Use only the keyboard. Check the accessible name, focus after dismissal, visible errors, zoom, narrow controls, long text and screen-reader announcements. Repeat in English and Indonesian.
- [ ] Exercise the route without authentication and with failed network access. Core editing, export and backup remain free.
- [ ] Verify every outbound field and permission. Keep personal content out of addresses, logs, history and analytics. Confirm no generation on login, no credit for automatic rejection and no live inference in practice.
- [ ] Reject an unsupported example and verify a fact-preserving edit. Open the exported file and compare its content, links, reading order and hidden sections to the intended document.
- [ ] Reopen the original and the copy. Check backup recovery and storage warnings. Distinguish a saved document from a temporary preview.
- [ ] Run targeted checks, the full suite and size measurements sequentially. Record emulated and physical results separately. Inspect the actual user-facing layouts.
- [ ] Record the open human question and the decision it affects. A feature can ship to a local pilot while usability remains unproven.

## Decision after the pilot

Use [tasks A, B and C](VALIDATION.md#moderated-sessions) in both languages. The proposed beta has ten new applicants, five on computers and five on physical phones. Ask them to finish the first resume, create a second version and move an editable copy to a fresh browser. Compare completion, required help, unsupported changes, mistaken disclosures and whether they can find the original. Stop rollout for any unexplained data loss or disclosure. If people cannot distinguish practice from their own document, fix that handoff before adding another AI feature.
