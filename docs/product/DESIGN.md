# ResumeSuper interface guide

Use the same controls from the first visit through export. The resume is a separate document. Its paper size, type, margins and colors belong to the applicant.

## Hierarchy during the feature freeze

Use the [decision log](REFINEMENT.md) and [regression tests](../../tests/refine-editor.spec.ts) when changing the first screen or editor.

- Give the page the most room. Lead with **Create my resume** for a new visitor and **Continue editing** for someone with saved work. Keep the local storage note next to these actions. Give ResumeSuper AI its own example and a direct link in the navigation. Keep secondary links in Resources. See the [homepage decision log](HOMEPAGE.md).
- Adapt to the work already present. An empty library starts with writing or guidance. A populated library prioritizes finding and opening a document. Show a storage problem in place of any assurance that saving works.
- Ask for an order of sections before secondary setup actions. Use the same order on screen and in the DOM. Keep the chosen design editable. After guided approval, only ask for a name when it is blank.
- Start with Content, Design and Actions. Let the writer pin Actions when there is room. Keep the current hint dismissible and recoverable. Offer help on the active bullet outside the printable page. Label the destination of a rewrite and keep private edits available before sign-in.
- Keep one set of history controls. Place it by the writing actions on narrow phones and leave room for the save status. Reserve the dock height outside the scrolling workspace. Retain full-size editing and a visible escape from each dialog.
- Distinguish **Make a copy**, **Compare a job** and **Tailor my resume**. Keep the private route visible when an AI action is unavailable. Confirm before discarding edited text. A successful last-credit rewrite starts with the result and still explains the reset.
- Put preflight checks and downloads together in Review. Label the two PDFs **My design PDF** and **Standard PDF**. A private backup may include hidden details and photos. Keep it separate from employer-facing formats.

## Homepage art direction

Keep the original [homepage](../../src/home/home.css) styling. Frame a stack of three working template previews with a pale background. Use navy headings, a teal price promise and blue primary actions. Keep the front sheet, magnifier, style selector and start links in sync. Follow the gallery with the walkthrough and the ResumeSuper AI comparison. Keep the eight illustrated choices together. Open a topic on request. At phone widths use two columns of labeled controls.

Show Jamie Lee choosing a design, writing on the page, previewing the resume and downloading a PDF. Play the [walkthrough](../../src/home/demo.ts) once as it enters view. Keep the frame, playback controls and start link steady as the scene changes. Offer pause, resume and replay. With reduced motion, wait for the visitor to choose Play and show four still illustrations. Keep typing in the editor. The illustrated download leaves the visitor’s files untouched.

