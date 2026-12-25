# Contributing to ResumeSuper

Start with the [editor](README.md#run-the-editor) and the [user guide](docs/GUIDE.md). A small fix for an incomplete keyboard path, an unclear Indonesian label or a broken page break is a good first contribution. Please discuss larger features and new template families before building them.

Read our [community guidelines](CODE_OF_CONDUCT.md). Contributions to the original project are under the [MIT license](LICENSE). Only contribute material you can share and credit any third-party work in [the asset record](ASSETS.md).

## Report a problem

**Use fictional data.** Start with the built-in [editable example](http://127.0.0.1:5173/editor/?example=1) in a fresh browser profile. Give the steps, expected and actual results, browser and OS versions, interface language and input method. For layout issues, include the design, paper size, page count and output format. A small invented paragraph is more useful than an applicant’s actual resume.

Never post personal documents, JSON backups, photos, job correspondence, credentials or browser traces. Report vulnerabilities [privately](SECURITY.md). If a save failed, keep the tab open and [download a backup](docs/GUIDE.md#keep-and-recover-drafts) before investigating.

## Set up

From a checkout, with the Node version in [.nvmrc](.nvmrc) and npm installed, run

```sh
npm ci
npx playwright install chromium firefox webkit
npm run dev
```

The development server uses [127.0.0.1:5173](http://127.0.0.1:5173/). Stop it with Ctrl+C. On Linux you may need Playwright’s system dependencies. The [CI workflow](.github/workflows/ci.yml) shows the installation used there.

Keep the app usable without a backend. No account, provider credentials or real model calls are needed for tests. The optional [Worker](backend/README.md#verify-locally) has its own Node version, lockfile and offline tests.

## Find the right place

| Change | Start here | Check |
| --- | --- | --- |
| Editing or keyboard controls | [Editor commands](src/app.ts), [phone editor](src/touch.ts), [interface guide](docs/product/DESIGN.md) | Focus, Escape, undo, narrow screens, both languages |
| Templates and PDF | [Catalog](src/catalog.ts), [page layout](src/layout.ts), [PDF](src/pdf.ts), [assets](ASSETS.md) | A4 and Letter, long text, hidden fields, links, pictures and extracted text order |
| Translation | [Indonesian copy](src/indonesian.ts), [locale](src/locale.ts), [localized layouts](src/editions/) | Change language during editing. Keep applicant text intact and controls readable |
| Saving and recovery | [Storage](src/storage.ts), [backup](src/backup.ts), [session](src/session.ts) | Older drafts, stale tabs, failed writes and independent restore |

Keep existing template IDs stable. To work on a layout, compare the same fictional resume before and after. Update its English and Indonesian guides and gallery previews using [the generator instructions](ASSETS.md). Include an original example and test the matching letter. Avoid unrelated regeneration. Keep the Phase 1 reference fixtures unchanged.

## Test and submit

Run commands that use port 4180 **one at a time**. A focused check for an editor change might be

```sh
npm run build:test
npx playwright test tests/home-download.spec.ts -g "static build"
```

Before opening a pull request, run

```sh
npm run check:notices
npm run verify
git diff --check
```

For a performance-sensitive change, run `npm run measure` separately. Keep initial JavaScript at or below 50,000 gzip bytes per route and load document tools on demand. See the [development guide](docs/DEVELOPMENT.md) for the code map and the [validation checklist](docs/product/VALIDATION.md) for manual checks.

Describe the problem, the observable change and what you tested. Distinguish browser emulation from physical devices. Include a fictional screenshot for a visual change. Mention any untested path and any new dependency, network request or storage change. Keep the pull request focused.
