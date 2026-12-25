# Checking the optional AI pilot

The standalone build keeps editing, job comparison and exports local. The pilot lets a writer share selected text for a specific request. See the [privacy guide](../../PRIVACY.md#optional-ai-pilot), [user controls](../GUIDE.md#optional-ai-tools) and [Worker contract](../../backend/README.md#browser-contract).

Use the [offline Worker tests](../../backend/README.md#verify-locally) and simulated accounts for development. The results below describe earlier experiments with fictional documents. Replaying recorded responses does not contact a provider or predict how a new request will turn out.

## Access and interruption rules

| Situation | Expected behavior |
| --- | --- |
| Guest opens an AI control | Offer sign-in and a private alternative. On cancel, keep the same answer, scroll position, selection, preview and keyboard focus. Keep unfinished answers out of URLs and sign-in storage. |
| Sign-in succeeds | Return to the same step. Check the allowance without generating anything. Show the text, service and expected usage before asking for consent. |
| Request reaches the Worker | Verify the session and action before reserving quota. Reject missing, invalid or expired sessions. Keep credentials on the server. |
| Service unavailable or quota exhausted | Keep local controls available. Explain the limit and reset time if known. Do not resubmit automatically. |
| User edits, cancels or switches documents | Cancel pending work and discard late results. Recheck the document, revision, field and selection before applying a change. Preserve unsaved phone input. |
| Sign-out, expiry or account switch | Drop pending and unaccepted results across tabs. Clear the old allowance. Keep accepted writing and explain that local drafts remain in the browser. |

All six actions share three credits per verified account per UTC day. A validated answer consumes a credit even if the writer keeps the original. A failed generation releases the hold. Each call, including an explicitly authorized rewrite retry, counts toward [separate spending controls](../../backend/README.md#free-tier-controls).

## Matching job requirements

Run these commands from the repository root to compare the local rules with recorded model replies.

```sh
node scripts/measure-context.mjs --development
node scripts/measure-context.mjs
node scripts/measure-matches.mjs --blind
node scripts/measure-context-postings.mjs
```

The [development sample](../../tests/fixtures/job-context-development.json) informed changes to the [matcher](../../backend/src/tailor.ts). A separate AI assistant wrote [24 fictional postings](../../tests/fixtures/job-context.json) without seeing that sample or the matcher. Each language has 12 postings, four reviewed requirements per posting and six possible examples. Eight postings use examples in the same language and four in the other language. Each decision needs the exact supporting line or a correct gap when no example supports the task.

| Posting language | Local comparison | AI comparison | AI supporting lines | AI gaps | AI postings with all four correct |
| --- | ---: | ---: | ---: | ---: | ---: |
| English | 27/48 | 46/48 | 35/36 | 11/12 | 10/12 |
| Indonesian | 23/48 | 46/48 | 34/36 | 12/12 | 10/12 |

The model treated repairing a backdrop as evidence of repairing costumes. It missed evidence for scouting portrait locations, adjusting oven temperatures and sorting defective garments. Writers need to be able to skip, correct and confirm every match.

A [second comparison](../../tests/fixtures/job-blind-context.json) used 210 previously studied postings. It required the exact quote, priority and first supporting example or gap. Count unusable answers as failures. The contextual model scored 92/105 in English and 86/105 in Indonesian. The local comparison scored 49/105 and 56/105. This harder task includes selection and priority errors that the four reviewed requirements above exclude.

## Bilingual rewrite checks

The [12 development cases](../../backend/tests/quality-fixtures.mjs) cover retail, student projects, administration, software, volunteering and junior roles in both languages. The [offline tests](../../backend/tests/quality.test.mjs) pair each faithful edit with a misleading alternative. Passing these tests shows how the validator handles known inputs.

In earlier provider trials, a separate AI reviewer assessed suggestions for clarity, brevity or emphasis, natural wording, factual accuracy and who did the work. Punctuation alone earned no credit. Missing suggestions counted as failures. These scores have not been validated by bilingual applicants.

On the first run of [60 independent cases](../../backend/tests/rewrite-blind.mjs), 26/30 English and 24/30 Indonesian edits passed automated checks. The reviewer judged only 19/30 and 14/30 useful. Common problems included dropped subjects and changed duties in supporting sentences.

After tuning, the same set scored 27/30 useful in each language. Across all development sets, including the original 12, the [first](../../backend/tests/rewrite-evaluation.mjs) and [second](../../backend/tests/rewrite-validation.mjs) groups of 40, an [audit of 40](../../backend/tests/rewrite-audit.mjs) and the 60 longer cases, 94/96 English and 93/96 Indonesian suggestions passed automatic checks. The reviewer rated 89/96 and 90/96 useful. These replay scores include examples used to improve the system.

## How to decide

Use fresh, independently labeled examples for a new quality claim. Compare local and assisted paths on identical inputs. Report each language separately, including unavailable responses, false matches, missed evidence, changed facts and the number of whole applications completed correctly. Ask bilingual reviewers to judge the original and proposed wording before drawing conclusions about usefulness. Test [actual application tasks](VALIDATION.md#moderated-sessions) separately.
