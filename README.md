# ResumeSuper

[Development handoff](ULTRA.md) · [Current build and checks](docs/product/DELIVERY.md) · [Product roadmap](ROADMAP.md) · [Research](docs/product/RESEARCH.md) · [Usability protocol](docs/product/VALIDATION.md) · [Feature freeze checklist](docs/product/REFINEMENT.md) · [Earlier audit](docs/product/UX-AUDIT.md) · [Homepage design decisions](docs/product/HOMEPAGE.md)

ResumeSuper is a local-first resume editor under development. Choose from 103 designs and write directly on the page. Create a cover letter on its own or match it to a resume. Download either document as a selectable PDF, editable Word file or plain text. Editing and exporting are free, with no login, page quota or watermark. Only [ResumeSuper AI](#optional-ai-tools) requires sign-in. The public release, license choice and donation setup are pending.

## Run the editor

Use Node.js 22.13 or newer and npm. The tested version is pinned in `.nvmrc`. The editor needs JavaScript and a secure browser context. Localhost works for development.

```sh
npm ci
npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

Open [ResumeSuper](http://127.0.0.1:5173/), visit [My documents](http://127.0.0.1:5173/dashboard/) or [start a new resume](http://127.0.0.1:5173/editor/?start=blank). Keep the same host and port to see previous drafts. The production preview on a different port has separate storage. Use an editable backup to move between them.

## Start from home

- Choose **Create my resume** to start with Rail. The featured design stays in place until you choose another. **Rail**, **Signal** and **Classic** set the design for **Create my resume**, **Guide me** and the closing invitation. Click the front sheet to enlarge it. **See all 103 templates** opens the [gallery](http://127.0.0.1:5173/#templates). Browse **First job**, **Creative**, **Formal** or **Technical** and narrow any group to one or two columns. Choose a card for a full-page preview. Switch to **Grid view** to see all matches on one page. **By field** reveals nine specialty filters. With a keyboard, use **Skip template gallery** after the layout controls to reach the profession link.
- **Compare designs** puts the same fictional resume in two templates. Change either name to try another design. On a narrow screen, tap the template names to switch between the two pages. From an enlarged preview, **Compare designs** includes the current design. **Use** opens setup with your chosen layout. The example text and portrait stay out of new drafts.
- Browse [nine examples](http://127.0.0.1:5173/#industries) by field or career stage. Select one to see a writing tip. Click the page to enlarge it or choose **Use this layout** to review its profession and suggested sections in the studio. The example’s personal details stay on the homepage.
- **Explore the editor → [PDF layout](http://127.0.0.1:5173/#benefits)** shows how a template organizes two jobs. Switch to **PDF text order** to see how the same entries look as plain text. To check your own document, open **Review → Readability and writing → Test PDF text order** in the editor. Employer systems can read files differently.
- **Import PDF or Word** opens the editor’s import dialog. Select a file and review the extracted text before saving. Check any suggested bullet against the company or organization field. For wrapped PDF text, check **Join with previous bullet** or **Keep separate**. Use **Preview detected fields** to see where the text will go. For an exact transfer between browsers, use an editable backup. A JSON backup uses [Restore backup](http://127.0.0.1:5173/editor/?restore=1). Existing bookmarks for opening the library, starting, restoring, showing the example or choosing a template still work.
- **My documents** in the header opens the dashboard. If this browser has a saved draft, **Continue editing** becomes the first action. **New resume** starts a separate document. **Import PDF or Word** and **Guide me** sit together below them. The homepage checks for a draft without showing personal details.
- Choose **Resources → [How it works](http://127.0.0.1:5173/#how-it-works)** to watch Jamie Lee choose a template, add experience, preview the page and download a PDF. The 16-second walkthrough plays once when it comes into view. You can pause, resume or replay it. With reduced motion, choose **Play walkthrough** to see four still illustrations. **Create my resume** opens setup with Rail or the design you selected at the top of the page. Jamie’s details stay in the example.
- Open [ResumeSuper AI](http://127.0.0.1:5173/#ai) and switch between two jobs. The highlight shows which skill leads each prewritten example. Expand the daily credit details for sign-in and privacy. **Tailor my resume** (**Sesuaikan CV saya**) opens the dashboard to work on a separate copy.
- Choose **Resources → [Editor tools](http://127.0.0.1:5173/#tools)** to open one of eight examples. Switch between them or use the browser’s Back button without losing your choices. Change Amina’s design, fit Ravi’s resume on one page or compare [Alex’s copies](http://127.0.0.1:5173/#copies) for a café and a store.
- In [Cover letters](http://127.0.0.1:5173/#letters), open your letter collection or preview Olivia’s example. Use the arrows to see both pages, zoom for detail and press Escape to return. The letter page opens your letter collection. The resume page offers the Rail layout.
- **Resources** also links to [common questions](http://127.0.0.1:5173/#faq), [what’s free and how to choose a file format](http://127.0.0.1:5173/#free), [privacy and backups](http://127.0.0.1:5173/#privacy), backup recovery and [project information](http://127.0.0.1:5173/#project). On a phone, choose **Show 5 more questions** for topics such as recovering an earlier version or moving to another device.
- Switch between English and Indonesian in the header or the phone menu. The editor uses the same language preference when the browser allows local storage. The gallery and industry preview documents remain in English.

## Three ways to get started

- [Guide me](http://127.0.0.1:5173/dashboard/?guide=1) asks about jobs, family work, volunteering, projects or study. Try “I helped at my parents’ food stall.” Describe an actual task, such as packing orders on weekends. Expand the optional details if you know the outcome. Review the exact wording and bullet count. A new line starts a bullet. You can combine multiple lines or try the suggested wording. After one entry, choose **Review now** to finish early or continue through school, skills and contact details. Skills mentioned in your work are added only when you choose them. If email and phone are both blank, select **Contact** on the review screen to add one. You can also continue without them. **Create resume** saves the approved document. The guide asks before discarding unfinished writing. Answers stay in memory until you create a resume. A browser may close without warning.
- [Template studio](http://127.0.0.1:5173/dashboard/?studio=1) offers 63 professions in 12 fields. Search by job title, filter by field or go straight to **Design**. The **Collection** menu narrows the design list and shows the number of choices. Use arrow keys to browse, then Enter or Space to choose. Changing the filter leaves the selected template in place. A role suggests headings, a layout and a writing question. **Start writing** sets the job title and starts empty sections. **Guide me** carries the choices into the interview. Click the page to enlarge it. In the editor, applying a studio design changes only the styling and you can undo it in one step.
- [My profile](http://127.0.0.1:5173/dashboard/?profile=1) lets you choose an existing personal resume or build one. **Edit profile** opens the source resume. To make an independent application, set the job and company, choose which jobs, bullets and skills to include, and optionally start a matching letter. The new letter uses the role and recipient, with a blank body. Hidden items, an existing letter and its contents stay behind. Select **Create copy** or **Choose design** to finish.

The interview uses short rules and follow-up questions in English and Indonesian. **Pick a question**, **Compare** and **Find matches** all work locally. Review the wording and possible evidence yourself. The posting stays in memory while choosing content. Closing the tool discards it. The first-page preview is approximate. Check the editor’s **Preview** for final pagination.

## Optional AI tools

In the [homepage comparison](http://127.0.0.1:5173/#ai), **Customer support** puts answering messages first. **Inventory clerk** leads with counting stock. Both versions use the same facts. Switching roles shows prewritten text, sends nothing to AI and uses no credits.

For live AI, start the [local Worker](backend/README.md#local-worker-with-real-ai) on `http://127.0.0.1:18787`. Choose **Sign in for AI** in [My documents](http://127.0.0.1:5173/dashboard/), the editor or an AI tool. Google sign-in only checks your balance. The account menu shows your remaining credits, local reset time and **Sign out**. The session stays in this tab for up to an hour and ends on reload. It never syncs drafts.

**All six tools share three free credits per Google account per day.** Credits reset at midnight UTC. The Worker holds one credit while a request runs. Failed generations and results the Worker rejects use no credits. A result that passes the checks uses one credit, even if you choose **Keep original**. The app also has a [shared daily budget](backend/README.md#free-tier-controls) of 9,000 Neurons on Workers Free. If there is too little left for your request, your credits stay intact. Shorter requests may still fit, and you can check the balance again when other requests finish. You can keep editing and exporting privately.

### Tailor my resume

1. Open [Tailor my resume](http://127.0.0.1:5173/dashboard/?tailor=1) from the homepage, dashboard or editor. Choose a saved resume or start by importing or creating one. Pasted job text stays in this tab through setup. When importing, choose **Create resume and return to job** or **Create and edit**. Choose **Return to job** to continue or use the close button beside it to forget the text. Leaving the new resume or reloading clears that temporary handoff. **Practice on this device** uses a fictional resume, consumes no credits and saves or downloads nothing.
2. Paste a description or a public Greenhouse, Lever or SmartRecruiters link. For a link, choose **Load job**, check the editable preview and choose **Use this posting**. Select one role or highlight a passage if needed.
3. Choose **Compare on this device** to work privately. For job analysis alone, open **Need help finding the requirements?** and redact the excerpt first. **Pick key lines on this device** can shorten long excerpts. To compare the job directly with your experience, choose **Match with AI**. Matching suggests examples. Rewriting is a separate choice and manual edits are free.
4. Check the suggested bullet against the job posting. For longer lists, expand a requirement to review or edit its evidence. A shared topic can point to the wrong task. **Compare full examples** lets you read visible bullets in full and pick another, even one the tool missed. With six or more bullets you can search on your device. Choose **Yes, this example fits** or **Skip** when a match needs confirmation. You can skip a requirement or choose **New bullet** to describe work you actually did.
5. Review the change count and choose **Review 1 change** (or the total shown) to check edits and submission instructions. Use **Review unchanged copy** to start a separate draft without edits. Name the copy. Choose **My design** or **Standard PDF** for a single column without images. The thumbnails show layout samples. **Create copy & download PDF** opens the new copy and exports it in one step. **Create copy** opens it for more editing without a download. The original, matching letter and posting stay separate. The PDF choice leaves the saved design intact. If another tab changed the original, reopen the latest version before copying.

### Six signed-in tools

Each request button names the action and its cost. For coaching, letter planning, profession suggestions and job analysis, **Review choices** or **Review excerpt** reopens the inputs for free. Changing an input clears the old result. **Cancel** stops waiting for a response. A request already completed by the Worker may still use a credit. Use **Check allowance** before trying again.

| Where | What to try | What goes to the Worker |
|---|---|---|
| **Guide me** at the optional follow-up, or **Writing help → Action verbs** | **Ask AI for a question** gives two prompts. **Another question** switches between them for free. Type a real detail and review it before adding it. | Task, setting and language |
| **Tailor my resume**, **My profile → Find matches** or **Review → Keyword and job comparisons → Compare a job description** | Job analysis labels up to six quoted passages and suggests related wording in both languages. Matching runs on your device. In My profile, review exclusions before filtering a copy and use **Undo filter** if needed. | The editable job excerpt and language |
| **Tailor my resume → Match with AI** | Review possible evidence and gaps in English or Indonesian. Confirm a suggestion, pick another example or skip. | 1–5 checked requirements, 1–12 checked examples, language and consent |
| **Cover letter → Plan your letter** | **Plan with AI** suggests opening, example and closing questions. A paired resume can supply a private reminder. Only your approved paragraphs are appended. | Field of work, task and language |
| **Template studio → Profession** | When a search has no matches, **Suggest resume sections with AI** offers up to two related section arrangements. The search, title and chosen design stay in place. | Task, setting and language |
| **Rewrite with AI** in Tailor my resume, a bullet menu, Writing help or Review | Edit the lines to share, check the consent box and choose **Rewrite · 1 credit**. Compare **Before** and **Suggestion**, edit the suggestion and check the destination. **Update this resume** changes the open draft. **Use in copy** stages a change for a new application. On a phone, **Use in editor** still requires **Save & close** to save. | One reviewed bullet, optional job requirement, language and consent including one possible retry |

**Before matching**, check every selected line. The preview masks common contact details and known profile values. Remove any other identifying information or confidential text. Uncheck lines to exclude them. Editing this preview changes only the text to send and clears consent. A gap means AI found no evidence among the selected examples. A valid comparison costs one credit even if every result is a gap. No edits happen automatically. A rewrite needs separate consent and another credit for a valid suggestion.

**Before rewriting**, open **Improve this bullet** or press Alt + Enter. **Edit myself** keeps your writing on this device. Switch to **Rewrite with AI** to review the text to share. **Add job requirement** is optional. A requirement selected in a comparison appears automatically. Remove names, links, contact details and anything confidential from both fields. Changing either field or the language clears consent. The Worker receives both reviewed fields. When it can separate the sentences in a longer bullet, it sends one sentence for editing and restores the rest unchanged. Otherwise it sends the reviewed bullet. The model also sees up to six words shared with the requirement. If the first rewrite fails the checks, your consent allows one automatic retry with the same text at no extra cost. A new submission needs fresh consent.

**Before applying a rewrite**, check the facts, numbers and who did the work. Restore any private details locally in **Suggestion**. **Back to my edit** returns to your private draft. If the wording loses links or formatting, you must approve that too. Direct edits support Undo. From the phone editing sheet, finish with **Save & close** or discard with **Cancel**.

**Import job link** uses the public [Greenhouse Job Board API](https://docs.greenhouse.io/job-board.html), [Lever Postings API](https://github.com/lever/postings-api) or [SmartRecruiters Posting API](https://developers.smartrecruiters.com/docs/endpoints). Only **Load job** contacts the selected board. The browser sends a request for a company and job ID without tracking parameters, credentials or resume content. This costs no AI credit. A board can see your network address and may refuse a request. Paste the listing text if the link is unsupported, blocked or expired.

| Board | Supported public links |
|---|---|
| Greenhouse | `boards.greenhouse.io` or `job-boards.greenhouse.io` with `/{board}/jobs/{id}`, including EU hosts and `/embed/job_app?for={board}&token={id}` |
| Lever | `jobs.lever.co/{company}/{uuid}` and `jobs.eu.lever.co`, including an optional `/apply` suffix. Access depends on the company's cross-origin settings. |
| SmartRecruiters | `jobs.smartrecruiters.com/{company}/{numeric-id}` with an optional job title after the ID |

For long postings, highlight the relevant text and choose **Use selected text**. Send only public job text you have permission to share. The editor sends no other resume fields, files, answers or search history with these requests. Sign out inside an AI control to clear the session. Local drafts remain available to anyone using that browser profile.

**Review without an account** works on this device.

- In **Compare a job description**, choose **Watch with Smart Fit** on a supporting bullet. Smart Fit warns if the last chosen example for that quote changes or disappears. Keep the edit or restore a separate bullet. It checks exact wording and keeps the selected quotes and lines in memory until you clear them or leave the resume.
- **Review → Keyword and job comparisons → Compare job postings** shows wording shared by two or three listings and a possible example from your resume.
- **Interview practice** lets you rehearse a visible bullet or reconcile six fictional orders and write a handover note. Closing the tool clears your notes. It adds nothing to your resume.

## My documents

- [My documents](http://127.0.0.1:5173/dashboard/) shows only work saved in this browser. Choose a blank layout, import a text PDF or Word document, or restore a ResumeSuper JSON backup. Closing setup does not create a resume. The [editor](http://127.0.0.1:5173/editor/) opens available personal work or takes you to the dashboard.
- Select **All**, **Resumes** or **Cover letters**. The **All** view groups matching letters with their resumes. With two or more documents in a view, search by title, name, role, subject or tag and sort by date or title. Choose **More → Edit tags** to label an application. You can add up to eight comma-separated tags of 30 characters each.
- Select **New cover letter → Start a blank letter** to write without creating a resume. Or choose a resume under **Match a resume** to share its contact details, photo and design. A resume can have one matching letter. Selecting that resume again reopens its letter. Use [Cover letters](http://127.0.0.1:5173/dashboard/?letters) to find both kinds.
- From a matching letter choose **More → Save letter as a separate copy** to give it its own contact details, design and history. A standalone copy leaves the original pair intact. Backups, tags and Trash apply to both parts of a pair. Only the active document goes into a PDF, Word or plain text download.
- Choose **My documents** or the folder icon in the editor to return. A pending save must finish first. Resolve a conflict or download an emergency backup if prompted. The [journey review](docs/product/JOURNEYS.md) covers the complete workflow.

## Make a resume

1. Choose **My documents → New resume** or select a template. Pick First job, Experienced, Freelancer or the suggested section order. **Other ways to start** includes the guide, studio, examples and import. A new draft has no example text or photo. If you already have a resume, choose **Import PDF or Word** on the dashboard.
2. Click a field and type. Press Enter in a short field to move to the next detail. Tab also reaches buttons and headings. Press Enter in a bullet to split it. Its menu lets you move it up or down and duplicate it with its links and formatting. Use the toolbar above the page to format text or add a bullet or entry. Choose **Help me start** or **Improve this bullet** on a bullet, or press Alt + Enter. This opens a private editor. AI rewriting requires a separate choice and approval. Open **Writing help** or **Examples** for a sample resume and letter. Restore a dismissed hint in **Help → Show writing tips**.
3. **Content** highlights the section you’re editing. Select another to jump there. The eye changes visibility. Hover over a row or focus it with the keyboard to reveal its six-dot handle. Use the handle to reorder sections or open the section menu. Numbers beside repeated headings help distinguish them in the sidebar. These numbers stay off the resume. **Add section** takes you to the first field, or the heading for a custom section. Undo and redo use Ctrl or Command with Z and Shift Z. This short-term history resets when switching drafts or reloading. Saved versions are available separately.
4. Open **Design → Change template** to compare all 103 designs. Filter by purpose, columns or photo placement. Use the heart to save a favorite. **Recent** shows the last 12 designs opened from the picker. These lists store only design IDs in this browser. The preview opens with the whole first page in view. Use the arrows to switch designs, **Actual size** to read details and **Fit page** to return. Empty pages show writing prompts in the selected language. With your own text, thumbnails approximate the first page. Open the design to see actual page breaks. **Apply** keeps the final choice in one undo step. **Cancel** restores the original. Both return to your editing zoom. **Template studio** brings color, font and layout choices together. In two-column layouts, move sections between columns from the section menu.
5. **Review** links to likely mistakes. It also flags a resume with just contact details. Use **Check text order** to read the visible content and **Download options** to choose a format. For multiple pages, **Try tighter spacing** shows the changed settings if they reduce the page count. Cancel the preview or undo an applied change in one step.
6. **Preview** hides empty fields and controls. **Download PDF** works directly from the editor or preview. A default resume with a name suggests a filename using that name. Use **More download options** to change it for one download. With the keyboard, Tab past the last editor control to **Review resume**, choose **Preview resume** and press Tab for **Download PDF**. Some scripts need your device’s fonts. If prompted, choose **Print or save as PDF** and check the result in print preview.

**Document toolbar.** On a wide screen, **Design** above the page opens Templates, Fonts and Layout. Click a field to replace this row with its formatting tools. Writing help and Review stay on the right. Open **More tools** (⋯) for zoom, design shortcuts and available entry actions such as Move or Duplicate. Click blank space or press Escape from the field to return to the default row. The page count appears beneath the paper.

**Formatting.** Choose bold, italic, underline, subscript or superscript before typing or after selecting text. Use Ctrl or Command with B, I or U for the first three. **Justify** and **Align left** affect the whole body field. To add a link, select words or choose **Link field**. Ctrl or Command with K edits the link at the caret, or links the whole field when nothing is selected. Press Alt + F10 while editing to reach the toolbar. Use the arrow keys to move between buttons and Escape to return to the text.

**Before downloading**, look for **Add an email or phone** if you want employers to contact you. You can always export a draft without contact details. If the side column is empty, open **Preview** and choose **Try one column** to compare the Classic layout. Cancel keeps your current design. You can undo an applied change.

**Dates, skills and languages.** Keep typing freely or use **Pick dates**, **Edit skills** or **Set proficiency**. Choose a single date, a range or a current role, with optional months. In a list, select an item to rename, reorder or remove it. Use **Done** to apply the changes together. **Cancel** leaves the original wording intact.

Open **Actions** beside **Design** for writing and document tools. On wide screens, **Pin actions** keeps them beside the page. **Writing tools** includes saved text and a text preview. In **Job applications**, use **Compare a job** to check keywords locally or **Tailor my resume** to review changes in a separate copy. **Manage → Make a copy** duplicates the document without a job description.

**Before you download**, check the name and how an employer can reach you. **Add an email or phone** appears above the page when both are blank. It opens the email field. You can still download a draft without contact information. If the side column is empty, open **Preview** and choose **Try one column** to compare Classic. Cancel to keep the original or apply the design and use Undo if you change your mind.

**On a phone**, tap **Edit details** to open a large input or tap a specific field. Select words for quick formatting or tap **More formatting** for the full set. Changes from a date or list tool stay in this input until you confirm the field. **Templates** lets you compare designs directly. Open **Tools** for the sidebar, then **Actions** for writing and document tools. On portrait phones, Undo and Redo sit beside Edit details and Templates. **Save & next** and the back arrow save the current field and skip section headings. Use **Skip section** at the first empty field to move past a blank section. Tap a heading directly to rename it. **Cancel** discards the current edit. Tap **Save & close** and check the save indicator before leaving. A browser may skip the warning about unconfirmed changes, especially when closing an app.

**Design** lets you try four font and color combinations and three spacing presets. Each change takes one undo step. You can also choose among four fonts, twelve accent colors, heading styles and optional icons. Adjust size, margins and paper (A4 or US Letter). Photos can use a circular, rounded or square frame. **Page numbers** adds the current and total pages to PDF, print and Word. A number can change where the text breaks, so check Preview.

### Choose a format for your work

The gallery has 61 one-column and 42 two-column designs. Each of the nine collections below has seven layouts. Use the column filter to narrow the list, or open **Compare designs** to see the same resume in two styles.

| Collection | Suggested starting sections include |
|---|---|
| [Editorial](http://127.0.0.1:5173/#editorial) | Selected stories and editorial experience |
| [Portfolio](http://127.0.0.1:5173/#portfolio) | Selected projects, tools and techniques |
| [Academic](http://127.0.0.1:5173/#academic) | Publications, research and teaching, grants and honors |
| [Executive](http://127.0.0.1:5173/#executive) | Executive profile, leadership experience and board service |
| [International](http://127.0.0.1:5173/#international) | Languages, work history and qualifications |
| [Entertainment](http://127.0.0.1:5173/#entertainment) | Credits and training |
| [Engineering](http://127.0.0.1:5173/#engineering) | Engineering projects, technical skills and certifications |
| [Community](http://127.0.0.1:5173/#community) | Community experience, programs and languages |
| [Craft & trades](http://127.0.0.1:5173/#craft) | Selected work, training, tools and techniques |

Choose **Suggested sections** to start with the corresponding headings. For example, **Credits** asks for a production, role and company or director. You can rename, move or remove any of these sections. **Guide me** uses ordinary project and experience headings for general answers. Names such as Kyoto and Zurich describe the design. Check the employer’s requirements for any specific form.

In **Design → Change template**, filter by field or search by design name and description. The preview uses your own visible work when available. Changing the look of an existing resume preserves its headings and entries.

### Creative Collection

Open the [Creative gallery](http://127.0.0.1:5173/#creative) to browse 18 layouts. Choose **Compare designs** to put the same content in two layouts. A gallery start gives you an empty resume. Only the gallery and explicit examples use fictional work.

- **Show a project.** Add a title under **Projects**, open its entry menu and choose **Link project title**. Use a link you are happy to share. In the seven [Portfolio layouts](http://127.0.0.1:5173/#portfolio) or [Canvas Pro](http://127.0.0.1:5173/editor/?template=canvas-pro), choose **Add project image** to place a thumbnail beside a heading. Pick a JPG, PNG or WebP up to 10 MB. The browser takes a centered 3∶2 crop and saves a 384 × 256 JPEG. Keep your original separately.
- **Pick a PDF.** Open the arrow beside **Download PDF** or go to **Review → Download options** or **Design → PDF download options**. **My design PDF** keeps your visible design, including any images. The main **Download PDF** button does the same. **Standard PDF** keeps the visible text and links in a single column on the same paper size, without pictures or decorative artwork. With the default filename it adds “ – Standard”. Check the page breaks in the file before sending it. Neither choice changes your saved design. For a matching pair, use the same PDF choice on the cover letter and download it separately.
- **Keep control of your work.** Other templates keep project images in your draft for a return to a portfolio layout. Editable backups include hidden items and images. Use this build or newer to restore backups with project images. When starting from a career profile, select **Include project images** to bring thumbnails with the chosen project headings.

### Photos and examples

**Hide photo** keeps the image for later and removes it from the page, personal thumbnails and outgoing documents. You can still use **Profile photo** to replace or remove it. Replacing a hidden photo keeps the new image hidden. A hidden photo is still in your editable backup.

To explore the [editable example](http://127.0.0.1:5173/editor/?example=1), choose **Document options → Open example**. You can download it. If you edit it and recognizable example details remain, the editor asks you to check them before downloading or printing. **Start a clean resume** keeps the edited example separate. Always check the final document, especially when printing directly from a browser menu.

Select **EN** or **ID** at the foot of the sidebar (under **Tools** on a phone) to change the interface and default headings for new sections. Text already in a document stays as written.

## Tailor and check a resume

These tools are optional. You can download at any time.

- **Writing help → Action verbs** offers examples for ten kinds of work, including a first job. Open it from a bullet with F1 or tap **Examples** on a phone. Pick a field of work and compare the two versions of the example. Use your own facts. Opening help leaves your words unchanged.
- **Review → Keyword and job comparisons → Compare a job description** accepts up to 30,000 characters in English or Indonesian. Select **Compare** to see up to 24 terms and where they appear in your job title and visible entries. The comparison skips hidden material, contact details and the letter. It can miss synonyms and count unrelated uses of a word. Add a skill only if you can explain how you used it. Closing the comparison or leaving the page clears the posting. It stays out of saved drafts and backups.
- **Review → Readability and writing** points to issues such as repeated bullets, inconsistent dates and tight spacing. Follow a suggestion to its field or design setting, make the change you want and check again.
- **Test PDF text order** on that screen creates a temporary PDF and reads it back on your device. Inspect the extracted text, especially for columns. Other readers can interpret a PDF differently. The test uses the import limits below. You can still download larger documents.

## Bring a file, reuse work and write a letter

- **Import PDF or Word** in **Start yours**, **My documents** or **Document options** reads the text locally. Correct it, inspect the detected fields or uncheck **Organize into editable fields** before creating a separate draft. Columns may interleave and headings or dates may be misidentified. Images, layout and original formatting are not recreated.
- Choose a text PDF or DOCX up to 8 MB and 80,000 characters. PDFs can have up to 30 pages. Scans need text recognition first. Password-protected documents and legacy `.doc` files are unsupported. Only the main Word document body is read.
- **Saved content** on the dashboard lets you add, search, filter, copy and remove reusable text. In the editor, select text or place the cursor in a field, then open **Document options → Saved content**. Save the selection or choose **Insert** to reuse an entry. You can undo the insertion. Removing saved text leaves inserted copies alone.
- **Content → Cover letter** uses the same profile, photo, design and paper as the resume. A profile change affects both. Letter paragraphs use the full width. Choose **Back to resume** to return. Each download contains only the document you are viewing.
- Choose **Download PDF** to keep the layout. The arrow next to it opens **More download options**. Enter a file name for this download without changing the draft title. **Word** uses editable single-column text, bullets and links with common fonts. Page breaks can change. **Plain text** keeps visible words and link labels in reading order for application forms. Images, page numbers and link destinations are omitted.
- **Download editable backup** saves a private JSON file for ResumeSuper. It can include both the resume and its letter, hidden entries and photos. Keep this file for recovery.

## Keep and recover drafts

The editor stores drafts in this browser’s IndexedDB. Clearing site data or losing the browser profile can remove them. There is no online copy or account recovery. People with access to this browser profile can see the drafts.

- **My documents** opens the dashboard. Select **More → Make a copy** to create a separate version or **More → Move to Trash** to set one aside. Open an item in Trash to recover it before permanent deletion. **Clear device** removes this editor’s local data after confirmation. It cannot remove downloaded files.
- Use **Make a copy** on your master for each job. Copies get distinct names and their own editing history. Select the name to rename a copy. To bring back a hidden job, open its section menu and select **Show** beside its title.
- Open the save indicator or **Document options → Version history** to inspect up to ten previous saves and restore one as a new revision. Permanent deletion removes that draft's saved versions. **Clear device** also removes saved content, template favorites and recent design choices.
- The save indicator and **Document options** offer an editable JSON backup. **Back up all** includes Trash. Backups include each draft's type, tags, current text, styles, photo, hidden entries and any matching letter. Earlier versions, Saved content and the choice of source resume stay in this browser. After restoring the document from backup or Trash, select it again under **My profile**. Keep backups private and send only the intended PDF or Word file to employers. Files can contain up to 500 drafts and 20 MB of data.
- **Restore backup** shows a summary before importing separate copies. A single active copy opens in the editor. For a collection, the document list focuses a restored copy. If every item was in Trash, the app opens Trash. Existing drafts keep their IDs. Use the current editor to open backups with new styles, tags or standalone letters. Older builds may reject drafts and backups with underline, subscript, superscript or justified paragraphs.
- If two tabs edit the same document, choose **Review saved version**. Expand **Unsaved edits in this tab** to compare them. Save a separate copy to keep both. If the saved version changes again, the editor asks you to review the new revision. If saving fails, keep the tab open and download an editable backup.
- Phase 1 data at the same origin is migrated automatically. The original key remains until the new record is verified. If verification fails, **Save original Phase 1 file** preserves the old input. A valid original JSON file can also be restored manually. See [migration and rollback notes](docs/product/DELIVERY.md#recovery-and-rollback).

## Development

With [Vite running locally](http://127.0.0.1:5173/), use `node scripts/layout-guides.mjs` for the first 40 designs and `node scripts/specialty-guides.mjs` for the other 63. Append a template ID to either command to regenerate just that design. The [shared generator](scripts/layout-guides.mjs) measures neutral prompts in an isolated browser using the editor's default A4 layout. It checks that each English and Indonesian resume and letter fits one page and that the resulting SVG loads.

Vite builds static HTML, CSS and TypeScript. No backend is required. The app uses self-hosted fonts and has no analytics. The [editor icons](src/editor-icons.ts) are included in the editor and dashboard HTML. The dashboard loads either starter templates or the document list. Editing inputs load when starting or opening work. The editor’s Indonesian labels use a versioned JSON file from the same origin. Guided creation, the studio, the profile tools, document readers, style presets, download options, and the PDF and Word generators load on demand. Vite serves the homepage separately. The [Vite configuration](vite.config.ts) serves the same application shell at `/dashboard/` and `/editor/` in development and emits both static paths in production. They share migration, recovery and one editing session. Home checks for work without writing drafts.

| Files | Responsibility |
|---|---|
| [Interface guide](docs/product/DESIGN.md), [shared styles](src/system.css), [page controls](src/page-controls.css) | Visual conventions, controls, focus and the boundary between editing and printed content |
| [Homepage](index.html), [feature illustrations](src/home/features.css), [navigation](src/home/main.ts), [return visits](src/home/returning.ts) | First visit, language choice, legacy entry links and read-only draft detection |
| [Menus](src/home/navigation.css), [comparison](src/home/why.ts), [tool directory](src/home/tools.ts), [industries](src/home/industries.ts), [pricing and help](src/home/closing.css) | Homepage navigation, bilingual examples, free offer, FAQ and project information |
| [Style selector](src/home/hero.ts), [waves](src/home/waves.ts), [example navigation](src/home/tools.ts), [feature tour](src/home/tour.ts), [design](src/home/customize.ts), [page fit](src/home/fit.ts), [copies](src/home/copies.ts) | Interactive homepage illustrations with fictional data and reduced-motion support |
| [Catalog](src/catalog.ts), [gallery](src/home/gallery.ts), [walkthrough](src/home/demo.ts) | Shared template options, preview controls and a four-step tour from design to PDF |
| [Dashboard](src/dashboard.ts), [document list](src/dashboard-documents.ts), [starter layouts](src/dashboard-templates.ts), [styles](src/dashboard.css), [document actions](src/document-tools.ts), [guide generator](scripts/layout-guides.mjs), [personal previews](src/paper-preview.ts) | First use, personal documents, search, sorting, Trash and local file actions |
| [Editor](editor/index.html), [model](src/model.ts), [backup](src/backup.ts) | Document types, examples, history, backup validation and migration |
| [storage](src/storage.ts), [session](src/session.ts), [library](src/library.ts), [versions](src/versions.ts) | IndexedDB transactions, revision checks, autosaving, recovery, saved achievements and library commands |
| [app](src/app.ts), [input loading](src/editor-input.ts), [ui](src/ui.ts), [touch](src/touch.ts), [review](src/review.ts), [selection](src/selection.ts) | Editing commands, controls, phone fields, review and caret restoration |
| [Workspace styles](src/workbench.css), [style presets](src/style-presets.ts), [file options](src/file-options.ts), [icons](src/editor-icons.ts) | Responsive controls, coordinated styles, export choices and static SVG paths |
| [marks](src/marks.ts), [format](src/format.ts), [field tools](src/smart-fields.ts), [locale](src/locale.ts), [Indonesian messages](src/indonesian-messages.ts) | Formatting ranges, selection tools and interface language |
| [Interview](src/interview.ts), [wording](src/interview-writing.ts), [entry points](src/launch.ts) | Local questions, optional wording and handoff after approval |
| [Studio](src/studio.ts), [professions](src/professions.ts), [collection](src/collection.css) | Profession starts and independent design controls |
| [Profile](src/career-profile.ts), [selection](src/career-copy.ts), [local storage](src/profile-store.ts) | Local comparison, selective copying and atomic source checks |
| [guidance](src/guidance.ts), [bullet help](src/bullet-help.ts), [coach](src/coach.ts), [writing](src/writing.ts) | Full examples, suggestions for specific occupations and bullet feedback |
| [inspection](src/inspection.ts), [check-pdf](src/check-pdf.ts), [job-match](src/job-match.ts) | Optional readability checks, PDF text comparison and local job comparison |
| [templates](src/templates.ts), [layout](src/layout.ts), [pdf](src/pdf.ts), [word](src/word.ts) | Template definitions, measured page breaks, reading order, PDF and editable Word generation |
| [importer](src/importer.ts), [review after file selection](src/import-review.ts), [reader](src/read-file.ts), [mapping](src/map-resume.ts) | Local file handling, review and conversion to a new resume |

## Verify changes

```sh
npm run build
npm run preview
```

The static build lives in `dist/`. It expects a secure origin with the files at the site root. Serve the three directory indexes at `/`, `/dashboard/` and `/editor/` and keep the asset paths intact. The dashboard and editor share a document shell. Sending all routes to the homepage breaks direct links. A change of scheme, hostname or port gives the browser a separate draft store. Use an editable backup to transfer work.

The [AI pilot](src/ai-available.ts) enables sign-in and generation only on the development and test origins. Elsewhere, the editor can compare pasted job text, tailor a copy and export without a Worker. The [standalone checks](tests/home-download.spec.ts) serve built files through Playwright at a simulated HTTPS origin, verify both PDFs and restore a backup in a fresh browser profile. To repeat just those checks after building, run `npx playwright test tests/home-download.spec.ts -g "static build"`, then `node scripts/test-engines.mjs tests/home-download.spec.ts -g "static build"`.

For a fresh checkout, install the Playwright browsers once after `npm ci`. The local development server can stay on 5173. Leave port 4180 free for the test preview.

```sh
npx playwright install chromium webkit firefox
npm run verify
```

`npm run verify` checks formatting, builds once with strict TypeScript checks, runs the main Playwright suite, then runs the portable workflows in WebKit and Firefox. Run `npm test` or `npm run test:engines` to repeat either suite separately. The main suite uses installed Chromium or the local Chrome channel. Set `BROWSER_CHANNEL=chrome` to select Chrome. The WebKit and Firefox runner honors `PLAYWRIGHT_BROWSERS_PATH` and can use the existing project cache in `tmp/browsers/`.

Run `npm run measure` separately with port 4180 free. It builds the app and measures five independent cold loads each for home, dashboard and the explicit editor example. It also measures time to the first field after choosing sections, paired exports and 100 insertions on three pages in throttled desktop Chrome. See [the measurement conditions](docs/product/DELIVERY.md#performance).

With the development server on port 5173, `npm run previews` rebuilds the 103 gallery previews and matching sample letter from fictional data in an isolated profile. Run `npm run previews -- --compare` to refresh the separate comparison set. See [asset notes](ASSETS.md) for the sample portrait and font notices. The [original sample PDF](output/pdf/resume-super-sample.pdf) is the Phase 1 reference.
