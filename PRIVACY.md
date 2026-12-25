# How ResumeSuper handles your data

This guide describes the unmodified standalone app. A site operator controls the code your browser runs. Use a host you trust or [run your own copy](docs/SELF-HOSTING.md).

## Your browser holds the drafts

Editing, importing a file, comparing pasted job descriptions, generating a document and restoring a backup run in your browser. The app includes its own fonts and has no analytics. It does not create an online account or sync your documents.

The [draft store](src/storage.ts) uses IndexedDB. Your documents, version history, Trash, reusable text and preferences are tied to a browser profile and site address. Anyone who can use that profile may be able to read them. A private window can discard its storage when closed. Browser cleanup, device loss or switching to a different address can make work inaccessible.

- Wait for the local save indicator. If saving fails, keep the tab open and download an editable backup.
- **Back up all** includes items in Trash. Editable JSON is unencrypted and can contain hidden jobs, images and matching letters. It omits earlier versions and Saved content. Keep backups somewhere private.
- Use **Restore backup** to create separate copies. Confirm the contents before deleting any originals. **Clear device** cannot remove files you already downloaded or shared.

[Recovery and version history](docs/GUIDE.md#keep-and-recover-drafts) explains how to handle concurrent edits, migration and moving between devices.

## When the browser makes requests

| Action | What leaves your device |
| --- | --- |
| Open the app or use a tool for the first time | The site serves HTML, fonts, previews and code. A host can see ordinary request information such as your IP address and requested path. The editor loads some modules on demand, so a page that is already open may still need a connection. |
| Paste job text and compare locally | The comparison runs in the tab. The app keeps the posting out of saved drafts and backups unless you explicitly copy wording into your document. |
| Confirm **Load job** for a supported link | The [job importer](src/job-providers.ts) requests the public company and job ID from Greenhouse, Lever or SmartRecruiters. The board sees the connection, including your IP address. Paste text to avoid this request. |
| Follow an external link in a document | Your browser opens the destination. Check links and contact details before sharing a file. |

## Optional AI pilot

The default development server, static ZIP and Docker site disable sign-in and generation. The [separate pilot](backend/README.md) uses Google sign-in and a local Worker with remote Cloudflare inference. Signing in checks an allowance without syncing drafts. Running a Worker locally can still send approved inputs to the provider.

Depending on the action, a request can include chosen categories, a reviewed posting excerpt, selected requirements and examples, or a bullet and optional requirement. Check every preview yourself. Automatic masking can miss identifying information. Rewrite consent can cover one retry. The Worker keeps daily usage and reservation records. See [what each tool receives](docs/GUIDE.md#six-signed-in-tools) and [how the allowance works](backend/README.md#free-tier-controls).

## When asking for help

Reproduce the problem with the fictional example or invented text. Never attach your resume, editable backup, browser profile, authentication data, network trace or unredacted screenshots to a public issue. Use the [private reporting process](SECURITY.md) if information could be exposed.
