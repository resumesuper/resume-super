# ResumeSuper AI API

This optional Worker supports the [six optional AI features](../docs/GUIDE.md#optional-ai-tools). It verifies a Google ID token and holds one credit before calling Workers AI. Only a result that passes validation consumes that credit. The editor, draft storage, exports and manual alternatives work without it. The default configuration has no public route. A [separate production configuration](wrangler.production.jsonc) targets the dedicated Pages site. Generating a result requires an explicit user action.

## Verify locally

Use Node 22.19+ in this directory. The [version file](.nvmrc) pins the tested Node 22 release. Start at the project root.

```sh
cd backend
npm ci --ignore-scripts
npm run verify
```

The command checks formatting, generates binding types, runs strict TypeScript, and tests the Worker in Miniflare with SQLite. It needs temporary loopback ports. The tests generate a signing key in memory, intercept all signing-key requests locally and substitute a fixture for the AI binding. They require no account or provider credentials. Test keys, fake responses and failure switches exist only in the tests. The type generator uses the project Wrangler binary with a temporary home, an empty environment file and no inherited Cloudflare credentials.

For the optional [browser and Worker integration checks](tests/budget.browser.mjs), build the standalone site and isolated test version with `npm run build:test` at the project root. Then run `npm run test:browser` from `backend/` with port 4180 free. This uses temporary SQLite storage, an isolated Chromium profile, a signed test identity and simulated provider responses. The tests check recovery near the budget limit, the import, analysis and rewrite path, and a separately consented contextual match through to a PDF. Run them separately from the root browser suite.

For the [Pages integration checks](tests/pages.browser.mjs), run `npm run check:pages` at the root, then `npm run check:production` and `npm run test:pages` here. The first Worker command bundles the production configuration in an isolated Wrangler dry run. The second runs the real frame, token verifier, ledger and request handlers against simulated Google and AI responses at the intended HTTPS origins.

Use the tests for offline development. A [real Workers AI binding](https://developers.cloudflare.com/workers-ai/configuration/bindings/) uses remote inference even during local development. Running a normal Wrangler development server with that binding can consume the active account’s allowance.

## Local Worker with real AI

For an authorized test on macOS or Linux, first confirm the dedicated account is still on Workers Free. From `backend/`, use `npm run dev:live`. The [launcher](scripts/live.mjs) starts a local Worker on `http://127.0.0.1:18787`. Only the AI binding runs remotely. SQLite reservations and the rate limiter run locally. A restart reuses the local SQLite state. Separate machines have independent counters.

The launcher requires a private `~/.config/resumesuper/` directory with mode `0700`. The following paths are relative to that directory. Keep each file at mode `0600` and outside the checkout.

| Private path | Contents |
|---|---|
| `account.json` | A JSON object with one `account_id` string containing the verified Free account ID. |
| `.config/.wrangler/config/resumesuper.toml` | A [Wrangler OAuth profile](https://developers.cloudflare.com/workers/wrangler/profiles/) named `resumesuper`, authorized for that account alone. Have Wrangler create and refresh it using the private directory as its home and its `.config` subdirectory as the XDG configuration home. |
| `dev/.dev.vars` | The Google web client ID, random quota secret and local enable switch described below, one assignment per line. |

The launcher passes a clean environment to Wrangler and rebuilds the local configuration in `runtime/`. It does not check billing status. Confirm the active profile is `resumesuper`, AI is remote, and the ledger and rate limit are local. Stop if these differ. No public routes are needed.

Run `npm run dev:ai` at the project root to opt into the pilot. This starts [the editor](../README.md#run-the-editor) on `http://127.0.0.1:5173`. The sign-in button runs on the Worker origin `http://127.0.0.1:18787`, so the Google web client must allow that exact JavaScript origin. Keep its audience in testing mode. The default development server and the files in `dist/` leave the pilot off. The Playwright preview of `tmp/browser-build/` on port 4180 uses intercepted fixtures. It has no live access to the development Worker.

## Browser contract

Choosing **Sign in** on the dashboard or editor, or opening an AI control as a guest, embeds `GET /v1/sign-in`. A link to the account dialog waits for an explicit click before loading the frame. A Content Security Policy restricts the frame to the configured parent. Google’s script runs on a separate origin from the document store. The parent verifies both the frame window and origin before using the credential. Only one sign-in frame is active at once. A successful login checks the allowance without generating anything. The in-memory session ends on reload, sign-out or expiry, within one hour. The [guest journey](../docs/product/AI.md#access-and-interruption-rules) remains available after cancellation or failure.

All routes in the table expect `Authorization: Bearer <Google ID token>`. The Worker verifies the signature against [Google’s public keys](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token) and checks the issuer, intended client, subject, timestamps and authorized party if supplied. The Worker sends only a public key request to Google. Keep the credential in memory. Do not put it in URLs, browser storage, backups or logs.

| Request | Purpose |
|---|---|
| `GET /v1/quota` | Check the balance without inference or a credit hold. |
| `POST /v1/coach` | Return two plain questions. |
| `POST /v1/analyze` | Classify up to six passages in one previewed job excerpt and suggest related terms. |
| `POST /v1/letter` | Return three planning questions for a field and task. |
| `POST /v1/professions` | Rank up to two existing section arrangements and return reviewed reasons. |
| `POST /v1/tailor` | Match each reviewed requirement to a selected example or flag a gap in `matches`. |
| `POST /v1/rewrite` | Suggest a light edit of one reviewed bullet in `rewrite`. |

Successful responses include available credits in `remaining` and a UTC timestamp in `resetAt`. Active holds are excluded from `remaining` and counted in `pending` when present. A `blocked` value of `safety_limit` or `global_limit` means the account or shared daily model limit has been reached, even if credits remain. Use the Worker’s balance when supplied on an error. If the connection drops, check the balance again. A completed response can consume one credit even if the browser closes before receiving it.

Send the configured origin, JSON content type and a fresh UUIDv4 in `Idempotency-Key` per deliberate POST. A reserved key stays spent for the account until midnight UTC, even if the Worker rejects the result. The coaching and profession routes take the same three catalog fields. The letter route replaces `setting` with `category`. These three routes have a 256-byte body limit.

```json
{ "topic": "orders", "setting": "family", "language": "en" }
```

| Field | Allowed values |
|---|---|
| `topic` | `orders`, `customers`, `inventory`, `records`, `teamwork`, `research`, `events`, `teaching` |
| `setting` | `work`, `family`, `volunteer`, `project`, `study` |
| `language` | `en`, `id` |
| `category` | `tech`, `art`, `law`, `finance`, `health`, `teaching`, `business`, `sales`, `trades`, `service`, `operations`, `start` |

Job analysis accepts only `language` and `excerpt`. The JSON body is limited to 8,192 bytes. The excerpt is limited to 2,200 UTF-16 units, 4,096 UTF-8 bytes and 80 source segments. The Worker rejects common contact details, links, markup and invisible controls. These checks cannot identify all personal data. Review the excerpt before sending. Quotes are taken from the previewed text by source ID. Explicit submission directions may be restored from that text when the model omits them. Each model entry contains a source ID, level and two phrases. The response maps the ID to a verbatim quote and returns the English wording as `phrase` and Indonesian as `translation`. For this action, the browser compares the phrases with visible resume lines. It flags excerpt lines recovered locally and asks the writer to confirm ambiguous matches. The Worker never fetches a URL.

Contextual matching accepts exactly `language`, `consent: true`, `requirements` (1–5) and `examples` (1–12). Keep the body within 8,192 bytes. Use unique trimmed single lines of up to 300 UTF-16 units each. The two arrays serialized together as `{requirements, examples}` may use up to 3,600 UTF-8 bytes and up to 4,400 bytes when serialized again as a JSON string. Reject links, contact patterns, markup and control characters. The browser previews and masks common identifiers before consent. The writer must still check every line.

The [matcher](src/tailor.ts) gives the model the approved lines with temporary numbers. It checks for exactly one answer per task and validates the references and verdicts. A new comparison always requires new consent. There is no automatic retry. Return `matches` in requirement order using one-based indexes into the submitted examples. Zero means no direct support found among those examples. For instance, `[2, 0]` points to the second example for the first requirement and reports a gap for the other. Even a complete set of gaps is a valid result worth one credit. Invalid output still counts against cost and start limits. Keep the original draft local and request separate approval for a rewrite.

Rewriting accepts the fields below in up to 4,096 JSON bytes. The required `bullet` and optional context in `requirement` must be trimmed, single lines of at most 600 and 500 UTF-16 units respectively. Send an empty string when there is no requirement. The editor must show the actual inputs, ask the writer to remove sensitive information and obtain new consent for each submission. The Worker requires `consent: true` before reservation. The flag alone cannot prove that a client showed a consent screen.

```json
{
  "language": "en",
  "bullet": "I helped with testing the checkout page and wrote bug reports for the team.",
  "requirement": "Test checkout changes.",
  "consent": true,
  "retry": true
}
```

The editor’s consent box covers one automatic retry. Send `retry: true` only with that permission. Omit `retry` for a single call, as older clients do. Any other value is invalid. If the first output fails validation and the request is still active, the Worker can try a second model once within the [daily limits](#free-tier-controls). Both calls use the same approved text, up to six words it shares with the requirement and model-specific instructions in the selected language. For a clearly separable multi-sentence bullet, the Worker selects the first sentence with a first-person reference, or the first sentence if there is none. It sends only that sentence to the model, then rejoins the unchanged surrounding text. Ambiguous boundaries can leave the whole bullet in scope. Neither the full requirement nor a rejected suggestion enters the prompt. A provider error or timeout ends the request without a retry.

The validator rejects common contact details, instructions embedded in text, malformed output, unchanged wording and some changes to quantities, negations, responsibilities, roles and tools. It can miss inaccurate claims and reject valid improvements. Compare both versions, allow manual correction and require approval before applying a suggestion. Choosing **Keep original** after a validated result still costs one credit.

The [fictional input set](tests/quality-fixtures.mjs) covers six scenarios in English and Indonesian. The [paired tests](tests/quality.test.mjs) check that the validator accepts a faithful edit and rejects a misleading one for each case. These tests are offline. The [bilingual evaluation](../docs/product/AI.md#bilingual-rewrite-checks) describes the three development sets of 40 and the independent 60-case check and reports actual model behavior separately.

An example coaching response contains two fictional questions.

```json
{
  "questions": ["What did you do after receiving an order?", "How did you check the order?"],
  "remaining": 2,
  "resetAt": "2026-12-21T00:00:00.000Z"
}
```

Display generated content as text. Only job analysis, contextual matching and rewriting accept free text. The model input excludes the bearer token, account identifier, IP, surrounding resume, answer fields, link targets and files. The `family` setting refers to helping a family business. [Structured output](https://developers.cloudflare.com/workers-ai/features/json-mode/) requests a bounded response per action. The Worker also checks the response independently. Validation cannot guarantee accuracy, language or appropriateness.

| Status | Client action |
|---|---|
| 400, 403, 404, 405, 415 | Check the request, origin and selected categories. Continue locally. |
| 401 | Offer sign-in again. Never resubmit the previous action automatically. |
| 409 | The same account already reserved this key today. No repeated inference or cached answer. |
| 429 | A request with `budget_low` did not fit, but smaller requests may still work. Recheck `global_limit` after outstanding calls finish. Respect `resetAt` for daily exhaustion or `Retry-After` for a short burst. |
| 503 | Service disabled, dependency unavailable or output rejected. Keep manual editing usable. |

Sign-out and account switching must clear the in-memory credential and outstanding responses in all tabs. Drop late responses after an edit, cancellation or identity change. This first API verifies each presented token independently. It has no refresh tokens or server logout. A copied valid token can be used until its expiration or one hour after issuance, whichever comes first. Verify the browser lifecycle before enabling public use.

## Free-tier controls

- A regional rate limiter allows approximately 30 requests per minute for a daily keyed network identifier. [Rate limits are approximate](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/). The spending decision is made separately.
- One [SQLite Durable Object](https://developers.cloudflare.com/durable-objects/platform/pricing/) coordinates each UTC day. All six actions share **three credits per Google account**. An atomic reservation holds one credit across both calls when a retry is authorized. If no result passes validation, the Worker releases the hold. An abandoned hold expires after 45 seconds. Attempts recorded before this policy stay charged until reset.
- Every call, including a retry, must fit the **9,000-Neuron daily budget** and the **ten starts per account** limit. The [price table](src/neurons.ts) uses [Workers AI rates](https://developers.cloudflare.com/workers-ai/platform/pricing/) in integer millionths of a Neuron. Review these rates when changing models. Each estimate covers one token per UTF-8 byte of serialized input including the response schema, 256 extra template tokens and the entire output limit. Holds are at least four Neurons. Estimates above 256 are refused.
- Before inference, the [ledger](src/budget.ts) atomically adds the estimate to the daily total. After the call it replaces the hold with the provider’s reported Neurons rounded up. If the provider only reports token counts, the Worker prices those counts. Missing or invalid usage, an abandoned call or a transport failure retains the full estimate. A confirmed cancellation before dispatch returns the hold while retaining the spent request ID and start. Rejected outputs still count. A retry can use the difference released by the first call.
- A separate backstop limits all accounts together to 8,000 starts per UTC day for exceptionally cheap calls. It protects the [Free SQLite write allowance](https://developers.cloudflare.com/durable-objects/platform/pricing/) of 100,000 rows per day, allowing for index writes, settlement and cleanup. The ledger refuses inference if unavailable.
- The ledger stores daily totals and minimal reservation data including a daily keyed account digest, request UUID, sequence numbers, active cost hold and credit expiry. It has no resume text, job description, provider response or raw identity. Upgrading a partially used day assigns 256 Neurons per historical unmetered start, including retries. A busy day can pause until the next midnight UTC. Each new UTC day opens a separate ledger. A midnight alarm schedules deletion. Avoid rotating the account key during the day.
- Matching and rewriting use [SEA-LION](https://developers.cloudflare.com/workers-ai/models/gemma-sea-lion-v4-27b-it/). An authorized rewrite retry uses [Granite](https://developers.cloudflare.com/workers-ai/models/granite-4.0-h-micro/). These calls have a 256-token output limit. The other actions use Granite with 96 tokens for professions, 192 for coaching and letters, and 152–512 for analysis (80 plus 72 per available source, up to six). Each call has a ten-second deadline. The editor waits up to 26 seconds for a rewrite.
- The app target leaves 1,000 of the Free plan’s 10,000 daily Neurons as headroom. The meter sees only traffic routed through this ledger. Direct API tests, another local state directory or another Worker can use the same account allowance. The provider may stop first. Keep [Workers Free](https://developers.cloudflare.com/workers-ai/platform/pricing/) as the final cutoff. There is no paid fallback. A paid account can charge overages.

## Before any hosted pilot

Follow the [owner launch guide](../docs/LAUNCH.md) for separate Google and Worker settings, publishing and emergency shutdown. No automated build invokes the [production launcher](scripts/production.mjs).

1. Use a dedicated personal Workers **Free** account. Check its plan and ID independently. Use a [separate account-scoped Wrangler profile](https://developers.cloudflare.com/workers/wrangler/profiles/) and pin the verified account ID in private configuration. An inherited Cloudflare API token can override a profile. Stop if there is an unexpected credential or account. Only the dedicated production configuration enables `workers.dev`. Both configurations disable preview URLs and observability.
2. Keep sign-in on its own origin and allow the exact editor origin in the Worker. Configure the Google web client for the origin that renders the Google button. Only the public client ID is needed for ID-token verification. Never send a client secret to the browser.
3. In the verified Worker environment, configure `GOOGLE_CLIENT_ID` and a unique random `QUOTA_SECRET` with at least 32 bytes of entropy encoded as a string. Keep `ENABLE_COACHING` absent or false until the input policy and deployment have been approved. Only the exact value `true` enables the API. Use [Worker secrets](https://developers.cloudflare.com/workers/configuration/secrets/). Keep secrets out of Git, shell history and Vite variables.
4. Test consent, account switching, burst behavior, UTC rollover and outages. Measure actual token use, CPU time and question quality in both languages with fictional data. Review request logging, redirects and abuse controls before any public endpoint. The [evaluation protocol](../docs/product/AI.md#how-to-decide) describes how to compare local and assisted results.
