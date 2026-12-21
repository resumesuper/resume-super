# AI Tailor research and evaluation

[Feature tracker](AI.md) · [Guest and signed-in journeys](AI-FLOWS.md) · [Current development brief](../../ULTRA.md#three-flagship-experiences) · [Applicant tasks](VALIDATION.md#three-flagship-experiences)

**Updated 21 December 2026.** The [delivery record](DELIVERY.md#contextual-ai-tailor-mvp) separates local automated tests from provider checks using fictional text. Applicant sessions, paid services and commercial tests remain open.

## Contextual matching on unseen jobs

**What the writer gets.** In Tailor for a job, **Match my resume with AI** compares selected tasks with examples the writer has reviewed. This gives the model the context to tell who did the work and which action they performed. Job analysis alone (F02) only sees an excerpt of the posting. Private comparison remains available without sending any lines.

**Method.** The [Worker](../../backend/src/tailor.ts) asks Gemma SEA-LION to find the nearest example and then decide if the example actually supports the requirement. A related topic alone earns a gap. The first [development run](../../tests/fixtures/job-context-development.json) recorded 76 correct decisions in 96 and suggested evidence for 20 of 24 gaps. We revised the instructions and output format using seven development cases. A separate agent wrote the [new fictional cases](../../tests/fixtures/job-context.json) without seeing the matching code or the development cases. We used the revised model instructions without further changes. Only the checked text and task and example numbers entered the prompt. The Worker validated all 24 replies.

Each language has 12 postings with four selected tasks and six possible examples each. Eight use examples in the same language and four use the other language. Each task has one expected line or no evidence. The answer positions are balanced. No credit for a related line, a missing answer or an invalid response. The comparison below gives both paths the same reviewed tasks.

| Posting language | Private comparison | AI comparison | Correct supporting line | Correct gap | All four decisions correct |
|---|---:|---:|---:|---:|---:|
| English | 27/48 (56.3%) | **46/48 (95.8%)** | 35/36 | 11/12 | 10/12 |
| Indonesian | 23/48 (47.9%) | **46/48 (95.8%)** | 34/36 | 12/12 | 10/12 |

**Errors.** The model accepted repairing a backdrop as evidence of repairing costumes. It missed evidence for scouting portrait locations, adjusting oven temperatures and separating defective garments for repair. With examples in the other language, it got 15/16 English and 16/16 Indonesian decisions right. A separate browser check also missed a broad customer service requirement when the applicant had helped customers find products. Keep manual selection, confirmation and Skip available.

**Interpretation.** The 90% target was met for individual evidence choices on this sample. Twenty of the 24 scenarios had all four choices correct. These short tasks came from fictional authors, with no independent human adjudication. The test excludes extracting tasks and assigning priority in messy postings, user corrections, rewrite quality and real application outcomes. Use a new set after any further tuning.

**Cost and replay.** The 24 held-out requests used 437.50 Neurons, averaging 18.23 per comparison on the dedicated ResumeSuper Free account. The app shares its 9,000-Neuron daily limit across all actions. Other activity, input length and in-flight reservations affect capacity. Replay the validated numeric responses and local decisions offline with `node scripts/measure-context.mjs`. Add `--development` for the original trial. Each cost is recorded in millionths of a Neuron. No provider credentials are needed.

### Same 210 short postings as the earlier comparison

To check whether the gain also holds under the [earlier scoring rule](#how-to-read-the-results), we kept all 210 short postings, three examples per posting, expected answers and labels unchanged. This is a regression test because the earlier results were already known. The contextual path extracted candidates locally, took the default eligible lines and submitted them with the three fictional examples. The model never received the target quote as a label or the expected answer. The first two columns reuse the [previous measurements](#new-comparison-on-unseen-jobs).

| Posting language | Private | Job analysis with private ranking | Contextual matching | Incorrect suggestions with context | Missed examples with context | Unavailable |
|---|---:|---:|---:|---:|---:|---:|
| English | 49/105 | 48/105 (45.7%) | **92/105 (87.6%)** | 4 | 4 | 1 |
| Indonesian | 56/105 | 51/105 (48.6%) | **86/105 (81.9%)** | 3 | 13 | 0 |

A point requires the exact quote, correct priority and correct first example or gap. We counted an unusable English reply as a failure. Four English submission instructions were misclassified. Three Indonesian priorities were wrong. The model often missed evidence satisfying one of several accepted alternatives. For instance, an applicant who made a customer satisfaction questionnaire was overlooked for a job accepting either survey design or competitor mapping. A short job title can also appear as a potential task in the review list. Remove irrelevant lines before comparing.

**The 90% goal for this stricter measure remains open in both languages.** Check alternatives, instructions and paraphrases on new independently labeled postings before changing the matching rules. With the same inputs, replay `node scripts/measure-matches.mjs --blind` and `node scripts/measure-context-postings.mjs`. The [recorded responses](../../tests/fixtures/job-blind-context.json) include an input checksum so changes to the default selection cannot silently reuse the wrong answers. Recording them used about 2,584.74 Neurons, including the rejected answer. Replaying them is offline.

## Bilingual rewrite checks

The [twelve fictional cases](../../backend/tests/quality-fixtures.mjs) cover retail, student projects, administration, software work, volunteering and junior roles in English and Indonesian. Each has a [faithful edit and a misleading alternative](../../backend/tests/quality.test.mjs). The validator accepted all twelve faithful controls and rejected all twelve misleading controls. These examples were used during development.

**Original Granite baseline.** Three runs of the same twelve prompts used the dedicated Workers Free account and the Worker’s request builder and validator. Early results sometimes changed accepting orders to checking them or omitted a volunteer or intern role. The revised prompt keeps the job requirement out of the model input, supplying at most six shared words alongside the reviewed bullet. The validator checks for role, quantity, negation and tool changes, among other signals.

| Original sample | Shown for review | Withheld |
|---|---:|---:|
| English | 4 of 6 | 2 |
| Indonesian | 2 of 6 | 4 |

The six suggestions shown appeared consistent with the fictional inputs on review. Withheld answers included changed tasks, lost qualifications and one reasonable paraphrase of a negation. The last twelve calls averaged 1.37 seconds and used about 6.67 neurons in total. These figures describe a small development sample. They cannot predict quality, latency or capacity under public load.

**Revised pilot.** Rewrites use [Gemma SEA-LION v4 27B](https://developers.cloudflare.com/workers-ai/models/gemma-sea-lion-v4-27b-it/) for the first pass. A failed check can trigger one approved Llama 3.1 8B retry on the same text. A transport error ends the request. The other four actions still use Granite. Keep the optional job requirement out of both prompts and avoid adding anything from a rejected suggestion.

**What the score means.** Each input gets one outcome. Count missing results as failures. Count an edit only if it improves clarity, brevity or emphasis in natural résumé language, keeps the facts and preserves who did the work. A natural removal of first person can qualify. A punctuation change alone cannot. Report automated acceptance separately from a second AI review of the before and after text. Both are provisional until bilingual writers and applicants review the results.

**Development history.** The original twelve and the [first forty](../../backend/tests/rewrite-evaluation.mjs) guided early prompt choices. On [another forty](../../backend/tests/rewrite-validation.mjs), 18/20 in each language passed automated checks. Only 12 English and 14 Indonesian suggestions passed the wording review. One lost calendar management and another invented an assistant role. On the first [audit](../../backend/tests/rewrite-audit.mjs), reviewers rated 11/20 English and 15/20 Indonesian edits useful. Edits sometimes dropped frequency or left the opening phrase without a clear subject. A development replay after corrections scored 19/20 English and 18/20 Indonesian. Those cases were then used in development, including checks for an isolated verb at the end of a sentence and a suffix-only edit. They no longer measure unseen performance.

**Longer examples.** A [separate set of sixty](../../backend/tests/rewrite-blind.mjs) was written without access to the prompts, results or earlier fixtures. On its first run the model passed automated checks on 26/30 English and 24/30 Indonesian inputs. A separate AI reviewer judged only 19/30 English and 14/30 Indonesian edits useful. Dropped subjects and altered duties in supporting sentences were recurring problems. The Worker now selects one action sentence when possible. All 22 multi-sentence examples retained the other sentence verbatim. The first replay scored 26/30 in each language. Further grammar checks and prompt revisions brought both to 27/30. The first-run scores are the independent evidence. The final figures below are development results.

### Final development replay

| Fictional inputs | English shown | English useful | Indonesian shown | Indonesian useful |
|---|---:|---:|---:|---:|
| Original twelve | 6/6 | 6/6 | 6/6 | 6/6 |
| First forty | 19/20 | 17/20 | 20/20 | 19/20 |
| Second forty | 19/20 | 19/20 | 20/20 | 20/20 |
| Audit forty | 20/20 | 20/20 | 18/20 | 18/20 |
| Longer set of sixty | 30/30 | 27/30 | 29/30 | 27/30 |
| **Combined** | **94/96** | **89/96 (92.7%)** | **93/96** | **90/96 (93.8%)** |

The runs used real Workers AI on the dedicated Free account with the [request builder and output checks](../../backend/src/rewrite.ts). Each row includes every input once. The Worker could seek one replacement after a rejection. A final replay of the checks caught a change from sending certificates to issuing them. The extra live retry also failed, so that case counts as withheld. In total 198 model calls including six retries used about 1,367 Neurons. The average provider time including retries was 0.66 seconds per input. These figures exclude earlier development calls, browser tests, sign-in and public load.

Five inputs produced no suggestion. Eight suggestions passed automatic checks but failed review, including awkward word order, ambiguous references and needless substitutions. A second live call can differ even on identical input. Recheck each proposed edit before using it. The 90% target was reached on the replay. Before claiming that level for new applicants, run another preregistered unseen set with bilingual human reviewers and compare against private editing.

## Why these features

Prioritize tasks that can change what an applicant actually submits, have an outcome we can check and still work when the shared AI allowance runs out. Prefer reusing the same analysis over making a new request for each click.

| Evidence | Product decision |
|---|---|
| [Teal](https://www.tealhq.com/tool/resume-job-description-match) finds keywords in unused master bullets. [Huntr](https://help.huntr.co/en/articles/11031087-responsibility-qualifications-matching) maps requirements to achievements. [Jobscan](https://www.jobscan.co/ai-optimize) lets writers review individual edits. | Matching and edit approval are familiar. Test whether A02–A04 help someone discover an overlooked example and keep it in the submitted file. These product pages describe features. They do not establish better hiring outcomes. |
| A [Tanah Laut labor office notice](https://disnakerind.tanahlautkab.go.id/lowongan-kerja-pt-gawi-makmur-kalimantan-gawi-plantation-2026-posisi-civil-traksi-it-elektrik/) lists four roles. One asks for a year of experience while welcoming new graduates. A different role distinguishes extra skills. Applications by email have a prescribed subject. | A01 must keep roles and alternatives separate, preserve uncertainty and show the original wording. A05 can catch submission details in the same pass. Never conclude someone is ineligible. |
| The [University of Portsmouth careers service](https://myport.port.ac.uk/my-course/careers-support/cvs-applications-and-interviews/applications) recommends mapping criteria to examples from work, study and other activities. The [UK Civil Service](https://www.civil-service-careers.gov.uk/artificial-intelligence-and-recruitment/) distinguishes preparation from using AI in live assessments. | Ask about one specific action in A03. Keep A06 for private practice. If a posting limits AI use, surface that instruction and offer the manual path. |
| [West Nusa Tenggara’s labor office](https://disnakertrans.ntbprov.go.id/bagaimana-etika-mengirim-email-lamaran-kerja/) discusses subject lines, filenames and avoiding unnecessary personal attachments. | A05 checks the employer’s instructions. Do not present general advice as an employer rule or request ID documents. |

The first target is the gap between finding familiar words and deciding what a person can truthfully claim. Multiple-job comparisons and interview practice have a weaker immediate connection to finishing a second application. Keep them behind that test.

## Earlier word comparison

We tested the [job matcher](../../src/job-match.ts) directly at `9bca94a` and repeated the ten fictional cases at `6242ae4` with the same results. Each case used a blank title, one project line and no other content. “Found” means the matcher identified a source for the term, which is the purpose of the existing word comparison.

| Posting | Project line | Observed | Desired behavior in Tailor |
|---|---|---|---|
| SQL required. Excel preferred. | Used SQL. | SQL found, Excel absent | SQL required |
| SQL preferred. Excel required. | Used SQL. | SQL found, Excel absent | Excel required |
| SQL wajib. Excel diutamakan. | Menggunakan SQL. | SQL found, Excel absent | SQL required |
| SQL diutamakan. Excel wajib. | Menggunakan SQL. | SQL found, Excel absent | Excel required |
| Order processing | Took orders via WhatsApp. | Absent | Ask which steps they handled |
| Order processing | Menerima pesanan melalui WhatsApp. | Absent | Ask the same question in the preferred language |
| SQL | I have never used SQL. | SQL found | Do not treat this as experience |
| SQL | Belum pernah menggunakan SQL. | SQL found | Do not treat this as experience |
| SQL | Used SQL. (entry hidden) | Absent | Keep hidden |
| Order processing | Order processing | Found | Let the applicant inspect the line |

These examples were selected to expose limits. They cannot estimate an accuracy rate. Reuse them as regression cases and reserve unseen examples for model selection.

## Bilingual matching trials

The [local comparison](../../src/job-requirements.ts) reads the selected role, keeps headings with their lines and reserves room for application instructions. The [ranker](../../src/job-ranking.ts) uses [workplace tasks](../../src/job-tasks.ts), [Indonesian word forms](../../src/job-action-forms.ts), [related wording](../../src/job-wording.ts), named tools and exclusions. An action and its object must occur in the same sentence for an indexed task. Related activities may still be mistaken for each other. The writer should check what they actually did.

For signed-in analysis, [Granite](../../backend/src/analyze.ts) sees the approved job excerpt. It returns source IDs, priority suggestions and short English and Indonesian descriptions in one call. The Worker maps IDs to original quotes. The browser gives the excerpt and its headings priority, identifies locally recovered lines, then compares visible bullets on the device. It checks for overlap with the quote before using suggested wording. A match that depends on a paraphrase, weak evidence or a near tie needs the writer’s confirmation. The checkbox never creates a job qualification or edits the document.

### How to read the results

A case earns one point only for the exact target quote, the right priority and the right first bullet or a correct decision to suggest none. A missing model response earns zero in the assisted trial even if a separate offline comparison would work. Precision counts correct first suggestions divided by all first suggestions. Recall counts correct first suggestions divided by all cases with a supporting bullet. A suggestion that requires confirmation still counts. Application instructions and unsupported tasks test whether the assistant can leave the selection empty.

Each new case contains a short job excerpt and three fictional bullets. Separate AI authors wrote the two languages without seeing the implementation. Each language in rounds two through four has 75 supported tasks, including 25 where all the bullets are in the other language, 20 unsupported ones and ten application instructions. The real model saw the job text alone. We recorded its validated replies and ran the browser’s comparison functions against those replies offline. The assisted figures include lines recovered locally from the approved excerpt. They measure the combined flow, not the model in isolation.

### New comparison on unseen jobs

**The earlier job-only path fell short of 90%.** We kept [105 English cases](../../tests/fixtures/job-blind-en.json) and [105 Indonesian cases](../../tests/fixtures/job-blind-id.json) separate during development. Both versions saw the same excerpts and [recorded responses](../../tests/fixtures/job-blind-ai.json). We froze the matching rules before scoring this fourth round. Later, an existing end-to-end test caught a missed PDF submission instruction with an email subject. Correcting that regression left all four sets of scores in this round unchanged. We also updated the interface to make it easier to choose a different example.

| Posting language and method | Correct priority | Exact | Correct first suggestion | Wrong suggestion | Supported but no suggestion | Precision | Recall |
|---|---:|---:|---:|---:|---:|---:|---:|
| English, previous local (`d8bd866`) | 102 | 48 | 35 | 38 | 18 | 47.9% | 46.7% |
| English, local | 101 | 49 | 37 | 36 | 19 | 50.7% | 49.3% |
| English, previous assisted (`d8bd866`) | 102 | 48 | 36 | 43 | 14 | 45.6% | 48.0% |
| English, assisted | 101 | **48/105 (45.7%)** | 37 | 39 | 17 | 48.7% | 49.3% |
| Indonesian, previous local (`d8bd866`) | 98 | 47 | 37 | 42 | 13 | 46.8% | 49.3% |
| Indonesian, local | 102 | 56 | 43 | 35 | 13 | 55.1% | 57.3% |
| Indonesian, previous assisted (`d8bd866`) | 95 | 45 | 38 | 44 | 11 | 46.3% | 50.7% |
| Indonesian, assisted | 98 | **51/105 (48.6%)** | 42 | 38 | 12 | 52.5% | 56.0% |

**Where a writer still needs to intervene.** Of 20 tasks per language with no support, the assisted path proposed an example for 15 English and 16 Indonesian tasks. It also proposed examples for three English and one Indonesian application instructions. All 35 of these suggestions needed confirmation. On the 25 supported tasks in each language with the bullets in the other language, the right line came first 14 times in each. We also missed examples in the same language. In `blind-en-005`, the matcher picked a contact list used to distribute press releases and overlooked the line about drafting news releases. In `blind-id-009`, it selected a line about weighing coffee beans for sale and missed brewing with a V60.

**Review load.** The assisted path requested confirmation for 60 of 76 English and 66 of 80 Indonesian first suggestions. These checks included 35 of 39 wrong English and 35 of 38 wrong Indonesian suggestions, up from 34 of 43 and 38 of 44. Seven wrong suggestions still lacked the extra check. Selection alone never changes a document. The full-example picker includes unranked visible bullets and lets writers skip a requirement. We have no applicant observations showing how often they correct a bad suggestion.

**Use of AI.** The model returned usable results on all 105 English calls and 101 of 105 Indonesian calls. The browser recovered some lines locally. We counted the four unavailable responses as failures. Running the same cases entirely on the device gave one more exact result in English and five more in Indonesian. Treat the model's wording as optional help. There is no evidence in this trial that spending extra credits would improve the first choice.

**Reproduce.** Run [`node scripts/measure-matches.mjs --blind`](../../scripts/measure-matches.mjs) from the project root. To reproduce the previous baseline, run the same script and inputs with the `src/job-*.ts` files from `d8bd866`. The 210 calls used fictional job excerpts only and recorded 162.189574 Neurons including conservative reservations for failures. Offline replays make no requests.

**Development replay.** With the new rules, the third round below now scores 102/105 English and 99/105 Indonesian locally and **97/105 (92.4%)** and **98/105 (93.3%)** with assistance. Run `node scripts/measure-matches.mjs --field` to reproduce this replay. Those cases informed the changes to [actions](../../src/job-actions.ts), [methods and responsibility](../../src/job-conditions.ts), [work objects](../../src/job-skill-terms.ts) and priority detection. Their scores overstate performance on unfamiliar work. Keep the next evaluation independent and include real applicants checking cases where no example fits.

### Earlier comparison on unseen jobs

At `d8bd866`, the third round fell short of 95 exact results per 105 in **each** language. The matcher and the prompt were fixed before scoring this third set. The much stronger replays below include cases used to improve the task vocabulary.

| Posting language and method | Correct priority | Exact | Correct first suggestion | Wrong suggestion | Supported but no suggestion | Precision | Recall |
|---|---:|---:|---:|---:|---:|---:|---:|
| English, previous local (`c93a2a2`) | 87/105 | 27/105 | 13 | 15 | 55 | 46.4% | 17.3% |
| English, local | 101/105 | 63/105 | 48 | 23 | 18 | 67.6% | 64.0% |
| English, AI assisted | 97/105 | **65/105 (61.9%)** | 50 | 20 | 19 | 71.4% | 66.7% |
| Indonesian, previous local (`c93a2a2`) | 90/105 | 27/105 | 16 | 30 | 41 | 34.8% | 21.3% |
| Indonesian, local | 99/105 | 49/105 | 38 | 34 | 19 | 52.8% | 50.7% |
| Indonesian, AI assisted | 95/105 | **52/105 (49.5%)** | 42 | 35 | 13 | 54.5% | 56.0% |

**Where errors came from.** Unfamiliar occupations and competing examples that mention the same object were difficult. Logging sales is different from forecasting them. Installing software on a laptop can mean something other than installing a printer driver. A PDF can be part of a regular duty or an application instruction. Some direction and scope details also matter, including who did the work and which language was the translation target.

**What the AI added.** Four replies per language were unavailable or failed validation. Against the local path, assistance corrected five English cases and six Indonesian cases and lost three in each language. The extra confirmation appeared on 32 of 70 English and 43 of 77 Indonesian first suggestions. It appeared for 11 of the 20 wrong English suggestions and 24 of the 35 wrong Indonesian suggestions. Even a suggestion without the extra check needs human review. No match changes a resume automatically.

**Reproduce.** For these historical results at `d8bd866`, run [`node scripts/measure-matches.mjs --field`](../../scripts/measure-matches.mjs) with the [English cases](../../tests/fixtures/job-field-en.json), [Indonesian cases](../../tests/fixtures/job-field-id.json) and [recorded replies](../../tests/fixtures/job-field-ai.json). The baseline uses the earlier matching functions on the same cases. These synthetic tests cover short excerpts and the first suggested bullet. They do not establish quality on full postings or real applications. Keep the matching pilot experimental. Future trials should include more adjacent duties, required methods and conflicting evidence. Reserve new examples before changing the matcher.

### Development sets

- **Round one** used 110 cases per language. The previous local matcher at `c93a2a2` scored 42 in English and 44 in Indonesian. The first prototype scored 52 and 58 locally and 54 and 59 with assistance. Those replies predate the change to skip likely title lines. After tuning, the local replay scores 110 and 108, and the assisted replay scores 110 and 102. We retained two disputed priority labels and six unavailable Indonesian responses.
- **Round two** used 105 new cases per language. The earlier matcher scored 52 in English and 51 in Indonesian. On first exposure the new local comparison scored 84 and 73, and assisted comparison scored 86 and 73. It proposed one wrong bullet in each language. We subsequently used these cases to refine Indonesian action forms, distinguish different kinds of work and improve submission instructions. Local replay now scores 105 and 105, and assisted replay scores 105 and 100. Five Indonesian calls had no usable response. Both rounds are development data.

Run `node scripts/measure-matches.mjs` and `node scripts/measure-matches.mjs --audit` to reproduce the two development replays. These commands use saved replies and require no account.

### Earlier regression sets

**Development replay.** Each fictional case specifies a target quote, priority and two or three candidate bullets. A point requires the exact quote in the selected role, its correct priority and the expected first suggestion or no suggestion. Instructions should never suggest a bullet. The tests count cases by posting language, including some in which the best bullet uses the other language. Earlier code was replayed from `07225bc` with its original scoring rules.

| [Test cases](../../tests/job-requirements.spec.ts) | Earlier English | Updated English | Earlier Indonesian | Updated Indonesian |
|---|---:|---:|---:|---:|
| [Initial set](../../tests/fixtures/job-tailoring-evaluation.json) | 6/12 | 12/12 | 3/12 | 12/12 |
| [Activities](../../tests/fixtures/job-tailoring-activities.json) | 4/12 | 12/12 | 9/12 | 12/12 |
| [Applications](../../tests/fixtures/job-tailoring-applications.json) | 8/12 | 12/12 | 7/12 | 12/12 |
| [Similar tasks and distractors](../../tests/fixtures/job-tailoring-challenge.json) | 6/20 | 20/20 | 6/20 | 20/20 |
| **Total** | **24/56** | **56/56** | **25/56** | **56/56** |

Separate AI reviewers created these cases without reading the matcher. Another reviewer independently agreed with the initial 24 labels. We used failures to tune the rules, including the last 40 cases where the in-progress version scored only 13/40 on first exposure. The table records regression coverage. It cannot predict results on unfamiliar work or measure live AI extraction quality.

**Previously unseen comparison.** At `c93a2a2`, a separate AI reviewer created [40 more fictional cases](../../tests/fixtures/job-tailoring-holdout.json) without seeing the implementation. Each language contains 14 supported tasks, four unsupported ones and two submission instructions. Five of the 14 supported tasks have their best example in the other language. This table preserves the results at that time.

| Posting language | Version | Correct label | Exact result | Correct bullet suggested | Wrong bullet suggested |
|---|---|---:|---:|---:|---:|
| English | Earlier | 15/20 | 5/20 | 4 | 8 |
| English | Updated | 18/20 | 9/20 | 3 | 0 |
| Indonesian | Earlier | 18/20 | 8/20 | 8 | 7 |
| Indonesian | Updated | 20/20 | 10/20 | 7 | 3 |

That version proposed fewer wrong examples, but it also found two fewer correct ones. It left 18 of 28 supported tasks unselected. A bullet about recording decisions at a meeting, for example, went unrecognized as taking minutes. A reference to a REST API could still suggest the wrong kind of work.

The [regression suite](../../tests/job-requirements.spec.ts) now checks all 152 earlier examples, including that set of 40. Manual selection is still available. Use fresh cases for any future first-exposure estimate.

## When there is no example yet

[Grinnell College’s career center](https://career.grinnell.edu/resources/independent-project-planning-resources/) recommends showing the results of independent projects in application materials. A08 tests whether a short exercise helps a first-time applicant who chooses “I haven’t done this yet.” Start with one role before creating a library.

**Example for an order desk.** Ask Workers AI to draft a fictional sheet with six orders, one duplicate and one quantity discrepancy. Have a reviewer check the data and answer key. Give the applicant the sheet and ask them to reconcile it, mark uncertainties and write a handover note. Show the checks after they try. Offer an empty Projects entry only if they choose to describe their work. Never supply a finished answer for an employer’s assessment.

## What could run on Cloudflare

**Access decision.** H04 requires a verified session for every live AI action in the app. H01 separately controls what may leave the device. Signing in never authorizes a transfer. Test the [interruption rules](AI-FLOWS.md#access-and-interruption-rules) with simulated responses before connecting a service.

**Within the current privacy commitment.** A maintainer could run Workers AI on original fictional role scenarios during development to propose short English and Indonesian phrase pairs, counterexamples and follow-up questions. For instance, ask the model to distinguish *receiving an order* from *processing a refund*. Have bilingual reviewers reject false equivalences and leading prompts. Compare each set with a small hand-written set before adoption. Serve only the reviewed text for the selected profession on demand. Keep a normal build possible without keys, models or network calls. This path spends no inference quota per visitor and makes no claim of live AI analysis.

**If H01 permits generic choices.** For coaching (F01), a letter outline (F03) or a profession suggestion (F04), let the writer confirm a language and a few fixed categories. The server accepts only known values for the selected task. Keep names, typed titles, answers and document text on the device. Compare the results with reviewed local help on the same topics. Retire an AI action if the same static prompts work as well.

**Public link retrieval in the pilot.** The browser parses links for the [Greenhouse Job Board API](https://docs.greenhouse.io/job-board.html), [Lever Postings API](https://github.com/lever/postings-api) and [SmartRecruiters Posting API](https://developers.smartrecruiters.com/docs/endpoints). Approval sends a GET to a fixed provider host with only the company and listing identifiers. The [importer](../../src/job-providers.ts) omits credentials and tracking parameters, disallows redirects and extracts plain text for review. A provider may restrict cross-origin access. Use paste when a posting is unsupported or unreachable. No application is submitted.

**If H01 separately permits hosted analysis.** Preserve the existing paste-and-compare path with zero network requests. Offer a distinct action that previews the selected posting excerpt and names Cloudflare before sending it. Exclude contact details, URLs, personal notes, profiles, answers, saved bullets and files. Let people remove text or cancel. Handle one selected role per call.

1. Ask for a short list of requirement types, alternatives and instructions, each with a verbatim quote from the selected excerpt. Treat the post as untrusted text. Give the model no tools or access to the editor.
2. Check field types, length, allowed categories and source quotes locally. Render as plain text. A valid quote can still be misclassified. Let the applicant correct or ignore it. On malformed output, timeout or quota failure, return to the local comparison without a silent retry.
3. Keep results in memory for the active comparison. Match visible content locally, let the writer approve each change and create a separate copy only on confirmation. Clear the posting and analysis on close. Smart Fit keeps explicitly watched quotations and examples in memory until the writer clears the checks or leaves the resume. Keep them out of URLs, logs, drafts, analytics and backups.

**Contextual matching (F06).** Separately confirm the exact requirements and examples to compare. Use the [bounded input contract](../../backend/README.md#browser-contract) and return only references to the reviewed lines. A model verdict can be wrong. Let the writer override it or continue privately. See [results and limitations](#contextual-matching-on-unseen-jobs).

**One-bullet rewrite pilot (F05).** The writer may separately consent to send one edited bullet and an optional role requirement. The model receives the approved bullet or one sentence from it, language-specific instructions and up to six words shared with the role requirement. The full requirement stays out of the model prompt. An approved retry uses the same text. Test whether applicants keep qualifiers, notice missing details and reject unsupported responsibility. Include unchanged strong bullets, misleading job requirements, negations, links, numbers and both languages. Track rejected useful outputs alongside invented claims. The small [live check](DELIVERY.md#bullet-rewriting-and-local-review) tests feasibility only.

[Cloudflare documents](https://developers.cloudflare.com/workers-ai/platform/data-usage/) standard stateless inference, operational metadata, legal exceptions and storage when other features are enabled. A remote request still discloses the text. Prefer the direct Workers AI binding. Avoid content logging, prompt caches and stateful features. [AI Gateway logs](https://developers.cloudflare.com/ai-gateway/observability/logging/) default to enabled. Review provider settings and test with fictional markers before allowing any real use.

## How much fits for free

[Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/) gives the Free plan 10,000 Neurons per day across the account, resetting at 00:00 UTC. Further requests fail at exhaustion. [Rate limits](https://developers.cloudflare.com/workers-ai/platform/limits/) also apply to bursts. Model prices and availability can change.

The table below is an earlier planning comparison for full posting analysis using 8,000 Neurons. The current pilot targets 9,000 Neurons across six actions. Estimated Neurons per call equal (input tokens × input rate + output tokens × output rate) divided by one million. Input includes instructions. Each row assumes exclusive use of this allowance, one call per posting and no retries.

| Candidate and Neurons per million input / output tokens | Tokens in / out | Neurons per call | Calls per day | Accounts using all three calls |
|---|---:|---:|---:|---:|
| [Granite 4.0 H Micro](https://developers.cloudflare.com/workers-ai/models/granite-4.0-h-micro/) · 1,542 / 10,158 | 1,500 / 200 | 4.3446 | 1,841 | 613 |
| Granite · longer analysis | 2,500 / 400 | 7.9182 | 1,010 | 336 |
| [Gemma SEA-LION v4 27B](https://developers.cloudflare.com/workers-ai/models/gemma-sea-lion-v4-27b-it/) · 31,876 / 50,488 | 1,500 / 200 | 57.9116 | 138 | 46 |
| SEA-LION · longer analysis | 2,500 / 400 | 99.8852 | 80 | 26 |

[IBM’s supported language list](https://huggingface.co/ibm-granite/granite-4.0-h-micro) includes English and omits Indonesian. [AI Singapore](https://huggingface.co/aisingapore/Gemma-SEA-LION-v4-27B-IT) includes Indonesian in post-training. Neither fact demonstrates extraction quality. Measure actual token use and accuracy in each language before choosing a model. A mix of models draws from the same pool. A longer answer, extra call or retry reduces reach.

**H04 quota design.** The [pilot](../../backend/README.md#free-tier-controls) verifies the [Google account identifier](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token) and shares three credits per account per UTC day across all six AI features. A person can have multiple accounts. [Cloudflare rate limits are approximate](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/). One [SQLite-backed Durable Object](https://developers.cloudflare.com/durable-objects/platform/pricing/) holds one credit per active request and settles only after validation. A successful retry uses the same credit. Every start, including a rejection or retry, counts against ten starts per account and reserves a model-specific cost. The shared daily budget is 9,000 Neurons. This leaves 1,000 for uncertainty. A separate 8,000-start backstop protects SQLite when requests are very cheap. The provider’s Free cutoff can stop AI sooner if other activity uses the same account.

**Rewrite capacity.** The [development sample](#final-development-replay) used 1,367 Neurons for 187 validated suggestions including the costs of all failed calls and six retries. That is about 7.31 Neurons per returned suggestion. A budget of 9,000 would cover roughly 1,230 such suggestions or 410 people using three credits, before allowing for the last reservation. Input length, other AI features, provider failures, usage reporting and time spent holding outstanding reservations can all change the result. See the [local replay](DELIVERY.md#shared-ai-budget) for the measured stopping point.

## How to decide

The [live coaching checks](DELIVERY.md#coaching-backend) used only catalog choices. [Additional model probes](DELIVERY.md#ai-editor-integration) used fictional job excerpts. The [matching trials](#bilingual-matching-trials) cover short fictional postings. Real applicant trials and longer multi-role comparisons remain open.

1. **Fictional trial.** Create 12 unseen role scenarios in both languages, including informal work, a career change, multiple roles, alternative qualifications, mixed languages, negations and conflicting instructions. Have two reviewers label source lines and acceptable evidence independently, then resolve disagreements. Hold these cases out of prompt writing.
2. **Compare fairly.** Run today's matcher, hand-written local prompts and reviewed model suggestions on the same 24 cases. If authorized later, add hosted extraction. Record correct labels, useful extra evidence, false suggestions, omitted instructions, time, calls, failures and retries by language. Require zero automatic additions, invented personal claims, hidden-content disclosures or role mix-ups. Adopt a more complex approach only if it finds more useful matches without increasing false suggestions in either language.
3. **Follow the copy.** Reuse [tasks A and B](VALIDATION.md#moderated-sessions). Check cancel, undo, keyboard, small screens, stale saves, links, hidden fields, reflow and actual PDF text. Verify the local path sends nothing, including after quota errors. Check the 50,000-byte initial gzip budget. Keep browser emulation separate from physical-device results.
4. **Observe later if authorized.** Alternate the existing and proposed flows on equivalent fictional roles. Record whether people can explain the chosen evidence, spot an unsupported suggestion and export the correct copy unaided within the existing five-minute second-application target. Report raw outcomes by language and device. Keep the original flow if the extra steps make completion worse.

## Commercial questions for later

[Huntr’s plans](https://huntr.co/pricing) illustrate a market precedent for bundling extra hosted tailoring. ResumeSuper has no evidence of willingness to pay. Occasional applicants may finish in a single visit.

For a future cost comparison, [Cloudflare’s paid overage rate](https://developers.cloudflare.com/workers-ai/platform/pricing/) is $0.011 per 1,000 Neurons. At 1,500 input and 200 output tokens, 1,000 calls entirely above the included allowance would cost about $0.05 on Granite or $0.64 on SEA-LION for inference alone. These figures exclude the base plan, backend, support and payment fees. Stay on Workers Free for any initial pilot and stop when the budget runs out.

- If people repeatedly exhaust the hosted allowance while completing real applications, compare an optional one-time bundle of extra analyses with staying free. Measure cost per useful completed copy including retries, support and abuse. Use consented studies with fictional material and aggregate service costs, without tracking personal documents.
- If career centers need a managed installation, test whether deployment and support are worth paying for. Keep the open-source build usable without provider credentials.
- Preserve free designs, unlimited local copies, letters, pages, downloads, backups and local checks. No registration gate on those paths, no watermark and no sale of applicant data. Check provider and model terms before any commercial use. Pricing, licensing, payments, publication and outreach remain separate owner decisions.
