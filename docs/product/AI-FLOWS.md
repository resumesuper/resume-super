# Guest and signed-in journeys

[Feature tracker](AI.md) · [Research and costs](AI-RESEARCH.md) · [Current app](../../README.md#three-ways-to-get-started) · [Delivery](DELIVERY.md#guest-flow-audit)

**Decision · 21 December 2026.** Everyone gets the full local workflow. **Every live AI action requires a signed-in account.** Offer extra help where a writer gets stuck, with the existing action still visible. Signing in alone checks the allowance. It never starts generation, shares a document or changes a draft.

The [local pilot](../../README.md#optional-ai-tools) uses a Google ID token and a shared allowance of three credits per UTC day. Writers can review, redact and share selected examples for matching or a single bullet with an optional job requirement for rewriting. Each request needs explicit consent. A public Greenhouse, Lever or SmartRecruiters lookup and job excerpt analysis are separate requests. Letter text, surrounding fields, typed answers, search terms and files stay on-device. See the [tracker](AI.md) for current status. There is no public deployment.

## Feature freeze

See the [experience checklist](REFINEMENT.md) and [consent and cancellation checks](../../tests/refine-trust.spec.ts). The matching panel offers **Compare on this device** throughout. An exhausted account sees the reset time and can continue locally without reviewing a disabled submission. Rewriting shows the one-credit cost on the action. A rejected request leaves the reviewed text available and requires fresh permission. A successful last use keeps the editable result first. Back, Escape and close protect manual edits. These changes leave the Worker, allowance and review boundaries intact.

## Earlier observations

Before the pilot, an isolated Chrome walkthrough used a fictional first-time applicant on a 1440 × 940 desktop and a separate Indonesian touch session at 360 × 720. These observations identify places to test, without establishing how real applicants behave.

| Moment | Observation | Change worth testing |
|---|---|---|
| Guide me | “I helped at my parents’ food stall” already triggered “What did you handle yourself?” Adding WhatsApp orders produced usable wording. The Indonesian path also offered the original and revised wording. | Keep both choices free. Offer a more specific question only if the writer wants one. |
| Writing help | The approved stall example appeared beside a campus-event example under **Action verbs**. | Start on a closer example when the writer has chosen a topic. Keep the existing field picker and reuse the confirmed topic in optional coaching. |
| My profile | A vacancy required order processing and preferred cash handling. **Keep only matches** reduced three sections to one. It kept cash handling and excluded the WhatsApp work example. | For everyone, preview what would disappear before filtering. Ask whether taking orders supports the requirement. Do not assume it does. |
| Template studio | Searching for “omnichannel order desk coordinator” offered general sections. Choosing Law student and returning from Guide me kept the studio open without creating a draft. | Preserve the fallback. Try local aliases before spending an AI use on role selection. |
| Letter and export | The matching letter carried the company and role into an empty body. Resume and letter PDFs contained their respective fictional text. Canceling PDF import left the two drafts intact. | Offer help at the blank letter body. Keep import, file checks and export independent of AI. |

## Where help belongs

The [feature tracker](AI.md) records what is implemented. Guests can finish without seeing a login dialog. The dashboard and editor have an account button. Individual AI tools also offer sign-in where needed.

| Existing surface | Guest and signed-in baseline | Optional signed-in addition |
|---|---|---|
| Home, setup and My documents | Start blank, import, start guided, try a profession, practice with the interactive example, open existing work or return to editing. | The homepage links to the account dialog. **Sign in for AI** and **AI account** are separate from **My profile**, which points to a local source resume. |
| Tailor my resume | Paste a posting or confirm a [supported import](../../README.md#tailor-my-resume). Compare full examples on the device, choose or write an example and review an independent copy with a choice of PDF layouts. | F02 labels quoted requirements. F06 compares selected evidence. F05 rewrites one reviewed bullet. Each runs independently. |
| Homepage examples and dashboard layout guides | Browse fictional applications, enlarge a resume or letter guide and choose a layout without creating a draft. | Keep browsing local. Carry a chosen profession into Guide me. Use F01 there only if requested. Never turn a sample applicant’s details into suggested personal claims. |
| Guide me → Goal and Experience | Choose a role or skip. Describe paid work, family work, a project, volunteering or study. The live page follows the writer. | **Ask AI for a question** at the optional follow-up, after the writer has tried describing a task. Keep the six-part sequence and existing preview. See F01 below. |
| Guide me → wording, Education, Skills, Contact and Review | Confirm the printable wording and bullet count. Review after one entry or continue to education, skills and contact. A study-only start can skip experience. | Reuse a question about a class project if requested. No inferred skills, contact analysis, mandatory answer or automatic rewrite. |
| Template studio → Profession | Search either language, choose general sections or pick a profession. Design choices remain independent. | **Suggest resume sections with AI** only after unsuccessful search and only if local alias matching proves insufficient. Never offer this in design-only mode. F04. |
| My profile → Tailor my resume | Select visible items, compare pasted words locally, preview, change design, optionally pair a letter, create an independent copy. | **Analyze requirements** next to Find matches. Distinguish required and preferred items, then review possible evidence before changing any checkboxes. F02. |
| More → Make a copy | Duplicate a document safely without supplying a vacancy. | Leave the quick copy action alone. Offer the same comparison in the new resume’s editor when the writer asks. |
| Writing help → Action verbs and Review → Readability and writing | Use F1 or Examples on a phone. Read tips and examples or jump to the flagged field. | Reuse F01 beside **Your line**. A review flag opens the field. Only a separate request runs AI. |
| Review → Keyword and job comparisons → Compare a job description | Review terms on the visible resume. Select a matching bullet with **Watch with Smart Fit** to keep checking it after closing. | Reuse F02 here. Offer **Rewrite with AI** on a matching bullet. Prefill the exact requirement and let the writer remove or edit it. F05 requires separate consent and uses a separate credit on success. |
| Bullet menu and Writing help | Edit the bullet directly, compare local examples or use action verbs. | Offer **Rewrite with AI** for one nonempty bullet. The phone sheet keeps the edit pending until **Save & close** or **Save & next**. |
| Review → Keyword and job comparisons → Compare job postings | Paste two or three different listings. Check shared terms against their quoted wording. | Fully local for everyone. Clear text and results on exit. |
| Review → Interview practice | Choose a visible bullet and rehearse the action and result, or try a short order exercise. | Fully local for everyone. Clear notes on close. No automatic claims. |
| Saved content | Search and insert a chosen passage into the active field. | While comparing, let the writer look for related saved examples locally. Never search the library remotely or silently include an item. |
| Cover letter → Letter body | Write from scratch, use an example or reuse saved text. A standalone letter has its own details. | **Plan with AI** offers a short outline. Choose an example locally and write the paragraph. F03. |
| Import, design, preview and output | Review detected fields before creation. Try layouts and spacing, check PDF order and export the chosen file. | No AI during file handling. After import, ordinary Writing help is available. If shortening for page fit removes the last supporting line, reuse the active comparison to warn locally. Keep the warning outside the document and allow export. |
| Versions, backups, Trash, conflicts and restore | Recover local work, check revisions and transfer a backup without an account. | No AI. Account changes never clear local drafts or authorize a restore or overwrite. |

## A09 · Tailor my resume

1. Pick a source resume. The editor starts with the open one. The dashboard lists eligible personal resumes. When there are no personal resumes, offer import and creation first. An explicit move into setup keeps pasted job text in memory in this tab. The writer can clear it or choose **Return to job**. Leaving the new draft, signing out or reloading clears the handoff. Practice uses fictional examples and creates no document. It never starts a live analysis, comparison or rewrite, even for a signed-in writer.
2. Pick the role or passage to work on. Compare locally, review the lines to match with AI or redact a job excerpt for analysis. Returning to the job step retains the same selection and redactions. Reopen the result without another request. Changing the input clears stale results.
3. Match each quote to a visible bullet. Skip, choose a different bullet, edit privately or request a rewrite. The same bullet can support several requirements. Approved edits remain provisional until the copy is saved.
4. Review all changes, keep or revert each one and choose a name. Saving checks the original revision and reserves a distinct name together. A changed source blocks creation. The separate resume keeps the design and hidden sections, excludes the paired letter and never stores the posting. The PDF uses normal export checks. Back and Escape protect pending changes within the app.

## Six pilot interactions

For each action, sign-in and the credit check occupy the same space. Only the button showing the one-credit cost submits a request. Canceling stops the browser from accepting a late response and leaves the reviewed inputs in place. A valid result that reached the Worker before cancellation can still use a credit.

In coaching, job analysis, letter planning and profession suggestions, the result replaces the form. **Review choices** and **Review excerpt** show the inputs again without starting a second request. Editing the inputs clears the old result. A pending answer in Writing help requires a decision before dismissal or a separate rewrite. In Tailor my resume, skills and language lists remain available for comparison and private editing. The rewrite action applies to bullets.

### F01 · Ask a better question

**First priority.** Use one coaching control in [Guide me](../../src/interview.ts) and [Writing help](../../src/writing-examples.ts). The first surface has the applicant’s story. The second already shows the current line. Neither needs a chat window.

1. Keep the existing local question and editable field. If the writer requests help, let them choose a generic topic such as *Taking orders* and a setting such as *Family work*. Offer a skip or a different topic. The free-text job title and what they typed remain on the device.
2. For a signed-in writer, preview the exact choices and output language. After confirmation, request a small set of questions in one call using only those approved catalog values. Choose one locally. **Another question** cycles through the same set without another request.
3. For example, ask “What did you do when a customer changed an order?” or “Apa yang Anda lakukan saat pelanggan mengubah pesanan?” Provide **That didn’t happen** so the question never implies a fact. A study example could ask which part of a group assignment the student handled.
4. Keep the answer editable on-device. Show the local wording preview. Preserve **Use my words**, manual edits, Skip and Back. In the editor, show the original alongside a proposed line, preserve links and emphasis, and apply only on approval in one undo step. In Guide me, save nothing until **Create resume**.

Test this against a better hand-written occupation prompt. Keep the simpler option if live questions do not elicit additional truthful detail. Sign-in adds friction, so measure completion too.

### F02 · Tailor without losing relevant experience

Use a single analysis design in [My profile](../../src/career-profile.ts) and [editor comparison](../../src/job-match.ts). Their actions differ. My profile selects what enters a new application. Review checks the document already open.

1. Preserve **Find matches** and **Compare** as local actions. Let the applicant preview a public Greenhouse, Lever or SmartRecruiters posting, select one role and correct extracted text. Unsupported links fall back to paste. Fetching a link grants no AI permission.
2. Show writers the exact job excerpt to send to Cloudflare. Use one confirmed request for requirements, quoted sources, English and Indonesian search phrases and submission instructions. The resume, answers, saved text, contact fields and files stay local. Reject unverifiable quotations.
3. Show “Order processing · Required” above “Cash handling · Preferred.” Suggest the WhatsApp line as **Possible evidence** on-device. Ask “What did you do after receiving an order?” The applicant chooses the line, dismisses it or edits their description. Near ties, conflicting actions and suggestions that rely on translation or weak evidence need confirmation. Ask whether the applicant did the same task. In Tailor my resume, **Compare full examples** includes visible lines that the matcher overlooked. Switching examples clears confirmation. Search appears for six or more bullets and stays on the device. The writer can skip a requirement. Any previously approved edits remain available to undo in Review. In Review and My profile they can dismiss a suggestion without keeping or watching it. A negated phrase or a title alone cannot establish a skill.
4. Show which evidence would disappear before filtering. Preserve the selection through **Choose design → Back**. An ordinary collapse or temporary preview can retain the comparison in memory. Closing the comparison, creating the copy or leaving the page clears it. Do not carry the post into the letter, files or a later editor session.
5. **Watch with Smart Fit** keeps only chosen requirements and exact examples with their formatting in memory after closing the comparison. Warn when the last selected example no longer matches its visible entry. Let the writer keep the edit, undo, or restore an extra line in the original visible entry. Clear checks on request or when leaving the document. Never block preview or export.

### F03 · Start a letter from one example

In the existing [letter editor](../../src/ui.ts), keep the body editable and offer **Plan with AI**. The writer chooses a generic role category and a theme, such as customer service. Send only the selected catalog values and language after confirmation. Return prompts for an opening, an example and a close. For example, “Which customer request did you handle, and how did you follow up?”

The writer may select one visible bullet from a paired resume on the device. A standalone letter starts without resume context. Neither flow sends the company, letter or bullet to the model. Preserve the existing body on dismissal. No generated assertions, automatic signature or send action.

### F04 · Suggest existing professions

Try local aliases in Template studio first. If there is no suitable match, let the writer choose a task, setting and language. Keep the typed search and title local. The signed-in suggestion can rank up to two existing arrangements. Let the writer decide whether to choose one. Preserve their title, design and ability to go back.

### F05 · Review one rewrite

1. **Help me start** opens a private writing prompt. **Improve this bullet** starts with a single local field. **View original** appears after an edit. **Rewrite with AI** opens a separate version of the text within the same dialog. **Add job requirement** reveals an optional second field. A requirement from a job comparison is visible immediately. Returning to **Edit myself** keeps the private draft. Switching back preserves the reviewed wording, requirement and language. If the writer redacted a passage, keep those redactions even after the private version changes. A public posting lookup or analysis gives no permission to send a bullet. Do not attach other fields or link targets.
2. Ask the writer to remove confidential details. Require a fresh checkbox and **Rewrite · 1 credit** for each request. The Worker checks the requirement and sends the model the reviewed bullet or one sentence from it and up to six shared words. Any input or language change clears consent. The checkbox covers one automatic retry of the same input if the first candidate fails validation. Transport failures and discarding a displayed edit never trigger a retry.
3. Show the original line beside an editable suggestion. Check responsibilities, quantities, tools and any redacted details. The writer can restore private details locally in **Suggestion**. Reattach only formatting with a clear destination and require approval for loss.
4. **Keep original** discards the proposal. In contextual editing, **Back to my edit** returns to the private version. **Update this resume** changes the open bullet and **Use in copy** stages an edit for a separate application. On phones, **Use in editor** changes the pending text, with **Save & close** or **Cancel** still available. Undo restores the committed line. Discard unapproved output when the session ends.

### F06 · Match the job with selected examples

1. Start **Match with AI** from the job step or **Match my resume with AI** before making edits in Match. A separate job analysis is available under **Need help finding the requirements?** A pasted posting can go straight to the local list of requirements. Job analysis is optional. Skipping sign-in or closing the preview leaves the local comparison available.
2. Review the checkboxes and editable text. Show the first eligible lines within the limits. Exclude hidden entries, summaries, custom sections, contact fields, employer names in entry labels and job titles. Visible education and certificate titles may be checked as read-only evidence. Ask the applicant to remove any remaining identifiers from the text. Editing a line or changing the selection clears consent.
3. With fresh consent, send 1–5 checked requirements and 1–12 checked examples, plus the interface language. The model sees numbered lines. Map the returned numbers back to the checked originals. Distinguish AI suggestions, gaps in the selection and private comparisons. A gap must never fall back silently to a weak word match.
4. Ask writers to verify any AI suggestion before editing. They can override the suggestion or skip. The original stays on the device. A separate rewrite opens with the redacted example when available and requires fresh review and consent. Review, saving and PDF export use the ordinary local copy workflow.

## Access and interruption rules

Open **Sign in for AI** from My documents or the editor. A homepage link only opens the local dialog. Loading Google requires an explicit action. **AI account** shows the shared remaining credits, reset in local time and sign-out. The session stays in memory for at most an hour and ends on reload. Tabs share invalidation signals where supported. Tokens, writing and account details never travel over that channel.

| State | Expected behavior |
|---|---|
| Guest asks for AI | Offer sign-in and a private route in the same panel. Preserve the same screen, answer, scroll position, selection, preview and keyboard focus on cancellation. No inference or allowance use. |
| Sign-in succeeds | Return to the same step. Show the inputs, service, expected usage and remaining allowance. Require an explicit action before each new request. No automatic submission. |
| Request arrives at the server | Verify the current session and permitted action before reserving quota or contacting the model. Reject missing, invalid or expired sessions even if the UI is bypassed. Keep provider credentials server-side. A local profile or a browser flag proves nothing about identity. |
| Busy, offline, out of uses or service disabled | Keep all local controls usable. Explain the relevant limit or outage once beside the action. Show the reset time when known. No silent retries, paid fallback or login loop. |
| Answer changes, document changes, user backs out or cancels | Cancel pending work and discard late results. Never replace newer writing. Recheck the active document, revision, field and selection before applying. Preserve unsaved phone input and the original local task. |
| Sign-out, expiry or account switch | Drop pending and unaccepted AI output across tabs. Preserve accepted writing as ordinary local content. Keep local drafts and explain that they remain visible in this browser. Never show a previous account’s allowance or results. |

**Implementation risk.** The shared [editor click handler](../../src/app.ts) closes an open dialog for generic actions. [Guide me](../../src/interview.ts) cleans up unsaved work on close. An authentication redirect or a replacement dialog could discard it. Keep sign-in separate from that handler. If the provider cannot preserve the screen, let the person continue locally. Never put unfinished answers or a job posting in a URL or persistent storage to resume sign-in.

**Pilot allowance.** The six actions share three credits per verified account per UTC day. The Worker holds a credit while generating and charges it once for a validated result. A rejected output or generation failure releases the hold. Choosing **Keep original** or undoing a valid edit does not refund the credit. Each model call counts toward the [separate safeguards](../../backend/README.md#free-tier-controls), including failed calls and retries. A long request may be refused while a smaller one still fits. If the shared budget is fully in use, **Check allowance** can refresh the balance after a hold clears. A refusal does not use a credit or authorize an automatic resubmission. Help, local comparison and export cost zero.

## Verification protocol

- Use fictional fixtures and a mock service first. Run each guest route with auth and AI endpoints blocked. Assert zero model calls, no login prompt on Next, no draft before approval, usable imports, editable letters and selectable PDFs.
- Repeat with a valid, expired and switched account. Check direct unauthenticated requests, canceled login, repeated clicks, incognito, concurrent tabs and shared exhaustion. Confirm request bodies contain only previewed, permitted fields. Never log personal text.
- While a response is delayed, change a line, cancel a phone edit, switch roles, close comparison or change the source elsewhere. Check focus, undo, links, hidden content, profile revision checks and no stale insertion.
- Exercise desktop keyboard and narrow touch layouts in English and Indonesian. Compare matched-pair and standalone letters. Inspect drafts, backups, links, clipboard and exports for leaked prompts, unapproved claims or posting text. Keep optional code out of the initial 50,000 gzip bytes.
- In a future [observed trial](VALIDATION.md#three-flagship-experiences), compare guest and assisted attempts on equivalent fictional tasks. Count completed applications, unsupported claims, recovered relevant examples, time and AI uses separately by language. A faster draft with invented details fails.
