# Verification results

## Hosted usage counts

Local checks on 27 December 2026 used isolated profiles, fictional data and intercepted network requests. Both modes passed `npm run check:pages`. The largest initial entry measured 49,959 gzip bytes on an emulated Indonesian phone. Chromium verified the five empty request paths, blocked counting during PDF export, opt-out, browser privacy signals, a copied origin and a hidden frame. Additional WebKit and Firefox checks opened the preference link directly, opted out, opened an example, then opted back in. The standalone and test builds retained identical JavaScript and CSS. Neither the emergency nor standalone files contained the stats endpoint.

All 99 backend tests and three simulated Pages AI journeys passed. The local D1 test covered payload rejection, rate limiting, missing storage, daily increments and the private overview. These checks do not establish physical device coverage, the number of distinct people or delivery through real-world content blockers.

## Standalone editor

Local checks on 25 December 2026 used the application at `ecd8e9b` with fictional documents in isolated browser profiles. See [how to repeat the checks](../DEVELOPMENT.md#verify-changes), the [journey index](JOURNEYS.md) and the [release checklist](../RELEASE.md).

| Check | Evidence |
| --- | --- |
| `npm run verify` | Formatting, strict TypeScript and both builds passed. All 546 Chrome, 350 WebKit and 350 Firefox tests passed. |
| `npm run check:notices` | The installed browser dependencies matched the bundled notice file. |
| Example and migration | Eight focused browser tests passed. The [example PDF](../../tests/editor.spec.ts) uses reserved contact details. [Legacy drafts](../../tests/storage.spec.ts) retain their original values. Leaving one old example contact behind still prompts review. |
| Previews | Regenerated the Rail, Studio and matching letter examples. Each fit on one page. Reviewed the example at desktop and emulated phone widths. |

The [standalone journeys](../../tests/home-download.spec.ts) use an English desktop and an emulated Indonesian phone. They exercise PDF download, editing a separate copy, reopening the unchanged original and restoring an editable backup in another profile. The [PDF comparison](../../tests/templates.spec.ts) checks extracted text and page breaks in downloads and browser print for 103 layouts, two paper sizes and three lengths. The 618 combinations include examples with and without photos.

## Performance

On 27 December 2026 the [measurement script](../../scripts/measure.mjs) used desktop Chrome 159 at 390 × 844 CSS pixels with touch emulation, a 4× CPU slowdown, 100 ms latency and a 500,000 bytes/s download limit. Each median uses five samples.

| Action | Median |
| --- | ---: |
| Home | 884 ms |
| My documents | 1,073 ms |
| Example editor | 767 ms |
| First field after section selection | 336 ms |
| First three-page PDF | 1,767 ms |
| Repeat PDF | 344 ms |

For 100 insertions on three pages the 95th percentile was 22.4 ms. The initial JavaScript budget is 50,000 gzip bytes per entry. Vite warns about large chunks loaded on demand. Test the first export separately from startup.

## Optional pilot

The [Worker](../../backend/README.md#verify-locally) passed formatting, type checks, 95 offline tests and three browser integration tests on Node 24.24.0 with local SQLite and simulated providers. All four [matching evaluations](AI.md#matching-job-requirements) ran offline using recorded responses. No live inference was needed.

## Pages and Cloudflare launch

The initial [source check](https://github.com/resumesuper/resume-super/actions/runs/52139606391) exposed two header layout failures. Local Linux Chromium reproduced 9 pixels of clipping on the example name at 961 pixels and 3 pixels on the Indonesian save label at 390 pixels. After the spacing change, the existing [account](../../tests/ai-account.spec.ts) and [mobile history](../../tests/refine-editor.spec.ts) checks passed in Linux Chromium, WebKit and Firefox. The keyboard template preview check failed once on macOS WebKit, then passed five focused repeats and a full 350-test WebKit rerun on the same build.

The first [AI-enabled deployment](https://github.com/resumesuper/resumesuper.github.io/actions/runs/52140409223) served the reviewed homepage, dashboard, editor and privacy page. The sign-in dialog loaded Google's button in the Worker frame and removed that frame on close. The live quota endpoint rejected an unsigned request. Preflight accepted the Pages origin and refused an unrelated origin. These checks did not sign in or generate text.

The [header correction](https://github.com/resumesuper/resumesuper.github.io/actions/runs/52143322381) passed all 1,246 browser tests locally. On the public site, Google sign-in and one approved English rewrite of a fictional retail bullet succeeded. The suggestion retained the original quantity, the allowance changed from 3/3 to 2/3, and signing out restored guest controls. This checks one request and does not measure overall model quality.

The [Linux run](https://github.com/resumesuper/resume-super/actions/runs/52143244774) passed 546 Chromium tests and 699 of 700 WebKit and Firefox tests. The [gallery journey](../../tests/home-journey.spec.ts) hit its total 123.6-second deadline on design 96 of 103. The Linux time budget now allows 2.5 seconds per design on average. The checks for each preview, empty document, local save and final library count are unchanged. The focused Linux WebKit run completed all 103 designs in 2.4 minutes.

The English and Indonesian footers link to the source repository, issue tracker and contribution guide. Both hosted builds passed the [Pages link checks](../../scripts/check-pages.mjs), including the license and privacy links. All ten [homepage discovery](../../tests/home-discovery.spec.ts) and [accessibility](../../tests/home-access.spec.ts) tests passed in the local Chrome run.

On 27 December 2026 the standalone and fixture builds passed all 546 Chrome, 350 WebKit and 350 Firefox tests with fictional content. Both [GitHub workflows](../LAUNCH.md) passed Actionlint. The rebuilt read-only Docker service passed checks for all entry routes, module types, notices and missing files on loopback. The [production configuration](../../backend/wrangler.production.jsonc) bundled successfully in a credential-free Wrangler dry run.

The [Pages checks](../../scripts/check-pages.mjs) passed at simulated HTTPS origins in English on desktop and Indonesian at a phone viewport. They checked the project links, CSP, hidden cross-site frames, guest PDF export, the exact AI origin and a build without AI. The largest initial JavaScript loads were 49,917 gzip bytes with AI and 49,835 without it. The 50,000-byte budget leaves very little room for growth. Keep additional code on demand.

Both Pages builds also passed checks for the same-origin [privacy policy](../../deploy/privacy.html). The homepage links to `/privacy/` in each language. Both translations fit the tested viewports with no horizontal scrolling. The policy has no scripts, sign-in frames or forms. Google sign-in is in production with no sensitive or restricted scopes. Google has not verified the custom branding.

All three [browser integration journeys](../../backend/tests/budget.browser.mjs) passed in each of the Pages and local configurations. They exercised the Worker sign-in frame, signed test tokens, SQLite reservations, consent, matching, rewriting, retry and PDF export. Google sign-in and model responses were simulated.

The Worker passed formatting, strict TypeScript and 98 offline tests on Node 22.24.0. The [owner command checks](../../backend/tests/production-launch.test.mjs) used a stand-in CLI. They exercised mismatched accounts, injected environment credentials, incomplete settings, the reviewed commit requirement and the emergency switch. The rewrite retry now uses Granite with the original approved input. Its live results still need evaluation in both languages.

## Prior packaging checks

At `f442074`, two local builds produced identical checksums for the source and static archives. Rebuilding from the extracted source reproduced the static files byte for byte. The read-only [Compose service](../SELF-HOSTING.md) served all three entry pages, scripts and notices over loopback and returned an error for missing routes. Actionlint passed locally.

## Recovery and rollback

1. Keep the browser origin stable. Before changing builds or clearing site data, preserve an editable JSON backup. A full backup includes Trash, hidden content and photos. Store it privately. See [what is included](../../PRIVACY.md#your-browser-holds-the-drafts).
2. During [legacy migration](../../src/storage.ts), save the upgraded document and migration marker together. Verify the data through a new connection before deleting `resumesuper:draft:v1`. Keep unreadable source data available for recovery.
3. Restore in a clean profile and check the text, images, styles and independent document IDs. The current importer accepts valid Phase 1 JSON. Phase 1 cannot read the IndexedDB v2 collection. Later builds may also reject unfamiliar template IDs or fields within the same format version.
4. If saving or export breaks, keep a compatible build available to back up current drafts. Roll back only after proving compatibility with the deployed format. Otherwise fix the current version. Never overwrite a collection with a single older draft.

## Remaining checks

- Test physical iPhones and Android devices, including on-screen keyboards, file sharing and rotation. Check VoiceOver and a Windows screen reader.
- Observe [first-time applicants](VALIDATION.md#moderated-sessions) making a PDF, tailoring a second copy and transferring an editable backup. Browser tests cannot measure independent completion.
- Both repositories have private vulnerability reporting enabled. Notifications and a staged deployment rollback remain untested.
- Check the other [live AI tools](../LAUNCH.md), Indonesian results, provider usage metering and the emergency shutdown with an approved test account and fictional content.
