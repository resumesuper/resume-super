# From first visit to a second application

**UI/UX review of `846a3c7` and dashboard acceptance plan.** This is a code review and a set of proposed checks. See [delivery](DELIVERY.md) for executed checks and [validation](VALIDATION.md) for proposed applicant sessions.

## What needs to change first

1. **Make My resumes a destination.** The old homepage sent people into an editor and put their collection behind a dialog. A first visit needs one clear way to start, plus import and backup recovery. Returning applicants need to recognize and open their own work. Use the document name, layout and edit time. Keep the homepage free of personal details.
2. **Separate examples from personal work.** [Startup](../../src/library.ts) could open a fictional person behind the setup dialog. The [design picker](../../src/ui.ts) and [empty template trial](../../src/app.ts) also showed populated examples. Choosing a design should carry only the layout. Show its structure before typing and the applicant’s text once available. Preserve saved work that began as an example.
3. **Make exits predictable.** Canceling setup, removing the last resume or clearing the collection could reveal the example again. Return to the originating document or dashboard. Finish pending saves before switching. Keep unsaved work visible and recoverable if saving fails.

The [research notes](RESEARCH.md) explain the design choices. Keep examples available in the homepage tour and on request in writing help. Within My resumes, give saved documents more space than instructions. Keep destructive actions away from the primary button.

**What belongs where?** The old Document options dialog mixed editing, file management and recovery in a single list. Group actions by what the person is working on. Put collection backups and Trash on the dashboard. Put copying and renaming beside each document. Keep writing help near a field, job comparison in Review and downloads beside the live preview. Label the editable backup separately so people know which file to send an employer.

## Walk the whole journey

Use a fresh, isolated profile and fictional facts. Repeat with an existing collection. These are success criteria for the dashboard and the features it connects.

| Applicant goal | What to check |
| --- | --- |
| Explore | From the header, hero, gallery, practice page, industry examples, FAQ and footer, follow each action to its promised destination. Filters, enlargement, pause and Back preserve control. Practice edits stay on the homepage. |
| Find my work | Open My resumes from home and the editor. Check an empty collection, one draft, many similar names and only trashed drafts. Show a clear way back from Trash. Honor old bookmarks and avoid repeating creation or import on refresh. |
| Start from scratch | Try First job, Experienced and default sections. Change the layout or cancel before committing. Focus the name field on creation. Verify no example name, contact, job, photo or letter appears during setup, in the draft or in a download. |
| Bring a file | Choose PDF or DOCX, correct extracted text, inspect field grouping and create a separate draft. Try a scan, an invalid file and cancel during reading. Keep the source and other drafts intact. |
| Write and arrange | Enter contact details and bullets directly. Format a selection, add a link and ask for writing help. Add, rename, move, duplicate or hide content where supported. Reuse an achievement, undo and redo. Check that hidden details remain editable and stay out of exports. |
| Change the look | Try all twelve designs with empty and populated drafts. Check columns, type, spacing, color, headings, icons, photo and both paper sizes. Explain page breaks. Compare tighter spacing, cancel, then apply and undo once. |
| Check my work | Follow a Review suggestion to the right field. Check readability, preview the text order and compare it with extracted PDF text. Keep advice optional. Empty Preview should lead back to writing. |
| Apply again | Tailor a separate copy, rename it and compare a job description against visible experience. Closing the comparison clears the posting. Reopen both drafts and confirm the original is unchanged. |
| Write a letter | Open the paired letter. Make shared profile and design changes clear. Return to the resume and export each separately. |
| Send a file | Preview without prompts. Use PDF for page layout and Word for editable text. Check links, page boundaries and reading order. For unsupported characters or a failed download, keep editing available and offer a fallback. |
| Recover edits | Inspect an earlier version and restore it as a new revision. Interrupt a save from another tab. Review both versions, save a separate copy or download a backup before discarding changes. |
| Move browsers | Explain local storage. Back up one draft or the collection including Trash. Warn that hidden content travels, while earlier versions and saved achievements stay behind. Review JSON before restoring separate copies, including duplicate names. |
| Clean up | Move to Trash, restore, then check permanent deletion and device clearing with explicit confirmation. Distinguish unreadable or unavailable storage from an empty collection. Offer recovery of original legacy data and readable drafts. |

## Across every step

- Repeat in English and Indonesian. Keep names, headings and typed words unchanged when switching languages.
- Use keyboard alone. Check logical focus order, visible focus, named controls, alternatives to dragging, Escape and focus return after dialogs, navigation and removal. Announce save failures and changing results.
- At phone width and enlarged text sizes, keep primary actions reachable without hover. Check rotation, touch editing, Next, Done and Cancel. Honor reduced motion. Use long document names and narrow screens.
- In a future authorized session, ask whose information appears, what will be saved and where the applicant would go next. Time [tasks A–C](VALIDATION.md#moderated-sessions) separately. Human completion, on-screen keyboards on physical phones and screen reader behavior require independent observations.
