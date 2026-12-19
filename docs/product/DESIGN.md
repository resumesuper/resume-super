# ResumeSuper interface guide

Use the same controls from the first visit through export. The resume is a separate document. Its paper size, type, margins and colors belong to the applicant.

## Shared styles

[system.css](../../src/system.css) provides the palette, spacing, motion, typography and control states to both entry points. The `reset` layer runs before `controls`. Page styles can change layout and density without overriding focus or selection. Prefer the existing classes when adding a control.

| Need | Pattern |
|---|---|
| Text | Use `--ui-font` for forms and labels, `--ui-display` for display headings on home and My documents. The editor wordmark uses the interface font to avoid fetching an unused resume typeface. Both fonts are local. Use `--ui-ink` for titles, `--ui-text` for body copy and `--ui-muted` for secondary details. |
| Spacing | The `--s` scale uses 4px steps. Start with `--s2` between related controls, `--s3` or `--s4` inside them and `--s6` between groups. Let longer labels reflow, especially in Indonesian. |
| Actions | Use a link for a destination and a button for a command. Use `ui-button` with `ui-primary` for the main action or `ui-quiet` for a secondary action. `ui-icon` needs an accessible name. The existing `btn` class shares the same base. |
| Filters | Use `ui-tabs` on a labeled group of buttons with `aria-pressed`. Keep the current filter distinct when hovering or focusing another. Navigation uses `aria-current`. |
| Inputs | Use a visible label, `ui-input` and native semantics. Associate help and errors with the field. Maintain a visible focus ring and communicate invalid entries in text. |
| Single choices | Keep a real `select`. On supported fine-pointer browsers the picker has a checkmark, spacing and a focus indicator. Touch and unsupported browsers retain their system popup. Escape closes the innermost open choice first. |
| Dialogs | Use a labeled native dialog with a clear close action. Keep the focused control visible, allow scrolling within the dialog and restore focus when it closes. |
| Motion | Use `--ui-fast` for short state changes. It becomes zero under reduced motion. Keep every action usable without animation. |

The common button target is 44 CSS pixels high. Compact toolbar icons have separate dimensions. Keep full-size alternatives available when a page is scaled down. Review the result with long text, a short viewport and a keyboard before changing density.

## Editing and output

- [Workspace](../../src/workbench.css) positions the toolbar, writing actions, document choices and responsive tools. [Dashboard styles](../../src/dashboard.css) own the document grid and template browsing. [Homepage styles](../../src/home/home.css) own the tour and illustrations.
- [Page controls](../../src/page-controls.css) apply to screen editing only. Heading actions reserve room inside their own column. Entry and bullet menus use the outside paper margin. Preview and export must return the full column to the applicant.
- A two-column sidebar groups sections by their displayed column. Resolve a dragged row by its ID because the saved list may interleave columns. Use the same document history for pointer and keyboard changes. Cancel temporary drag state before replacing the sidebar.
- Keep the 50,000 gzip byte budget for default initial JavaScript. Measure first visits, typing and PDF export with `npm run measure`. Run `npm run verify` after it finishes. Both use port 4180.

See the [interface checks](VALIDATION.md#interface-checks) and [latest results](DELIVERY.md#shared-interface-design).