Keep the document, headings, examples and start controls independent of the decorative artwork. Preserve the local style, field and template choices. Use links to reveal one example at a time with an addressable fragment, keyboard focus on the heading and browser history. Keep the chosen sheet still until the visitor selects another. Respect the system motion preference. Let the waves settle after scrolling and keep them still with reduced motion. See the [observation guide](VALIDATION.md#homepage-observation-guide) for the remaining usability questions.

## Shared styles

[system.css](../../src/system.css) provides the palette, spacing, motion, typography and control states for the homepage, dashboard and editor. The `reset` layer runs before `controls`. Page styles can change layout and density without overriding focus or selection. Prefer the existing classes when adding a control.

With Vite running, open the [interface reference](http://127.0.0.1:5173/docs/product/controls.html) to try the controls in isolation. The [reference file](controls.html) uses the actual stylesheet, local fonts and fictional values. It loads no application code, stores no drafts and stays out of the production build. Check Tab, Shift+Tab, activation, Escape, hover, invalid input and the selected state before comparing each surface in both languages.

| Need | Pattern |
|---|---|
| Text | Use `--ui-font` for forms and labels, `--ui-display` for display headings on home and My documents. The homepage uses local Inter and DM Sans. Load the extra resume typefaces as the examples approach. The editor wordmark uses the interface font to avoid fetching an unused resume typeface. All fonts are local. Use `--ui-ink` for titles, `--ui-text` for body copy and `--ui-muted` for secondary details. |
| Spacing | The `--s` scale uses 4px steps. Start with `--s2` between related controls, `--s3` or `--s4` inside them and `--s6` between groups. Let longer labels reflow, especially in Indonesian. |
| Actions | Use a link for a destination and a button for a command. Give one action per group the blue `ui-primary` treatment. Use `ui-button` for a visible alternative and add `ui-quiet` for supporting commands. Use `ui-danger` with explicit delete or discard wording. `ui-icon` needs an accessible name. The existing `btn` class shares the same base. |
| Filters | Use `ui-tabs` on a labeled group of buttons with `aria-pressed`. Add `ui-segmented` for a group on its own surface. Keep the current filter distinct when hovering or focusing another. Navigation uses `aria-current`. |
| Inputs | Use a visible label, `ui-input` and native semantics. Associate help and errors with the field. Maintain a visible focus ring and communicate invalid entries in text. |
| Single choices | Keep a real `select`. On supported fine-pointer browsers the picker has a checkmark, spacing and a focus indicator. Touch and unsupported browsers retain their system popup. Escape closes the innermost open choice first. |
| Dialogs | Use a labeled native dialog with a clear close action. Keep the focused control visible, allow scrolling within the dialog and restore focus when it closes. |
| Motion | Use `--ui-fast` for short state changes. It becomes zero under reduced motion. Keep every action usable without animation. |

Use `--ui-control-height` (44px) for standard buttons, fields and dialog actions. Reserve `--ui-control-compact` (36px) for dense controls such as desktop zoom. Use `ui-large` (52px) for prominent starting actions. Phone layouts can reduce this to 48px. Keep full-size alternatives available when a page is scaled down. Use `--ui-label`, `--ui-caption`, `--ui-body` and `--ui-heading` for shared type styles. Check long labels and short viewports with a keyboard before changing density.

## ResumeSuper AI

The [mark](../../public/intelligence.svg) accompanies AI tools, the homepage comparison and account access. Use the name **ResumeSuper AI** on first introduction in both languages. Pair the mark with a clear action label or an accessible name. Use `--ai-ink` for text and `--ai-wash` for introductions and balances. Keep the gradient out of body text, ordinary editing and exported documents.

Show the prewritten comparison immediately. Let visitors switch roles to see which skill comes first. Keep both versions read-only. Give **Tailor my resume** (**Sesuaikan CV saya**) the strongest emphasis. Explain that edits go into a separate copy. Keep the allowance visible and group sign-in, credit rules and privacy in one expandable section.

The mark identifies where assistance is available. It does not indicate that a request has run. A private comparison, a prewritten example and a live request must each explain what happens. Keep the option to continue locally visible. A live request still needs a review of the exact material and fresh consent. Preserve the credit details and the warning that sign-in does not sync drafts.

## Template selection

- **Scale.** Measure blank guides with the [editor layout](../../src/layout.ts) at the default type size and margins. Scale the whole sheet for a thumbnail. Keep the picker controls visible as the design list scrolls. When trying a template, fit the first page beneath the comparison controls. Offer **Actual size** and **Fit page** independently of the applicant’s editing zoom. Keep prompts out of drafts and exports.
- **Browse by field.** Use the same [six field names](../../src/specialty-filter.ts) on the homepage, dashboard, in the studio and in the editor. Each field has a distinct illustration and a pressed state on the homepage. Group these options under **By field** at every width. Keep **Skip template gallery** reachable in both row and grid views. Keep the applicant’s words out of template searches. In the picker, render personal thumbnails as cards become visible or receive focus. Show the first match when a filter excludes the current layout and clear the sample for no matches.
- **Relevant prompts.** Use [suggested sections](../../src/specialty.ts) only for a fresh start. Keep saved section titles during a design change. Keep general interview answers under ordinary section names. Refresh entry prompts and accessible names when an applicant renames a heading.
- **Spacing.** Give related links a shared gap and equal target heights. With a draft, put **Continue editing** first and **New resume** second. Give **Import PDF or Word** and **Guide me** matching 44px minimum targets with 24px between them. Verify the [homepage actions](../../src/home/hero.css) after saving, trashing and restoring a draft, in both languages.
- **Focus.** In dialogs where Close would receive focus by default, start on the title with `tabindex="-1" autofocus`. Focus the new title when replacing an open dialog’s content. Keep the outline exemption specific to static headings. Tab must visibly identify the current control. Preserve intentional destinations such as the field being edited or the starting choice in Template studio. Returning from a nested view should restore the control that launched it.
- **Choice.** The [gallery](../../src/home/gallery.css) and [studio](../../src/studio.css) share [curated collections](../../src/template-collections.ts), a colored paper preview and short labels. Keep visual, keyboard and preview order aligned. Keep the selected style visible in the studio even when a filter excludes it from the list. The homepage uses fictional examples, while studio starts with neutral guides or the applicant’s own content.
- **Comparison.** Hold content constant when comparing paper styles. On wide screens show both pages side by side. On narrow screens the selected name switches the full page and its corresponding start link together. Use `select.ui-input` for changing designs and retain platform options on touch.

## Creative layouts and PDF choices

- **Gallery.** Keep the most distinctive designs at the start of the [Creative collection](../../src/template-collections.ts). Pair each with work suited to the field. Switching between the full grid and one row keeps the collection and column filter. Full-size comparison holds the content constant.
- **Artwork.** Reserve space for each drawing. Keep the name, role, contact information and body as live text. Check custom accents, long names, hidden sections, both paper sizes and the second page before adding a layout. In Canvas Pro and the seven Portfolio designs, a project image belongs to its heading. Keep the add-image control off the printed page.
- **Export.** Show the applicant’s own content in the two [download choices](../../src/file-options.ts) when available. The previews illustrate style. The actual file determines page breaks. Keep Quick Download on the current design. The single-column style lasts only for export, including retries and print recovery.

## Editing and output

- [Workspace](../../src/workbench.css) positions the toolbar, writing actions, document choices and responsive tools. [Dashboard styles](../../src/dashboard.css) own the document grid and template browsing. [Homepage styles](../../src/home/home.css) own the tour and illustrations.
- [Page controls](../../src/page-controls.css) apply to screen editing only. Heading actions reserve room inside their own column. Entry and bullet menus use the outside paper margin. Preview and export must return the full column to the applicant.
- A two-column sidebar groups sections by their displayed column. Resolve a dragged row by its ID because the saved list may interleave columns. Use the same document history for pointer and keyboard changes. Cancel temporary drag state before replacing the sidebar.
- Keep the 50,000 gzip byte budget for default initial JavaScript. Count shared chunks and the modules for a populated dashboard. Report static language data separately. Measure first visits, typing and PDF export with `npm run measure`. Run `npm run verify` after it finishes. Both use port 4180.

See the [interface checks](VALIDATION.md#interface-checks) and [latest results](DELIVERY.md#feature-freeze-review).
