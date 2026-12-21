# ResumeSuper AI feature tracker

[Guest and signed-in journeys](AI-FLOWS.md) · [Research, costs and test cases](AI-RESEARCH.md) · [Roadmap](../../ROADMAP.md) · [Delivery](DELIVERY.md#first-and-second-applications)

**21 December 2026 · Local pilot.** [Six AI actions](../../README.md#optional-ai-tools) use a local Worker and remote inference on Workers Free. Only generation requires Google sign-in. Guests keep all designs, writing help, job comparison, practice, manual letter planning, backups and exports. No public endpoint or billing was enabled.

## What to try first

Try the [homepage example](http://127.0.0.1:5173/#ai), then open [Tailor for a job](http://127.0.0.1:5173/dashboard/?tailor=1). Check how well someone can connect a requirement to an example, catch a misleading rewrite and export a second application without changing their source.

**How to read the tracker.** F01–F06 are signed-in actions. A01–A09 cover local features and experiments. H01–H06 cover accounts, permissions and infrastructure. **Pilot** means the code is available locally. Most applicant outcomes remain untested. See [measurements and limitations](DELIVERY.md#contextual-ai-tailor-mvp).

The evaluation target is a first-time applicant tailoring a copy for an order desk. The writer chooses which examples Smart Fit should watch.

| What the applicant sees | What ResumeSuper does |
|---|---|
| The posting asks for “order processing.” The profile says “Menerima pesanan melalui WhatsApp.” | Show the two lines side by side as a possible connection. Keep each in its original language. |
| “What did you do after an order arrived?” | Offer a question, with Skip. If the applicant only took messages, keep that distinction. |
| The applicant confirms they recorded orders and checked quantities. | Preview their approved wording on a new copy. Leave the original alone. |
| Removing a line to fit one page would drop their only example. | Show the affected requirement and offer Restore or Keep edit. Let them download either way. |

The useful test is whether a first-time applicant can produce a stronger, truthful second copy unaided. [Ten checks of the earlier matcher](AI-RESEARCH.md#earlier-word-comparison) explain the choice.

## Work list

Use the ID in issues and commits. Link results in the last column. **Next** means a local experiment with fictional examples or simulated responses. **Later** needs earlier evidence. **Decision** needs an owner choice. **Decided** records a requirement awaiting implementation. Use **In progress**, **Verified** or **Dropped** as work proceeds.

### Signed-in additions

One verified account has three credits per UTC day shared across all six actions. A validated result uses one credit even if the writer discards it. Rejected generations are free to the writer. The [shared budget](../../backend/README.md#free-tier-controls) targets 9,000 Neurons each UTC day. All model calls including retries count toward that budget and the ten-call account limit. [Access and interruption rules](AI-FLOWS.md#access-and-interruption-rules) apply to every entry.

| ID | Status | Where it helps | Evidence needed to close |
|---|---|---|---|
| F01 | Pilot | **Guide me and Writing help** · Ask two follow-up questions from a single set of task choices. | [Browser tests](../../tests/ai-coach.spec.ts) cover the local alternative, switching questions, pending phone edits, links and undo. Compare outcomes with A03. |
| F02 | Pilot | **Tailor for a job, My profile and Review** · Analyze a reviewed excerpt for requirements, related phrases and submission directions. Find possible evidence on the device. | [Comparison tests](../../tests/ai-tailor.spec.ts) cover scoped roles, bilingual matches, exclusions and undo. [Guided flow tests](../../tests/ai-tailor-copy.spec.ts) cover reusing the result after Back. The [recorded trials](AI-RESEARCH.md#bilingual-matching-trials) use real model responses to fictional excerpts. [The 90% target remains open](AI-RESEARCH.md#new-comparison-on-unseen-jobs). Keep this experimental and check whole postings with applicants before launch. |
| F03 | Pilot | **Cover letter** · Plan an opening, a real example and a close. A matching resume can provide a private reminder. | [Letter tests](../../tests/ai-letter.spec.ts) cover the two document types, preserving local notes, append, undo, exhaustion and errors. |
| F04 | Pilot | **Template studio** · After local aliases fail, ask for one or two related section arrangements. | [Studio tests](../../tests/ai-studio.spec.ts) cover both languages, title and design preservation, Back and stale results. Test whether these outperform search alone. |
| F05 | Pilot | **Rewrite one bullet** · Review and redact one line and an optional requirement, consent to one request with up to one automatic retry, then compare, edit and accept or discard. | [Editor tests](../../tests/ai-rewrite.spec.ts) cover consent, linked text, phone edits and undo. [Paired controls](../../backend/tests/quality.test.mjs) exercise factual checks. [Real samples](AI-RESEARCH.md#bilingual-rewrite-checks) show that useful edits may be rejected. |
| F06 | Pilot | **Match with AI** · Check and redact up to five requirements and twelve visible examples. Get a possible example or a gap for each requirement. Confirm before editing. | [Browser coverage](../../tests/ai-context.spec.ts) includes permission, cancellation, incorrect references and sign-out. [Independent fictional cases](AI-RESEARCH.md#contextual-matching-on-unseen-jobs) scored 46/48 decisions per language. Test full postings and applicant outcomes separately. |

### Local tasks for everyone

| ID | Status | Applicant outcome | Local approach and dependency | Evidence needed to close |
|---|---|---|---|---|
| A01 | Pilot | **Read the right role.** Select a labeled role or highlight one passage. | Bilingual rules group explicit conditions. | Test additional job boards, unlabeled roles and conflicting wording. |
| A02 | Pilot | **Find evidence across languages.** Confirm or dismiss a possible supporting line. | Compare actions, objects, methods and named tools on the device. Ask the writer to check who did the work and resolve close calls. | [Test fresh examples](AI-RESEARCH.md#new-comparison-on-unseen-jobs) where the right answer is to skip, including duties performed by someone else. |
| A03 | Pilot | **Ask one missing question.** Use Pick a question in either writing surface. | Eight reviewed task prompts work without an account. | Compare the questions with F01 in applicant sessions. |
| A04 | Pilot | **Check what the copy lost.** Review exclusions in My profile. In the editor, watch selected examples with Smart Fit. | Warn on the last changed or hidden exact example for a requirement. Restore as a separate bullet or keep editing. | [Tests](../../tests/ai-fit.spec.ts) cover two examples, formatting, undo, private storage, print and reload. Check how writers interpret a wording change that preserves the meaning. |
| A05 | Pilot | **Catch submission instructions.** Show a quoted application instruction beside other requirements. | Local patterns and optional analysis recognize common deadlines, file types and submission directions. | Check more ambiguous examples and omissions. No automatic submission. |
| A06 | Pilot | **Interview practice.** Pick a visible claim and rehearse what happened. | Local prompts and temporary notes per example. No audio or rating. | [Tests](../../tests/ai-practice.spec.ts) cover private notes, hidden content and closing. Observe whether applicants can explain the example more clearly. |
| A07 | Pilot | **Compare job postings.** Find common requirements in two or three listings and a possible example. | Group exact wording and reviewed bilingual topic matches in memory. Count each posting once. | [Tests](../../tests/ai-opportunities.spec.ts) cover quotations, optional and conflicting requirements and duplicates. Check more roles for false matches. |
| A08 | Pilot | **Build a work sample.** Reconcile six fictional orders and write a handover note. | One hand-written exercise in Interview practice with local checks. Label any completed work as a personal project. | [Tests](../../tests/ai-practice.spec.ts) cover corrections and clearing. Check that applicants can explain their results. Never add a claim automatically. |
| A09 | Pilot | **Tailor for a job.** Import or create a resume without losing the job. Practice locally with fictional data for zero credits. Compare, edit, review and export a copy. | Rank visible bullets on the device. Let writers read them in full, search longer lists and choose a different example. Ask for confirmation when the match is uncertain. Offer F02, F06 and F05 separately. Keep edits in memory until a revision-checked copy is created. | [Tests](../../tests/ai-tailor-copy.spec.ts) cover the guest path, all three boards, consent, sign-out, stale originals, new bullets and both PDF choices. Observe whether applicants can identify which document changed. |

**Next evaluation** · Compare A03 and F01, then run the [fictional trial](AI-RESEARCH.md#how-to-decide) against the local and signed-in comparison tools. Keep the simpler option when generation adds no useful detail.

## Hosted services and decisions

The link workflow is **paste a supported job link → load and review the posting → check the evidence → review changes → create a copy and download the PDF**. Pasted descriptions follow the same steps after import. A blocked or expired link leaves the paste option available. See [data boundaries and capacity](AI-RESEARCH.md#what-could-run-on-cloudflare).

| ID | Status | Decision or feature | Evidence needed to close |
|---|---|---|---|
| H01 | Pilot | The writer can confirm category choices, look up a public Greenhouse, Lever or SmartRecruiters job, analyze a job excerpt, compare selected examples to job requirements or share one bullet and optional requirement. | Each action needs separate confirmation. F05 and F06 each require a fresh consent checkbox. No inference on login. Other fields, private notes and attachments stay local. |
| H02 | Pilot | **Job URL import** · Read a public Greenhouse, Lever or SmartRecruiters listing by company and job ID. | [Import checks](../../tests/ai-import.spec.ts) cover the fixed API hosts, dropped tracking data, inert preview and explicit replacement. Unsupported links fall back to paste. |
| H03 | Pilot | **One hosted analysis** · Label up to six passages in a selected job excerpt. | The Worker resolves quotes from source IDs. A correct quote can still have the wrong label. [Further evaluation](AI-RESEARCH.md#how-to-decide) remains open. |
| H04 | Pilot | **Require sign-in for every AI action.** Verify the Google token and hold a credit before inference and release it on failure. | [Checks](DELIVERY.md#ai-editor-integration) cover a real login and local quota, mocked cross-tab reset, request failures and rejected credentials. Verify incognito, switching accounts and public traffic before rollout. |
| H05 | Later | **Sustainability.** Compare optional hosted capacity with support for self-hosted deployments. | Record observed repeat use, cost per completed application and an explicit owner decision before proposing a paid trial. See [commercial questions](AI-RESEARCH.md#commercial-questions-for-later). |
| H06 | Pilot | **Direct sign-in.** Account controls in My documents and the editor show remaining credits, reset time and sign-out. The homepage links to the account dialog. | [Account tests](../../tests/ai-account.spec.ts) cover explicit login, blocked providers, expiry, remaining uses and guest access. Check whether people can find the control and understand where drafts live. |

## Earlier ideas and decisions

Keep this list for triage. An entry here does not imply a new screen or a promise to build it.

| ID | Earlier idea | Disposition and reason to revisit |
|---|---|---|
| D01 | AI Interview Me, Career Translator and writing assistant | **Fold into A02–A03.** Guide me already collects facts. Test a specific follow-up before adding freeform generation. |
| D02 | Recruiter’s view, proof of work and skill gaps | **Fold into A02.** Point to evidence and uncertainties. External work samples need a separate privacy review. Never predict a hiring outcome. |
| D03 | Smart Fit and version comparison | **Fold into A04.** Preserve the existing layout controls. Compare the content that matters for this role. |
| D04 | Generated cover letter or full-resume rewrite | **Park.** F05 permits only a single reviewed bullet. F06 may suggest evidence from a reviewed selection. Full-document submission and automated edits stay out of scope. |
| D05 | Market intelligence, learning roadmap and career simulator | **Narrow to A07 and A08.** Compare selected roles and suggest one practice project. A few postings cannot establish market demand or a career forecast. |
| D06 | GitHub import | **Park.** A repository alone cannot establish individual contributions. Revisit if applicants struggle to describe projects in A03. |
| D07 | Anonymous feedback copy | **Local candidate.** Test manual redaction and preview if applicants want to share drafts. Removing names alone leaves identifying details. |
| D08 | Portfolio website, community templates and resume CLI | **Separate product decisions.** These need publishing, extension or developer workflows. None requires hosted AI to prove its value. |
| D09 | Application tracker, browser extension and autofill | **Park.** Test repeated use of H02 first. Saved posting history and broad browser permissions would expand the privacy commitment. |
