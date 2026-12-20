# ResumeSuper AI feature tracker

[Guest and signed-in journeys](AI-FLOWS.md) · [Research, costs and test cases](AI-RESEARCH.md) · [Roadmap](../../ROADMAP.md) · [Delivery](DELIVERY.md#guest-flow-audit)

**20 December 2026 · Access decided.** Live AI is for signed-in users only. Guests retain [Guide me, Template studio and My profile](../../README.md#three-ways-to-get-started), writing help, job comparison, all documents, recovery and exports. The [isolated backend](../../backend/README.md) exercises Google token checks, usage limits and coaching with fictional fixtures. Editor integration, live inference and billing remain off. The [local-only brief](../../ULTRA.md#three-flagship-experiences) still applies.

## What to try first

**Help applicants find experience they can explain, then check that it survived the final edit.** Start with a shared follow-up in Guide me and Writing help. Pair it with a safer selection preview in My profile.

**How to read the tracker.** A01–A08 describe local tasks that remain available without signing in. F01–F04 are proposed AI additions in those same flows. H01–H05 cover permissions and infrastructure. Only a deliberate, authenticated action may invoke Workers AI. Static examples, rules and reviewed questions are ordinary local help.

Imagine a first-time applicant tailoring a copy for an order desk.

| What the applicant sees | What ResumeSuper does |
|---|---|
| The posting asks for “order processing.” The profile says “Menerima pesanan melalui WhatsApp.” | Show the two lines side by side as a possible connection. Keep each in its original language. |
| “What did you do after an order arrived?” | Offer a question, with Skip. If the applicant only took messages, keep that distinction. |
| The applicant confirms they recorded orders and checked quantities. | Preview their approved wording on a new copy. Leave the original alone. |
| Removing a line to fit one page would drop their only example. | Show the affected requirement and offer Restore or Keep edit. Let them download either way. |

The useful test is whether a first-time applicant can produce a stronger, truthful second copy unaided. [Ten checks of the current matcher](AI-RESEARCH.md#what-the-current-comparison-can-see) explain the choice.

## Work list

Use the ID in issues and commits. Link results in the last column. **Next** means a local experiment with fictional examples or simulated responses. **Later** needs earlier evidence. **Decision** needs an owner choice. **Decided** records a requirement awaiting implementation. Use **In progress**, **Verified** or **Dropped** as work proceeds.

### Signed-in additions

All four depend on H04 and approval of the inputs in H01. [Access and interruption rules](AI-FLOWS.md#access-and-interruption-rules) apply to every entry.

| ID | Status | Where it helps | Evidence needed to close |
|---|---|---|---|
| F01 | In progress | **Guide me and Writing help** · Ask one targeted question when a contribution is unclear. Reuse A03. | [Local API checks](DELIVERY.md#coaching-backend) cover the choice of topic, setting and language. Compare actual question quality with A03 and verify that canceled sign-in preserves edits before enabling the feature. |
| F02 | Next | **My profile and Review** · Use H03 to separate required and preferred items and suggest related phrases. Reuse A01–A05. | The [order desk example](AI-FLOWS.md#what-happened-in-the-current-app) offers the omitted line for confirmation. No silent selection or removal. One call covers the active comparison. |
| F03 | Later | **Cover letter** · Provide an outline at the blank body, with one example selected locally. | Paired and standalone letters preserve their original text. No remote access to contact details, resume or letter body. |
| F04 | Later | **Template studio** · If aliases fail, offer up to two related profession starts based on chosen task categories. | Beat local search on unfamiliar roles. Use catalog entries only, explain each option and preserve the chosen design and title. Never send the search string. |

### Local tasks for everyone

| ID | Status | Applicant outcome | Local approach and dependency | Evidence needed to close |
|---|---|---|---|---|
| A01 | Next | **Read the right role.** Select one role from a multi-job post. Separate required, preferred, alternative and unclear conditions. | Compare local rules with bilingual phrases drafted from fictional briefs. Let the applicant mark the relevant passage manually. | A four-role notice keeps roles separate. Swapping “required” and “preferred” in either language changes the result. Conflicts retain both source lines. |
| A02 | Next | **Find evidence across languages.** Click a requirement to see the exact visible line that might support it, even with different wording. | Use A01 and reviewed English–Indonesian phrase pairs. Keep matching on the device. | Pass the [wording and negation cases](AI-RESEARCH.md#what-the-current-comparison-can-see). A target title, a negation or a hidden item cannot establish a skill. Applicants confirm or dismiss each connection. |
| A03 | Next | **Ask one missing question.** Ask about one real action from study, volunteering, family work or a job. | Share reviewed topic examples between Guide me and Writing help. Let the writer change topics. Also offer a question when A02 finds weak evidence. | A stall helper can get an order-taking example without a job post. Skip and Cancel leave work intact. Only approved wording enters the copy. |
| A04 | Next | **Check what the copy lost.** Preview exclusions before Keep only matches. Flag removal of the last supporting line during selection, shortening or page fitting. | Show excluded entries even without A02. When available, highlight possible lost evidence while comparison is open. After closing, ask for the posting again. | The writer can retain the WhatsApp line. Recheck edits and exported PDF text. Undo restores links and formatting. A stale profile cannot overwrite the original. |
| A05 | Later | **Catch submission instructions.** Show the stated file type, sample, naming rule, subject, deadline or limits on AI use next to the source. | Reuse A01. Try local patterns first. Compare with H03 only if they miss important instructions. | Unstated details stay blank. Ambiguities show both passages. Check what the app can verify locally and leave external steps to the applicant. No automatic submission. |
| A06 | Later | **Prepare for a follow-up.** Pick one accepted claim and practice explaining the action and result. | Reuse A03 questions and the approved line on the device. Test after A04. | The question points to the exact claim. No recorded audio, scripted answer, hiring score or live interview assistance. Keep only if users can explain the example more clearly. |
| A07 | Later | **Compare opportunities.** Compare two or three selected postings and find one transferable example worth developing. | Reuse A01–A02 in memory. Count each role once. Each new hosted analysis would consume its own allowance. | Show which postings mention a skill and which call it optional. Closing clears the postings. No claim about the wider job market. |
| A08 | Later | **Build a work sample.** If they lack an example, let them reconcile six fictional orders and write a handover note. | After A03, offer a reviewed [exercise](AI-RESEARCH.md#when-there-is-no-example-yet) drafted by Workers AI. | The applicant can explain their own result. Never add a claim for opening the exercise. Label completed work as a personal project. |

**Test order** · Compare A03 with a simulated F01 on the same writing task. Then compare A01–A04 and a simulated F02 with today's job comparison using the [fictional trial](AI-RESEARCH.md#how-to-decide). Keep the simpler local version if generated material adds no useful detail or matches. Test A05 next if applicants miss instructions, or A08 if they genuinely lack examples.

## Hosted services and decisions

The link workflow is **paste a supported public job URL → check the extracted role → review the evidence → create a separate copy**. It should lead to the same editor as a pasted description. A blocked or expired link must have a plain-text fallback. See [data boundaries and capacity](AI-RESEARCH.md#what-could-run-on-cloudflare).

| ID | Status | Decision or feature | Evidence needed to close |
|---|---|---|---|
| H01 | Decision | Decide independently on sending generic catalog choices, fetching public job links and analyzing selected posting text. | Record each permitted input and the privacy wording. A login never grants consent. No uploads of resumes, answers or saved writing. |
| H02 | Decision | **Job URL import** after H01 retrieval approval. Start with one documented board. Retrieval itself uses no AI. | A public Greenhouse role previews correctly. Unsupported, expired, private and malformed links fall back safely. No candidate data, tracking parameters or uploads. |
| H03 | Decision | **One hosted analysis** after H01 inference approval and H04. Extract role, requirements and submission instructions together. | Beat A01/A05 on the same evaluation in each supported language. Verify quotations, measure actual usage and test failures. Reordering and previewing the same result use zero additional calls. |
| H04 | In progress | **Require sign-in for every AI action.** The pilot checks Google ID tokens and reserves up to three attempts per account per UTC day. | [Local API checks](DELIVERY.md#coaching-backend) cover token rejection, concurrent requests, duplicates, exhaustion and UTC boundaries. Verify sign-out, account changes, incognito and actual costs before rollout. |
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
