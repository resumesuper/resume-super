# AI Tailor feature tracker

[Roadmap](../../ROADMAP.md) · [Research, costs and test cases](AI-RESEARCH.md) · [Delivery](DELIVERY.md)

**20 December 2026 · Proposal for review.** No hosted AI, account requirement, billing or change to the [local-only brief](../../ULTRA.md#three-flagship-experiences) is approved. Start with [Guide me and My profile](../../README.md#three-ways-to-get-started), job comparison and PDF review.

## What to try first

**Help applicants find experience they can explain, then check that it survived the final edit.** Start in My profile with one bilingual exercise.

**Where Cloudflare fits.** A01–A08 can run locally with small, reviewed resources drafted by Workers AI from fictional examples. No applicant needs a model download or an account for these features. H02 imports a job link without AI. Only H03 would call a live model to analyze a selected posting.

Imagine a first-time applicant tailoring a copy for an order desk.

| What the applicant sees | What ResumeSuper does |
|---|---|
| The posting asks for “order processing.” The profile says “Menerima pesanan melalui WhatsApp.” | Show the two lines side by side as a possible connection. Keep each in its original language. |
| “What did you do after an order arrived?” | Offer a question, with Skip. If the applicant only took messages, keep that distinction. |
| The applicant confirms they recorded orders and checked quantities. | Preview their approved wording on a new copy. Leave the original alone. |
| Removing a line to fit one page would drop their only example. | Show the affected requirement and offer Restore or Keep edit. Let them download either way. |

The useful test is whether a first-time applicant can produce a stronger, truthful second copy unaided. [Ten checks of the current matcher](AI-RESEARCH.md#what-the-current-comparison-can-see) explain the choice.

## Work list

Use the ID in issues and commits. Update the status in place and link the test result or decision in the last column. **Next** means ready for a local experiment. **Later** needs earlier evidence. **Decision** needs an owner choice. Use **In progress**, **Verified** or **Dropped** as work proceeds. Keep model tests separate from applicant observations.

| ID | Status | Applicant outcome | AI role and dependency | Evidence needed to close |
|---|---|---|---|---|
| A01 | Next | **Read the right role.** Select one role from a multi-job post. Separate required, preferred, alternative and unclear conditions. | Compare local rules with bilingual phrases drafted from fictional briefs. Let the applicant mark the relevant passage manually. | A four-role notice keeps roles separate. Swapping “required” and “preferred” in either language changes the result. Conflicts retain both source lines. |
| A02 | Next | **Find evidence across languages.** Click a requirement to see the exact visible line that might support it, even with different wording. | Use A01 and reviewed English–Indonesian phrase pairs. Keep matching on the device. | Pass the [wording and negation cases](AI-RESEARCH.md#what-the-current-comparison-can-see). A target title, a negation or a hidden item cannot establish a skill. Applicants confirm or dismiss each connection. |
| A03 | Next | **Ask one missing question.** When a connection is weak, ask about one real action from study, volunteering, family work or a job. | Use A02 and role-specific questions drafted in advance. Reuse Guide me for the answer. | Skip and Cancel leave work intact. No invented numbers, responsibilities or outcomes. Only approved wording enters the copy. |
| A04 | Next | **Check what the copy lost.** Flag removal of the last supporting line during selection, shortening or page fitting. | Use A02 and A03. Check the printable copy while comparison is open. After closing, ask for the posting again. | Recheck edits and exported PDF text. Undo restores links and formatting. A stale profile cannot overwrite the original. |
| A05 | Later | **Catch submission instructions.** Show the stated file type, sample, naming rule, subject, deadline or limits on AI use next to the source. | Reuse A01. Try local patterns first. Compare with H03 only if they miss important instructions. | Unstated details stay blank. Ambiguities show both passages. Check what the app can verify locally and leave external steps to the applicant. No automatic submission. |
| A06 | Later | **Prepare for a follow-up.** Pick one accepted claim and practice explaining the action and result. | Reuse A03 questions and the approved line on the device. Test after A04. | The question points to the exact claim. No recorded audio, scripted answer, hiring score or live interview assistance. Keep only if users can explain the example more clearly. |
| A07 | Later | **Compare opportunities.** Compare two or three selected postings and find one transferable example worth developing. | Reuse A01–A02 in memory. Count each role once. Each new hosted analysis would consume its own allowance. | Show which postings mention a skill and which call it optional. Closing clears the postings. No claim about the wider job market. |
| A08 | Later | **Build a work sample.** If they lack an example, let them reconcile six fictional orders and write a handover note. | After A03, offer a reviewed [exercise](AI-RESEARCH.md#when-there-is-no-example-yet) drafted by Workers AI. | The applicant can explain their own result. Never add a claim for opening the exercise. Label completed work as a personal project. |

**First experiment** · Compare A01–A04 with today's job comparison using the [fictional trial](AI-RESEARCH.md#how-to-decide). Keep the simpler local version if generated material adds no useful matches. Test A05 next if applicants miss instructions, or A08 if they genuinely lack examples. Wait for recurring demand before expanding into interview preparation or multiple vacancies.

## Optional hosted path

The link workflow is **paste a supported public job URL → check the extracted role → review the evidence → create a separate copy**. It should lead to the same editor as a pasted description. A blocked or expired link must have a plain-text fallback. See [data boundaries and capacity](AI-RESEARCH.md#what-could-run-on-cloudflare).

| ID | Status | Decision or feature | Evidence needed to close |
|---|---|---|---|
| H01 | Decision | Decide whether ResumeSuper may retrieve a public posting and, separately, send selected posting text to Workers AI. | Record both decisions, the permitted data and updated privacy copy before any live work. Decline and offline paths retain the existing local comparison. |
| H02 | Decision | **Job URL import** after H01 retrieval approval. Start with one documented board. Retrieval itself uses no AI. | A public Greenhouse role previews correctly. Unsupported, expired, private and malformed links fall back safely. No candidate data, tracking parameters or uploads. |
| H03 | Decision | **One hosted analysis** after H01 inference approval and H04. Extract role, requirements and submission instructions together. | Beat A01/A05 on the same evaluation in each supported language. Verify quotations, measure actual usage and test failures. Reordering and previewing the same result use zero additional calls. |
| H04 | Decision | **Optional Google sign-in and quota** for hosted analysis only. Start with three analyses per verified account per UTC day within a shared free allowance. | Concurrent tabs, retries and incognito cannot exceed one account’s allowance. Test global exhaustion and reset. No paid fallback. Guests can still finish, save and export. |
| H05 | Later | **Sustainability.** Compare optional hosted capacity with support for self-hosted deployments. | Record observed repeat use, cost per completed application and an explicit owner decision before proposing a paid trial. See [commercial questions](AI-RESEARCH.md#commercial-questions-for-later). |

## Earlier ideas and decisions

Keep this list for triage. An entry here does not imply a new screen or a promise to build it.

| ID | Earlier idea | Disposition and reason to revisit |
|---|---|---|
| D01 | AI Interview Me, Career Translator and writing assistant | **Fold into A02–A03.** Guide me already collects facts. Test a specific follow-up before adding freeform generation. |
| D02 | Recruiter’s view, proof of work and skill gaps | **Fold into A02.** Point to evidence and uncertainties. External work samples need a separate privacy review. Never predict a hiring outcome. |
| D03 | Smart Fit and version comparison | **Fold into A04.** Preserve the existing layout controls. Compare the content that matters for this role. |
| D04 | Generated cover letter or full-resume rewrite | **Park.** Requires sending personal facts to generate bespoke text remotely. Existing letters and editing remain local. |
| D05 | Market intelligence, learning roadmap and career simulator | **Narrow to A07 and A08.** Compare selected roles and suggest one practice project. A few postings cannot establish market demand or a career forecast. |
| D06 | GitHub import | **Park.** A repository alone cannot establish individual contributions. Revisit if applicants struggle to describe projects in A03. |
| D07 | Anonymous feedback copy | **Local candidate.** Test manual redaction and preview if applicants want to share drafts. Removing names alone leaves identifying details. |
| D08 | Portfolio website, community templates and resume CLI | **Separate product decisions.** These need publishing, extension or developer workflows. None requires hosted AI to prove its value. |
| D09 | Application tracker, browser extension and autofill | **Park.** Test repeated use of H02 first. Saved posting history and broad browser permissions would expand the privacy commitment. |
