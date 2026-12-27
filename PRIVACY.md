# How ResumeSuper handles your data

This guide covers the standalone editor and the project’s GitHub Pages build. A site operator controls the code your browser runs. Use a host you trust or [run your own copy](docs/SELF-HOSTING.md).

## Your browser holds the drafts

Editing, importing a file, comparing pasted job descriptions, generating a document and restoring a backup run in your browser. The app includes its own fonts. The standalone build has no analytics. It does not create an online account or sync your documents.

The [draft store](src/storage.ts) uses IndexedDB. Your documents, version history, Trash, reusable text and preferences are tied to a browser profile and site address. Anyone who can use that profile may be able to read them. A private window can discard its storage when closed. Browser cleanup, device loss or switching to a different address can make work inaccessible.

- Wait for the local save indicator. If saving fails, keep the tab open and download an editable backup.
- **Back up all** includes items in Trash. Editable JSON is unencrypted and can contain hidden jobs, images and matching letters. It omits earlier versions and Saved content. Keep backups somewhere private.
- Use **Restore backup** to create separate copies. Confirm the contents before deleting any originals. **Clear device** cannot remove files you already downloaded or shared.

[Recovery and version history](docs/GUIDE.md#keep-and-recover-drafts) explains how to handle concurrent edits, migration and moving between devices.

At `https://resumesuper.github.io`, [GitHub Pages logs visitors’ IP addresses for security](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages). The hosted site and a local copy have separate libraries. Switching the hosted site between its two AI settings keeps the same browser storage.

## When the browser makes requests

| Action | What leaves your device |
| --- | --- |
| Open the app or use a tool for the first time | The site serves HTML, fonts, previews and code. A host can see ordinary request information such as your IP address and requested path. The editor loads some modules on demand, so a page that is already open may still need a connection. |
| Use the hosted site with [usage counts](#hosted-usage-counts) enabled | The stats service receives a fixed event name and ordinary connection information. |
| Paste job text and compare locally | The comparison runs in the tab. The app keeps the posting out of saved drafts and backups unless you explicitly copy wording into your document. |
| Confirm **Load job** for a supported link | The [job importer](src/job-providers.ts) requests the public company and job ID from Greenhouse, Lever or SmartRecruiters. The board sees the connection, including your IP address. Paste text to avoid this request. |
| Follow an external link in a document | Your browser opens the destination. Check links and contact details before sharing a file. |

## Hosted usage counts

On [resumesuper.github.io](https://resumesuper.github.io/), the hosted build counts visits, editor opens and generated PDF, Word and text downloads. It estimates daily and first-time browsers. To opt out, [uncheck **Allow anonymous usage counts in this browser**](https://resumesuper.github.io/#counts). The preference page and privacy policy can be opened directly without sending a count. We also skip counting when the browser signals Do Not Track or Global Privacy Control, or storage is unavailable. This applies independently of Google sign-in.

The [counter](src/usage.ts) saves the last counted UTC date in local storage and tab storage, or an off preference in local storage. Clearing site data resets this choice. We use no tracking cookies, visitor IDs or fingerprints. The browser sends an empty request to a fixed event address on `resumesuper-stats.resumesuper.workers.dev`. The request excludes referrers, document links, names, content, credentials and Google account data. [Cloudflare](https://www.cloudflare.com/privacypolicy/) handles normal connection information, including IP addresses.

A [separate Worker](backend/src/stats.ts) increments daily totals in a private database. Those totals have no scheduled expiration. We store no individual activity records or IP addresses in the database. Worker logs are disabled. Blocking counts does not affect editing, exporting or the AI allowance. Development, standalone, Docker and emergency Pages builds omit counting.

## Optional AI pilot

Sign-in and generation are off in the default development server, the standalone ZIP, Docker and the emergency Pages build. The [AI-enabled Pages build](docs/LAUNCH.md) connects to `https://resumesuper-api.resumesuper.workers.dev`. The [local pilot](backend/README.md) can also send approved inputs to Cloudflare.

Opening a sign-in prompt requests a separate frame from the Worker and loads [Google sign-in](https://policies.google.com/privacy) inside it. Google and [Cloudflare](https://www.cloudflare.com/privacypolicy/) can receive ordinary connection information. Google’s script cannot read the editor’s drafts. Signing in gives the editor a short-lived Google ID token, which it keeps in memory and sends to the Worker to verify your identity and check the allowance. No generation starts at sign-in. Reloading, signing out or expiry clears the session. Drafts stay in your browser.

When you ask for an AI result, the Worker sends the approved input and task instructions to Cloudflare Workers AI. It does not send the Google token to the model.

Depending on the action, a request can include chosen categories, a reviewed posting excerpt, selected requirements and examples, or a bullet and optional requirement. Check every preview yourself. Automatic masking can miss identifying information. Rewrite consent can cover one retry. The Worker uses a daily keyed network identifier for rate limiting. It stores daily totals, keyed account identifiers and request reservations, with deletion scheduled at midnight UTC. The usage ledger excludes text, model responses, tokens and raw Google identities. Application logs are disabled in the Worker configuration. Each provider controls its own processing and operational logs. See [what each tool receives](docs/GUIDE.md#six-signed-in-tools) and [how the allowance works](backend/README.md#free-tier-controls).

## When asking for help

Reproduce the problem with the fictional example or invented text. Never attach your resume, editable backup, browser profile, authentication data, network trace or unredacted screenshots to a public issue. Use the [private reporting process](SECURITY.md) if information could be exposed.
