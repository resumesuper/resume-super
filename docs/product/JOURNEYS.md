# Application journeys

Use the [user guide](../GUIDE.md) for expected behavior. Start with a fictional document and a fresh browser profile. Pick the rows affected by a change, including the path back to an existing draft.

The standalone editor supports local comparison, editing and exports without sign-in. For optional AI flows, use the [simulated service](AI.md) and repeat the local path with the service unavailable.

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

## Check the result

- Repeat the changed action with the keyboard and on a narrow touch viewport in English and Indonesian. Check [focus, spacing and zoom](DESIGN.md).
- Cancel halfway through and try again. Reload and compare the saved text, layout and links with the reopened export. For a copy, verify the original independently.
- Document the smallest fictional example that reproduces a failure. Keep private documents, credentials and session logs out of reports.

The tests exercise specific paths. Use [moderated sessions](VALIDATION.md#moderated-sessions) to learn whether someone can find and use those controls without help.
