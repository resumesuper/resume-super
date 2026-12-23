# Design research for ResumeSuper

## Comparing layouts for the same applicant

[Novorésumé](https://novoresume.com/resume-templates) offers separate ways to browse by layout, career stage and industry. [Resume.io](https://resume.io/resume-templates) illustrates a timeline and offers a two-column category. [Kickresume](https://www.kickresume.com/en/resume-templates/) uses a visual theme in examples such as Radar and Leaf.

For the [21 additions](DELIVERY.md#engineering-community-and-craft), we kept field and column filters independent. We compared identical text across layouts. For example, Vector places project details beside their outcomes, Datum puts dates in the right margin and Bridge puts dates on the left with skills in a separate column. The drawings and examples are original.

## Formats for different kinds of work

[Spotlight’s explanation of searchable credits](https://www.spotlight.com/news-and-advice/spotlight/tips-to-help-be-found-in-spotlight-search/) describes production, role, company and director. The Entertainment starter uses those prompts in a repeatable credit and keeps the production title available for a link. No casting account or external service is involved.

[Europass’s CV guide](https://europass.europa.eu/en/create-europass-cv) discusses selecting relevant experience and presenting a career history. The International starter puts languages alongside work, education and qualifications. Geographic names identify visual influences. Anyone applying with a prescribed form must still follow that application’s instructions.

These references informed the [first six collections](../../ROADMAP.md#specialized-collections). Layout artwork, gallery examples and bilingual prompts were created for ResumeSuper. The [proposed exercises](VALIDATION.md#specialized-collections) cover comprehension and how people choose between designs.

## Signed-in document review

The [document review and plan](DOCUMENTS.md) records direct observations of the dashboard, reusable content, template gallery and editor controls. It separates visible controls from features exercised in ResumeSuper. Keep personal document text, identifiers, screenshots and account details out of the project.

[Roadmap](../../ROADMAP.md) · Reviewed 18 December 2026

I inspected the signed-in document lists and editor controls in Novorésumé and Reactive Resume, then checked their public help and product pages. I did not create, change, import or export a competitor document. The observations cover visible interactions. They do not establish which product people complete faster. No private resume content is included here.

## Dashboard follow-up

The earlier editor review exposed a gap between the tour and personal work. A fresh editor opened a fictional draft underneath setup. Reusing public previews meant an applicant could see another person's identity while trying their own layout. The following review used public product documentation and our code. The [journey audit](JOURNEYS.md) maps the resulting decisions to checks throughout the app.

- [Reactive Resume’s creation guide](https://docs.rxresu.me/guides/creating-your-first-resume) separates a blank document from an explicit sample. Keep examples in the public tour and on request. Make personal layout thumbnails anonymous and store nothing until a section order is chosen or an import is confirmed.
- [Novorésumé’s document instructions](https://novoresume.com/career-blog/private-service-resume-and-cover-letter-guidelines) describe renaming and adding a matching letter from the document overview. Give each resume a direct way to reach its own letter and to rename it without opening the editor.
- [Reactive Resume’s document guide](https://docs.rxresu.me/guides/managing-documents) covers finding and duplicating work. Prioritize finding an application by title or role, sorting and copying over folders or a job tracker.
- [Carbon’s guidance on empty states](https://www.carbondesignsystem.com/building-blocks/core/patterns/empty-states) distinguishes first use, missing results and failure. Use a clear start action on an empty desk. Offer recovery when files are in Trash, search reset for a missing match and an explicit warning if the browser cannot read local work.

## What changes our decisions

| Applicant task | Evidence | Decision for ResumeSuper |
|---|---|---|
| Choose a suitable layout | [Novorésumé’s gallery](https://novoresume.com/resume-templates) includes career stage, format and industry choices. Its [layout guidance](https://intercom.help/novoresume/en/articles/13106568-resume-using-the-layout-functionality-2-0) puts education first for a student. | Offer one recommendation with an optional change of starting order. Use clear labels like “First job”. Keep the next action visible without completing a questionnaire. |
| Start a draft | In Reactive Resume, Documents led to New document, with blank, copy and file options. Trying a sample was under More options. The [first-resume guide](https://docs.rxresu.me/guides/creating-your-first-resume) documents the path. | Put an illustrative preview on the first screen. Separate it from a real draft so applicants never have to delete a stranger’s information. |
| Correct a line | The Novorésumé document had inline editable text with layout, font and theme controls around it. Reactive Resume showed a rendered page with Write, Design, Check and Share. A [click on the page opens the connected entry](https://docs.rxresu.me/guides/editing-entries). | Preserve direct editing. A sidebar selection should scroll, highlight and focus the right field. Support touch and keyboard equivalents for hover actions. |
| Try a different design | [Reactive Resume previews before applying](https://docs.rxresu.me/guides/choosing-a-template). [Novorésumé keeps written content when switching](https://intercom.help/novoresume/en/articles/13107488-resume-changing-template-2-0) and explains that page flow can change. | Render the applicant’s own content in a temporary preview. Show the page-count difference before applying. Cancel leaves the draft and undo stack untouched. |
| Deal with overflow | [Reactive Resume’s fit tool](https://docs.rxresu.me/guides/fitting-content-on-a-page) explains spillover and can reverse its changes. | Allow multiple pages by default. Suggest one reversible spacing change for small overflows. If it cannot help without shrinking text too far, show where the break occurs. |
| Check before sending | Reactive Resume exposed Show on page, Ignore and a parser view. Its [review guide](https://docs.rxresu.me/guides/checking-your-resume) describes issue cards and field-level fixes. Novorésumé also surfaces proofreading and ATS tools. | Begin with concrete issues such as incomplete dates or missing contact information. Explain how to fix each one. Distinguish expected text order from an actual hiring-system test. Avoid an invented ATS score. |
| Reuse work | Novorésumé exposes Saved Content, document tabs and tags. [Reactive Resume supports duplication](https://docs.rxresu.me/guides/managing-documents) and [several export formats](https://docs.rxresu.me/guides/exporting-your-resume). | Prioritize separate job-specific copies and an editable local backup. Test demand before investing in tagging or a reusable content library. |
| Finish for free | [Novorésumé Basic](https://novoresume.com/pricing) specifies one page, one resume and branded output. Using a Pro feature can require a change before downloading. [Reactive Resume](https://rxresu.me/) already offers free templates and exports with donations. | Keep all shown designs exportable. Never discover a restriction at download. Put optional support outside the critical path. |
| Keep information local | A third check, [OpenResume](https://www.open-resume.com/), already offers browser-local storage and no signup. | Treat privacy and free access as commitments. Test whether the complete experience of starting, correcting and safely tailoring feels easier. |

## What the proof of concept tells us

| Current behavior | Risk or gap | Follow-up |
|---|---|---|
| [One local storage key](../../src/app.ts) and a replace-draft operation | Two tabs or a fresh start can overwrite work. Changing origin or clearing site storage can make a draft unavailable. | M2 adds validated migration, independent IDs, stale-write detection and backup. M5 adds the full library. |
| [Sample and personal data share a shape](../../src/model.ts) | Editing only the name leaves fictional credentials or photo behind. | M2 separates sample content from personal drafts. Preserve previous drafts without guessing what the owner intended. |
| [Page measurement](../../src/layout.ts) and [export](../../src/pdf.ts) depend on rendered elements | A new template could look right while silently dropping a field from the PDF. | M2 proves a second layout with text round trips. M4 exercises every published design. |
| [Ten Chrome tests](../../tests/editor.spec.ts) include a narrow viewport and mixed-script fallback | Actual phone keyboards, other engines, and unaided task completion remain unverified. | Begin direct observation in M2. Test physical devices and assistive technology before release. |

## Questions that require actual applicants

- When someone sees sample content, do they know which parts will be printed? Ask them to predict the result before opening Preview.
- Can someone without paid experience find a useful place for a course project or volunteer role? Watch where they click first.
- Does a two-page warning help them make a choice, or do they wrongly assume the second page costs money?
- Can an applicant tell whether their draft will appear on another phone? Ask them to move it using a backup.
- Do applicants with existing resumes abandon the product because retyping is too slow? If so, move assisted import up the list.

Use the [session script](VALIDATION.md) to answer these questions. Treat failure counts as signals for the next design iteration, not population estimates.
