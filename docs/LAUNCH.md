# GitHub Pages and optional Cloudflare AI

The hosted site uses two repositories and separate Workers for AI and usage counts. The source CI only verifies builds. A release requires a separate decision for each public destination.

| Destination | Purpose |
| --- | --- |
| `resumesuper/resume-super` | Source, history, issues, security reports and read-only CI. Keep Pages off in this repository. |
| `resumesuper/resumesuper.github.io` | Reviewed source commit, license, README and a [Pages workflow](../deploy/pages/.github/workflows/pages.yml). Serves the site at `https://resumesuper.github.io`. |
| `https://resumesuper-api.resumesuper.workers.dev` | Google sign-in frame, authenticated API, daily allowance and Workers AI. This is the only remote API the Pages build can use for AI. |
| `https://resumesuper-stats.resumesuper.workers.dev` | Write-only daily counts with a separate private D1 database. |

The [standalone build](SELF-HOSTING.md) works without any of these services. Visitors keep drafts in the browser. A different origin starts a separate library. Keep the Pages origin dedicated to trusted ResumeSuper code. A project site under another path on that hostname could read the same browser storage. Avoid third-party scripts, tracking pixels, user uploads and unrelated project sites there.

## Prepare offline tests and local files

Follow the [release checks](RELEASE.md). The following steps need installed dependencies and a Chromium browser. Use the Node version in each directory. Run browser suites in sequence.

```sh
npm run check:pages
cd backend
npm run check:production
npm run verify
npm run test:pages
cd ..
npm run prepare:pages
```

The checks intercept requests at the intended HTTPS addresses. The Worker runs locally with simulated Google credentials, local SQLite and a simulated AI binding. The production bundle check is a Wrangler dry run with an isolated home. No account is needed. Dependency installation can require network access.

