# Documents and reusable content

## What we checked

In a signed-in, read-only walkthrough of [Novorésumé Documents](https://novoresume.com/editor-v2), the add menu listed resumes and cover letters. There were document type filters, a dedicated empty letter view, tags, four sorting choices and populated document cards. A card offered edit, rename, duplicate, matching cover letter and delete. Some creation and duplication controls were unavailable at the account limit.

[Saved Content](https://novoresume.com/editor-v2/saved-content-dashboard) grouped information by topic for reuse. The editor's template chooser presented sixteen designs populated with the current applicant's content. Fonts used the applicant's name. Layout included paper, spacing, section, header and footer controls. Preferences included career stage, date format and country. Import, generation, ATS, optimization and proofreading controls were visible. This was a navigation review. We did not create, change, download or delete anything there, test paid features or evaluate automated advice.

## Implementation plan

1. Give a new applicant an immediate choice between a resume and a standalone letter. Support starting from a resume too. Explain shared details, show both routes in the letter view and protect the pair when managing files.
2. Make every layout readable at a glance and available for closer inspection. Use localized guides on empty pages and locally rendered previews on populated documents. Keep guides out of the underlying document, backups and exports.
3. Help a returning applicant find work by document type, title, role, tags and date. Carry document type and tags through copies, recovery, version changes and portable backup. Keep existing v2 records readable.
4. Extend saved achievements into a categorized collection. Offer it in the dashboard and during writing. Keep insertion deliberate. Make career starting sections and typography easier to compare.
5. Exercise the full journey on desktop and narrow screens with keyboard and both languages. Check cancellation, browser history, offline storage failure, concurrent edits and recovery. Review rendered pages, measure startup and run the full verification gate.

## Product boundaries

Use the existing local editor, twelve free designs, page controls, import, writing examples, job comparison, review and exports. Keep the existing one-letter-per-resume relationship and allow additional independent letters. Avoid account requirements, quotas, automatic personal examples, remote generation and unsupported screening claims. Applicant observation and physical-device validation remain open.
