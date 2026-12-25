# Verification results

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

The [measurement script](../../scripts/measure.mjs) used desktop Chrome 159 at 390 × 844 CSS pixels with touch emulation, a 4× CPU slowdown, 100 ms latency and a 500,000 bytes/s download limit. Each median uses five samples.

| Action | Median |
| --- | ---: |
| Home | 877 ms |
| My documents | 1,072 ms |
| Example editor | 779 ms |
| First field after section selection | 326 ms |
| First three-page PDF | 1,799 ms |
| Repeat PDF | 363 ms |

For 100 insertions on three pages the 95th percentile was 23.9 ms. The initial JavaScript budget is 50,000 gzip bytes per entry. Vite warns about large chunks loaded on demand. Test the first export separately from startup.

## Optional pilot

The [Worker](../../backend/README.md#verify-locally) passed formatting, type checks, 95 offline tests and three browser integration tests on Node 24.24.0 with local SQLite and simulated providers. All four [matching evaluations](AI.md#matching-job-requirements) ran offline using recorded responses. No live inference was needed.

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
- Verify private vulnerability reporting and the hosted workflow during [repository setup](../RELEASE.md#before-going-public). A staged deployment rollback remains untested.