The packager requires a clean tracked tree. Check the five archives and `SHA256SUMS` under `tmp/releases/` as described in [release preparation](RELEASE.md#package-and-inspect). Unpack the Pages repository archive into a separate empty directory. Preserve the hidden `.github` directory. The only source revision allowed by that copy is the full hash in `source.sha`. Compare it with the reviewed source commit. Use the existing source Git repository to preserve its history.

## Before enabling any public endpoint

1. Confirm control of the [GitHub owner and matching site repository](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages). Review full Git history, including author addresses and historical files. Approve publication separately from testing.
2. In the dedicated personal **ResumeSuper** Cloudflare account, confirm **Workers Free**, the pinned account ID, the `resumesuper` subdomain and the Worker name. Stop on a mismatch, an unexpected existing service or an unverified plan. Keep paid upgrades off. The [shared budget](../backend/README.md#free-tier-controls) targets 9,000 Neurons per UTC day, leaving room below the [provider's Free allocation](https://developers.cloudflare.com/workers-ai/platform/pricing/). Other traffic and price changes can exhaust it earlier. A paid account can incur charges. Cloudflare describes [workers.dev](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/) as suitable for personal projects. Revisit the address for business-critical use.
3. Create a separate personal [Google Web application client](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid). Authorize the JavaScript origin **`https://resumesuper-api.resumesuper.workers.dev`** without a path. The sign-in button runs there, isolated from the drafts at the Pages origin. Use only sign-in, with no additional API scopes. Start with approved testers. Check the audience, support contact, privacy link and any [Google domain or brand verification](https://developers.google.com/identity/protocols/oauth2/production-readiness/brand-verification) required before opening access. If the shared domain is rejected, leave AI off while resolving domain ownership.
4. Review [sharing and retention](../PRIVACY.md), model availability, [consent and quality checks](product/AI.md) and the provider's logging settings. Keep production credentials out of GitHub, build variables, issue reports and chat.

Keep the Google app in Testing during setup. In Google Auth Platform → Branding, use `https://resumesuper.github.io/` for the homepage and `https://resumesuper.github.io/privacy/` for the privacy policy. Both Pages modes include the applicable sections of the [English and Indonesian policy](../deploy/privacy.html). Keep it in sync with [the source documentation](../PRIVACY.md). Follow [Google's branding requirements](https://support.google.com/cloud/answer/13464321?hl=en) and check both public links while signed out before submitting for verification or opening sign-in to everyone.

## Read the private usage report

In the personal ResumeSuper account, open **D1 SQLite Database → resumesuper-stats → Explore Data → overview**. Refresh for today, yesterday, the last 7 or 30 days including today and all time (UTC). For a daily breakdown select **daily**. The report starts at deployment.

- **visits** counts the first site load or counted action in a tab each UTC day. Reloading the same tab normally adds no visit.
- **daily_browsers** estimates distinct browser profiles on one day. Longer periods leave it blank because summing these numbers would double-count returning browsers.
- **new_browsers** estimates first visits since counting began. Use the all-time row for approximate reach. Shared devices, cleared storage, new profiles, blocked requests, opt-outs and automated traffic affect all estimates.
- **editor_opens** includes examples and reopened documents. **exports** counts generated PDF, DOCX and TXT downloads, excluding print, backup and failed generation. The browser cannot confirm that someone kept the file.

The [schema](../backend/stats.sql) stores one row per day. The endpoint accepts empty requests to five paths. An origin check and a shared burst limit per Cloudflare location reduce accidental writes. Scripted traffic can still inflate results and use the account's free request quota. Never use these totals for security, billing or quotas.

For a separately approved deployment, create a dedicated D1 database named `resumesuper-stats`, run the two SQL statements in its console and verify `SELECT * FROM overview`. Use a private copy of [the stats configuration](../backend/wrangler.stats.json) with the verified database ID replacing `LOCAL_ONLY` and the absolute path to [stats.ts](../backend/src/stats.ts) as `main`. Use the same isolated environment and single-account checks as the [AI launcher](../backend/scripts/production.mjs). Run Wrangler deploy with the explicit config, profile `resumesuper`, empty env file, strict mode and a dry run first. Verify only DB and BURST bindings. There are no AI bindings, secrets or public report routes. The normal AI deployment never deploys the counter.

## Prepare the private Worker settings

Use macOS or Linux with the [isolated profile and account file](../backend/README.md#local-worker-with-real-ai). Production needs neither the development secrets nor the default Wrangler profile. From `backend/`, run `npm run worker:production -- setup` once with the **public Google web client ID**. Never enter a client secret. This local command creates `~/.config/resumesuper/production.json` with mode `0600`, a new random 32-byte quota key and the enable flag. It refuses to overwrite the file. Keep the same key across releases to preserve daily limits. Keep the directory private and back up its contents securely.

## Release only after approval

1. Publish the reviewed source history to `resumesuper/resume-super`. Protect `main`, require passing CI and restrict workflow changes. Enable [private vulnerability reporting](../SECURITY.md), test notifications and verify the first GitHub CI run. The site build needs public read access to this source.
2. Create the separate site repository from the four prepared files, including `source.sha`. Keep `PAGES_MODE` unset at first. Restrict writes, protect `main` and restrict the `github-pages` deployment environment to that branch. Require an independent review where available. Choose [GitHub Actions as the Pages source](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages). Keep the origin on HTTPS. With approval, set the **repository** variable `PAGES_MODE=local` and manually run **ResumeSuper Pages** on `main` to check the editor first.
3. For an approved AI release, verify the plan again. From `backend/` on the exact clean source revision run `npm run worker:production -- publish --verified-free FULL_SOURCE_SHA`, substituting the reviewed 40-character hash. This **deploys and enables** the Worker with [Worker secrets](https://developers.cloudflare.com/workers/configuration/secrets/). The flag acknowledges a manual plan check. The [launcher](../backend/scripts/production.mjs) verifies the sole named account and pinned ID, ignores inherited tokens and rejects unexpected settings. Stop if strict mode reports a conflict. Never substitute a default Wrangler deployment.
4. Set `PAGES_MODE=ai` and manually run **ResumeSuper Pages** on `main`. The read-only job builds the pinned source and tests the selected mode. The deployment job receives only the static artifact. Keep automatic updates off unless deliberately enabling [reviewed pin updates](../deploy/pages/README.md#release-a-reviewed-version). Each later Worker change needs a separate release.
5. Check the three entry paths, English and Indonesian, backup recovery and PDF export using fictional data. Verify that guest editing sends no requests to Google or the AI Worker. Check [counts and opt-out](../PRIVACY.md#hosted-usage-counts) separately. With an approved test identity, check Google sign-in, quota, one consented request, cancellation, sign-out across tabs and failure recovery. Check actual consumption and provider errors without saving personal data. Validate on physical phones and supported browsers. A local simulation cannot verify these services.

## Stop or roll back

- From `backend/`, `npm run worker:production -- disable` sends `false` to the deployed Worker's `ENABLE_COACHING` secret. Check that new AI operations stop. Already running requests may still complete. A later approved publish re-enables the service.
- Set `PAGES_MODE=local` and rerun the site workflow to remove AI controls and usage counting. This does not require a Worker. Removing the variable only blocks future deployments. It leaves the current site online.
- To restore a previous site version, first follow the [draft compatibility checks](product/DELIVERY.md#recovery-and-rollback). Restore its reviewed `source.sha` and rerun the workflow. Keep the origin unchanged. If an account or credential might be compromised, disable access through the verified provider account and follow the [security policy](../SECURITY.md).
