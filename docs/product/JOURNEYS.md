# From first visit to a second application

See the [feature-freeze decisions and verification](REFINEMENT.md) and the [earlier journey audit](UX-AUDIT.md) for the latest findings across guided writing, importing, comparison, editing and export.

The UI/UX review covered `846a3c7` and informed the dashboard in `4113cc0`. The table links each goal to related automated checks. It also includes questions that require observation with applicants. See [delivery](DELIVERY.md) for executed checks and [validation](VALIDATION.md) for proposed applicant sessions.

## Using the shared interface

Follow the [interface checks](VALIDATION.md#interface-checks) across the entire journey. Start with a keyboard on the homepage, choose a design, create a blank document and reopen it from the dashboard. Check the active view before and after filtering. In a two-column resume, move a section by keyboard and by dragging. Compare the focused editing state with the exported file. Repeat on a small screen with the larger field editor. The [interface guide](DESIGN.md) describes the expected behavior.

## Editing on the page

The [editor walkthrough](EDITOR.md) informed the following checks. The [observation guide](VALIDATION.md#editor-observation-guide) covers the remaining usability questions.

| Goal | Check | Coverage |
|---|---|---|
| Continue writing on a small screen | Open a saved draft and use **Edit details**. Confirm the larger field editor opens. Find the same writing tools at phone, laptop and desktop widths. | [Workspace](../../tests/workbench.spec.ts) |
| Change the appearance | Open **Design**, change the name on the page, check the thumbnail and try a preset. Adjust an individual setting, undo and reload. | [Writing](../../tests/editor-writing.spec.ts), [workspace](../../tests/workbench.spec.ts) |
| Tailor safely | Move a formatted bullet, duplicate it, undo, reload and check the original link. Reorder one column. Remove an entry and check that saved text cannot go into its neighbor by mistake. | [Writing](../../tests/editor-writing.spec.ts) |
| Make a second letter | Check the shared settings message, follow the field guide and tailor a copy. Confirm that the letter stays open and its original survives in a backup. | [Writing](../../tests/editor-writing.spec.ts), [letters](../../tests/productivity.spec.ts) |
| Send the intended file | Hide a photo, enable page numbers, inspect print, PDF and Word, then open the backup. Download the resume as text and check that its letter and hidden sections stay out. Try a different name and retry after a failed export. | [Page numbers and photos](../../tests/numbering.spec.ts), [downloads](../../tests/workbench.spec.ts) |

## Document and letter review

The [signed-in review](DOCUMENTS.md) identified four gaps in the earlier dashboard. Follow these routes in addition to the original tasks below.

| Goal | Check | Coverage |
|---|---|---|
| Understand a layout | Enlarge a guide, switch columns, start writing, then compare the same text across designs. No guide text should enter the draft. | [Document journeys](../../tests/dashboard-documents.spec.ts), [design controls](../../tests/phase4-design.spec.ts) |
| Start with a letter | Go from home to Cover letters. Cancel first, then create just a letter, try another layout and export to both formats. Check the name on each file. | [Export checks](../../tests/productivity.spec.ts) |
| Keep a matching pair safe | Check the sharing notice before editing contact details on a phone. Copy the letter separately, change its text, return to the original and compare. Add tags, search by subject, transfer a backup and recover from Trash. | [Document journeys](../../tests/dashboard-documents.spec.ts), [versions](../../tests/versions.spec.ts) |
| Reuse a paragraph | Save a passage before making a draft. Find it by category, insert it into a letter, undo and check cancellation, clipboard failure and stale deletion. | [Saved content](../../tests/saved-content.spec.ts) |

## What shaped the dashboard

1. **Make My documents a destination.** The old homepage sent people into an editor and put their collection behind a dialog. A first visit needs one clear way to start, plus import and backup recovery. Returning applicants need to recognize and open their own work. Use the document name, layout and edit time. Keep the homepage free of personal details.
2. **Separate examples from personal work.** [Startup](../../src/library.ts) could open a fictional person behind the setup dialog. The [design picker](../../src/ui.ts) and [empty template trial](../../src/app.ts) also showed populated examples. Choosing a design should carry only the layout. Show its structure before typing and the applicant’s text once available. Preserve saved work that began as an example.
3. **Make exits predictable.** Canceling setup, removing the last resume or clearing the collection could reveal the example again. Return to the originating document or dashboard. Finish pending saves before switching. Keep unsaved work visible and recoverable if saving fails.

The [research notes](RESEARCH.md) explain the design choices. Keep examples available in the homepage tour and on request in writing help. Within My documents, give saved documents more space than instructions. Keep destructive actions away from the primary button.

**What belongs where?** The old Document options dialog mixed editing, file management and recovery in a single list. Group actions by what the person is working on. Put collection backups and Trash on the dashboard. Put copying and renaming beside each document. Keep writing help near a field, job comparison in Review and downloads beside the live preview. Label the editable backup separately so people know which file to send an employer.

## What the dashboard review changed

On a narrow phone screen, the row of actions under each document left Trash on its own line and the only clearly labeled way forward was to add a letter. Each card now says **Open resume**, separates the paired letter and groups less frequent actions under **More**. With a single draft the larger card takes the place of search and sorting. Those controls appear when there is a choice to make.

## Walk the whole journey

Use a fresh, isolated profile and fictional facts. Repeat with an existing collection. These are success criteria for the dashboard and the features it connects.

| Applicant goal | What to check | Related tests |
| --- | --- | --- |
| Explore | From the header, hero, gallery, practice page, industry examples, FAQ and footer, follow each action to its promised destination. Filters, enlargement, pause and Back preserve control. Practice edits stay on the homepage. | [Tour](../../tests/home-discovery.spec.ts) · [Entry](../../tests/home-journey.spec.ts) |
| Find my work | Open My documents from home and the editor. Check an empty collection, one draft, many similar names and only trashed drafts. Show a clear way back from Trash. Honor old bookmarks and avoid repeating creation or import on refresh. | [Dashboard](../../tests/dashboard.spec.ts) · [Return visits](../../tests/home-returning.spec.ts) |
| Start from scratch | Try First job, Experienced, Freelancer and default sections. Change the layout or cancel before committing. Focus the name field on creation. Verify no example name, contact, job, photo or letter appears during setup, in the draft or in a download. | [Keyboard and touch](../../tests/dashboard-access.spec.ts) · [Blank starts](../../tests/home-entry.spec.ts) |
| Bring a file | Choose PDF or DOCX, correct extracted text, inspect field grouping and create a separate draft. Try a scan, an invalid file and cancel during reading. Keep the source and other drafts intact. | [Import](../../tests/import.spec.ts) |
| Write and arrange | Enter contact details and bullets directly. Format a selection, add a link and ask for writing help. Add, rename, move, duplicate or hide content where supported. Reuse an achievement, undo and redo. Check that hidden details remain editable and stay out of exports. | [Editing](../../tests/editor.spec.ts) · [Formatting](../../tests/format.spec.ts) · [Writing help](../../tests/guidance.spec.ts) |
| Change the look | Try all twelve designs with empty and populated drafts. Check columns, type, spacing, color, headings, icons, photo and both paper sizes. Explain page breaks. Compare tighter spacing, cancel, then apply and undo once. | [Design](../../tests/phase4-design.spec.ts) · [Style](../../tests/personalization.spec.ts) |
| Check my work | Follow a Review suggestion to the right field. Check readability, preview the text order and compare it with extracted PDF text. Keep advice optional. Empty Preview should lead back to writing. | [Review](../../tests/review-tools.spec.ts) · [Reading order](../../tests/phase3-qa.spec.ts) |
| Apply again | Tailor a separate copy, rename it and compare a job description against visible experience. Closing the comparison clears the posting. Reopen both drafts and confirm the original is unchanged. | [Copies](../../tests/workflows.spec.ts) · [Job comparison](../../tests/job-match.spec.ts) |
| Write a letter | Open the paired letter. Make shared profile and design changes clear. Return to the resume and export each separately. | [Pairing](../../tests/dashboard.spec.ts) · [Letter export](../../tests/productivity.spec.ts) |
| Send a file | Preview without prompts. Use PDF for page layout and Word for editable text. Check links, page boundaries and reading order. For unsupported characters or a failed download, keep editing available and offer a fallback. | [PDF and print](../../tests/templates.spec.ts) · [Word](../../tests/productivity.spec.ts) |
| Recover edits | Inspect an earlier version and restore it as a new revision. Interrupt a save from another tab. Review both versions, save a separate copy or download a backup before discarding changes. | [Versions](../../tests/versions.spec.ts) · [Conflicts](../../tests/phase4-reliability.spec.ts) |
| Move browsers | Explain local storage. Back up one draft or the collection including Trash. Warn that hidden content travels, while earlier versions and saved achievements stay behind. Review JSON before restoring separate copies, including duplicate names. | [Transfer](../../tests/workflows.spec.ts) · [Settings](../../tests/phase3-storage.spec.ts) |
| Clean up | Move to Trash, restore, then check permanent deletion and device clearing with explicit confirmation. Distinguish unreadable or unavailable storage from an empty collection. Offer recovery of original legacy data and readable drafts. | [Trash](../../tests/dashboard.spec.ts) · [Local data](../../tests/storage.spec.ts) |

## Across every step

- Repeat in English and Indonesian. Keep names, headings and typed words unchanged when switching languages.
- Use keyboard alone. Check logical focus order, visible focus, named controls, alternatives to dragging, Escape and focus return after dialogs, navigation and removal. Announce save failures and changing results.
- At phone width and enlarged text sizes, keep primary actions reachable without hover. Check rotation, touch editing, Next, Done and Cancel. Honor reduced motion. Use long document names and narrow screens.
- In a future authorized session, ask whose information appears, what will be saved and where the applicant would go next. Time [tasks A–C](VALIDATION.md#moderated-sessions) separately. Human completion, on-screen keyboards on physical phones and screen reader behavior require independent observations.
