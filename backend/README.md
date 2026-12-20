# ResumeSuper coaching API

This optional Worker is the backend for [F01 and H04](../docs/product/AI.md). It verifies a Google ID token, checks two daily limits and asks for two follow-up questions about a chosen topic. The editor remains separate. There is no deployed route, login UI or automatic call from the editor.

## Verify locally

Use Node 22.19+ in this directory. The [version file](.nvmrc) pins the tested Node 22 release. Start at the project root.

```sh
cd backend
npm ci --ignore-scripts
npm run verify
```

The command checks formatting, generates binding types, runs strict TypeScript, and tests the Worker in Miniflare with SQLite. It needs temporary loopback ports. The tests generate a signing key in memory, intercept all signing-key requests locally and substitute a fixture for the AI binding. They require no account or provider credentials. Test keys, fake responses and failure switches exist only in the tests. The type generator uses the project Wrangler binary with a temporary home, an empty environment file and no inherited Cloudflare credentials.

Use the tests for offline development. A [real Workers AI binding](https://developers.cloudflare.com/workers-ai/configuration/bindings/) uses remote inference even during local development. Running a normal Wrangler development server with that binding can consume the active account’s allowance.

## Local Worker with real AI

For an authorized test on macOS or Linux, first confirm the dedicated account is still on Workers Free. From `backend/`, use `npm run dev:live`. The [launcher](scripts/live.mjs) starts a local Worker on `http://127.0.0.1:18787`. Only the AI binding runs remotely. SQLite reservations and the rate limiter run locally. A restart reuses the local SQLite state. Separate machines have independent counters.

The launcher requires a private `~/.config/resumesuper/` directory with mode `0700`. The following paths are relative to that directory. Keep each file at mode `0600` and outside the checkout.

| Private path | Contents |
|---|---|
| `account.json` | A JSON object with one `account_id` string containing the verified Free account ID. |
| `.config/.wrangler/config/resumesuper.toml` | A [Wrangler OAuth profile](https://developers.cloudflare.com/workers/wrangler/profiles/) named `resumesuper`, authorized for that account alone. Have Wrangler create and refresh it using the private directory as its home and its `.config` subdirectory as the XDG configuration home. |
| `dev/.dev.vars` | The Google web client ID, random quota secret and local enable switch described below, one assignment per line. |

The launcher passes a clean environment to Wrangler and rebuilds the local configuration in `runtime/`. It does not check billing status. Confirm the active profile is `resumesuper`, AI is remote, and the ledger and rate limit are local. Stop if these differ. No public routes are needed. The editor does not load Google or expose an AI button. A browser test client must use the approved origin and the contract below.

## Browser contract

A future client should load sign-in only when the user requests AI. Preserve unsaved input, preview the categories and ask for confirmation before sending a request. [The guest journey](../docs/product/AI-FLOWS.md#access-and-interruption-rules) remains available after any failure. Opening help, signing in or moving to the next step must never trigger inference.

Both routes expect `Authorization: Bearer <Google ID token>`. The Worker verifies the signature against [Google’s public keys](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token) and checks the issuer, intended client, subject, timestamps and authorized party if supplied. The Worker sends only a public key request to Google. Keep the credential in memory. Do not put it in URLs, browser storage, backups or logs.

| Request | Purpose | Cost |
|---|---|---|
| `GET /v1/quota` | Return `remaining` and `resetAt` as a count and a UTC timestamp. | No inference |
| `POST /v1/coach` | Return two plain questions and the same allowance fields. | One attempt after validation and reservation |

Send the configured origin, JSON content type and a fresh UUIDv4 in `Idempotency-Key` for each deliberate coaching request. Keep the same key when determining whether a previous attempt was received. The body is limited to 256 bytes. Only three catalog fields are accepted.

```json
{ "topic": "orders", "setting": "family", "language": "en" }
```

| Field | Allowed values |
|---|---|
| `topic` | `orders`, `customers`, `inventory`, `records`, `teamwork`, `research`, `events`, `teaching` |
| `setting` | `work`, `family`, `volunteer`, `project`, `study` |
| `language` | `en`, `id` |

An example response contains two fictional questions.

```json
{
  "questions": ["What did you do after receiving an order?", "How did you check the order?"],
  "remaining": 2,
  "resetAt": "2026-12-21T00:00:00.000Z"
}
```

Display a question as text. Always allow dismissal. The model input excludes the bearer token, account identifier, IP, free text, resume, answers, job post, URL and files. The server constructs fixed messages from the catalog. The `family` setting refers to helping a family business. [Structured output](https://developers.cloudflare.com/workers-ai/features/json-mode/) asks for two questions with language-specific openings. The Worker validates the returned text independently, rejecting malformed or duplicate questions, markup and common requests for private details. These checks cannot guarantee accuracy, language or appropriateness. Keep the applicant’s answer local and require approval before editing a document.

| Status | Client action |
|---|---|
| 400, 403, 404, 405, 415 | Check the request, origin and selected categories. Continue locally. |
| 401 | Offer sign-in again. Never resubmit the previous action automatically. |
| 409 | The same account already reserved this key today. No repeated inference or cached answer. |
| 429 | Respect `resetAt` for daily exhaustion or `Retry-After` for a short burst. |
| 503 | Service disabled, dependency unavailable or output rejected. Keep manual editing usable. |

Sign-out and account switching must clear the in-memory credential and outstanding responses in all tabs. Drop late responses after an edit, cancellation or identity change. This first API verifies each presented token independently. It has no refresh tokens or server logout. A copied valid token can be used until its expiration or one hour after issuance, whichever comes first. Verify the browser lifecycle before enabling public use.

## Free-tier controls

- A regional rate limiter allows approximately 30 requests per minute for a daily keyed network identifier. [Rate limits are approximate](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/). The spending decision is made separately.
- One [SQLite Durable Object](https://developers.cloudflare.com/durable-objects/platform/pricing/) coordinates each UTC day. The transaction checks the request key, three attempts per Google account and 800 total attempts, then inserts one reservation. A second account still draws from the shared allowance. An unavailable ledger blocks inference.
- Each record contains a sequence, a daily keyed digest of the Google subject and a UUID. A midnight alarm schedules deletion. A stale object rejects new reservations. Avoid planned key rotation during a day, as it changes account identifiers. A retry after midnight is a new attempt.
- Each reservation permits a single fixed [Granite model](https://developers.cloudflare.com/workers-ai/models/granite-4.0-h-micro/) call, under 600 bytes of serialized prompt messages and up to 192 output tokens. The model deadline is ten seconds. Model errors, timeouts and rejected output still count. There are no automatic retries or paid fallbacks.
- The 800-attempt ceiling counts requests. [Two measured examples](../docs/product/DELIVERY.md#coaching-backend) used less than one Neuron each. Longer answers and other usage on an account can exhaust the allowance earlier. [Workers Free](https://developers.cloudflare.com/workers-ai/platform/pricing/) provides the provider-side cutoff. A paid plan can charge overages. Never rely on this counter to prevent billing on a paid account.

## Before any hosted pilot

1. Use a dedicated personal Workers **Free** account. Check its plan and ID independently. Use a [separate account-scoped Wrangler profile](https://developers.cloudflare.com/workers/wrangler/profiles/) and pin the verified account ID in private configuration. An inherited Cloudflare API token can override a profile. Stop if there is an unexpected credential or account. The checked-in configuration has no routes, public preview, credentials or deploy script.
2. Create a Google web client for the exact development origin, `http://127.0.0.1:5173`. Leave the project in testing mode. Only the public client ID is needed for ID-token verification. Never send a client secret to the browser.
3. In the verified Worker environment, configure `GOOGLE_CLIENT_ID` and a unique random `QUOTA_SECRET` with at least 32 bytes of entropy encoded as a string. Keep `ENABLE_COACHING` absent or false until the input policy and deployment have been approved. Only the exact value `true` enables the API. Use [Worker secrets](https://developers.cloudflare.com/workers/configuration/secrets/). Keep secrets out of Git, shell history and Vite variables.
4. Test consent, account switching, burst behavior, UTC rollover and outages. Measure actual token use, CPU time and question quality in both languages with fictional data. Review request logging, redirects and abuse controls before any public endpoint. The [evaluation protocol](../docs/product/AI-RESEARCH.md#how-to-decide) covers the separate job analysis proposal.
