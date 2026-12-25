# ResumeSuper engineering guide

Start with `git status --short --branch` and recent commits. Preserve unrelated changes. Read the [setup](README.md), [code map](docs/DEVELOPMENT.md) and [contribution guide](CONTRIBUTING.md) for the area you are changing.

## Preserve the standalone editor

- Keep editing, every layout, extra pages, copies and exports free and usable without an account or watermark. Use original assets and document [third-party credits](ASSETS.md).
- Use Vite, plain TypeScript, static HTML and CSS, and self-hosted fonts. Load document tools on demand. Keep initial JavaScript within 50,000 gzip bytes per entry.
- Protect IndexedDB v2 drafts, revision checks, legacy migration and editable JSON backups. Leave the Phase 1 fixtures and reference PDF unchanged.
- Use fictional data and isolated browser profiles. Leave personal files, site data and credentials alone. Keep personal content out of URLs, logs and analytics. Respect the explicit sharing boundaries of the [optional pilot](PRIVACY.md#optional-ai-pilot).
- Preserve keyboard access, mobile editing, cancel and undo in English and Indonesian. Check selectable PDF text and reading order across all 103 designs, paper sizes, long resumes, zoom, photos, hidden fields and unsupported scripts.

## Verify locally

Keep `npm run dev` at `http://127.0.0.1:5173/` for draft continuity. Run targeted checks, then `npm run verify`. Run `npm run measure` separately for performance changes. These suites share port 4180. Put scratch work in `tmp/`.

Follow the [validation checklist](docs/product/VALIDATION.md). Record material changes and gaps in [verification results](docs/product/DELIVERY.md). Distinguish browser emulation from physical devices and applicant sessions.

Review the diff, stage only intentional changes, run `git diff --cached --check` and make focused local commits. Keep [release preparation](docs/RELEASE.md) local. Publishing, pushing, remote configuration, licensing changes, hosting, promotion, donations, spending and outreach require explicit approval.
