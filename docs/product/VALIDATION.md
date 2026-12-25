# Checking a change

Use fictional documents in isolated browser profiles. Choose the affected [application journeys](JOURNEYS.md) and run their focused tests. Follow the [development instructions](../DEVELOPMENT.md#verify-changes) for the full suite. Run performance measurements separately. Both commands use port 4180.

## Interface checks

1. Try the first visit and a return visit in English and Indonesian at 320, 390, 820 and 1440 CSS pixels. Check language switching, reduced motion, zoom and the first skip link. Cancel setup halfway through. Confirm that the gallery examples stay out of new documents.
2. Navigate by keyboard from home to a draft and back. Open a picker inside a panel and press Escape twice. Each step should return focus to the control that opened it. Check long labels, sorting and filtering in My documents.
3. In a bullet, toggle bold, select a phrase and add a link. Press Alt + F10, use the arrow keys and return with Escape. Check the caret, undo and redo. Reorder sections with and without dragging. Change columns, try a different layout and cancel. Compare the result with the [interface guide](DESIGN.md).
4. On a phone, confirm a date inside a field, then cancel the outer edit. Check that the old value remains. Use **Save & next**, cancel the next answer and check the first. On physical iPhone and Android devices, check the on-screen keyboard, rotation, selection, file opening and PDF sharing.
5. With VoiceOver and a Windows screen reader, check headings, section order, focus return, saving and error announcements. Record browser, operating system and assistive technology versions separately from emulated results.

## Documents and exports

- Run the [PDF and print comparison](../../tests/templates.spec.ts) across 103 layouts on A4 and US Letter with the example, 28 lines and 96 lines. Check page count, selectable text, reading order, long links, accents and photos. Compare the file with the preview. Watch for clipping, doubled lines, hidden text, placeholders and editor controls.
- Try missing fonts, unsupported characters and browser print. Retry after failure. Open both PDF styles and the Word and text exports. Reimport a PDF and Word document and check wrapped achievements, dates and section boundaries before accepting.
- Restore a JSON backup in a fresh profile. Verify that each restored document is independent. Check migration, concurrent edits, Trash, unavailable storage and invalid backups. Keep the tab open after a failed save and check that an editable backup is still available.
- Verify local editing and download with the optional service disabled. Check that personal content stays out of URLs, logs and analytics. For [pilot changes](AI.md), check consent, interrupted requests and late replies using simulated accounts.
- Keep initial JavaScript at or below 50,000 gzip bytes per entry. Compare [performance measurements](DELIVERY.md#performance) under the same conditions.

## Moderated sessions

Use the same fictional facts each time. Ask participants to think aloud. Let them explore independently and count direct instructions as help. Record only an anonymous code, device, time, outcome and first obstacle. Avoid personal documents and recordings.

**Task A · First application.** “You’re Sam Rivera applying for a customer service role. Your email is sam@example.com. You completed a business diploma at Central College in 2025. You organized a campus event for 80 attendees, managed the signup desk and speak English and Spanish. You have no paid work history. Make a resume you would send and open the PDF.”

Time from the first product screen until the PDF opens. A pass requires an unaided finish in ten minutes, correct name and contact, education, event and language details, no invented employment, no stray example data, no visible placeholders and no clipping. Let the applicant choose any template and number of pages. Ask what they expected it to cost.

**Task B · A second application.** “Keep the customer service resume. Prepare a version for an events assistant role. Emphasize the event, try a different design and show both versions.” Pass when the person can reopen the unchanged original and identify a separately named, edited copy without help. Target five minutes.

**Task C · Another browser.** “You need to keep editing this resume on another computer. Show how you would do that.” Provide a second browser profile and a way to transfer a file. Pass when the applicant restores an editable document, changes a line and knows where future changes will be saved. Target five minutes. Record expectations about cloud storage before explaining anything.

For a round of ten, include five computer users, five physical phone users and at least four first-time applicants. Aim for four of five in each device group to complete A and eight of ten overall to complete each of B and C. Record exact counts, any lost original and any unintended example content. A small trial can identify obstacles but cannot establish a general completion rate.

## Go or hold

Hold the affected release for lost writing, exposed information, incorrect exports or blocked keyboard or touch tasks. Preserve the draft, add a regression test and repeat the affected checks. Review [recovery and rollback](DELIVERY.md#recovery-and-rollback) before changing the storage format.

Record results and outstanding checks in [verification results](DELIVERY.md). Follow the [local release procedure](../RELEASE.md) to check notices, archives, privacy and reproducible setup before distribution.
