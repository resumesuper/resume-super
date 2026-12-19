# Working on the page

## Signed-in walkthrough

On the [Novorésumé dashboard](https://novoresume.com/editor-v2), I opened Edit on an existing resume and inspected the controls without changing the document. The previous [documents review](DOCUMENTS.md) covered template previews, data reuse and entry into the editor.

- Layout, Fonts, Themes, Preferences and Download sat above the document. A separate vertical group exposed the ATS checker, import and generation, templates, saved content, optimization and proofreading. Saved Content opened beside the work with section and tag controls.
- Layout exposed General, Header, Body and Footer. General included spacing, margins, paper, labels and a space optimizer. The sliders were disabled in the observed state. Header offered photo, title and summary switches. Body showed preset and custom section arrangements. Footer offered date, page number style and translation.
- Themes showed a color palette. Preferences listed date format, experience level and country. Download offered PDF and TXT with a file name. Download PDF was disabled in that state.
- This was an inspection of visible controls. No files were downloaded or uploaded, no paid options or automated reviews were run, and no competitor account or document details are required for implementation.

## ResumeSuper implementation plan

1. Keep the document as the main place to write. Give Templates, Fonts and Layout a direct route. Surface saved text, import, history, tailoring and local checks in the workspace. Keep the routes reachable in a smaller window, with keyboard navigation and in Indonesian.
2. Help applicants move through a letter or resume on a phone without tapping tiny text. Show relevant field guidance for letter writers on desktop. Keep personal previews current when editing with Design open.
3. Add coordinated styles and spacing with undo, an optional page number and a reversible way to hide a profile photo. Keep the saved image private when hidden in visible output. Keep it in the editable backup and explain the difference.
4. Make it easy to reorder and duplicate bullets without losing emphasis or links. Make section movement respect the column. Guard against inserting saved text into a different entry after structural edits.
5. Preserve one-click PDF and make Word, plain text, printing and backups findable. Keep exports scoped to visible work in the active document. Preserve sample and empty-document checks.
6. Verify exports, reflow, storage and history in isolated browsers with fictional work. Inspect narrow and wide layouts and run the startup and regression gates sequentially.

## Scope

The editor remains free and local. We use the existing writing examples, text-order and job comparisons instead of sending an application to an external checker. The plan keeps free-form dates and document language independent. It does not add automatic generation, country-based rewriting, or a screening score. Avoid claims about untested employer systems.
