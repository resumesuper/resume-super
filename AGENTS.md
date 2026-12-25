# ResumeSuper project guide

ResumeSuper is a free, local-first resume builder for occasional and first-time applicants. A person should be able to edit the actual page, export a readable PDF and tailor a second version safely. The owner intends to open-source the project and may accept optional donations. The owner selected MIT and GitHub private vulnerability reporting. Publication still needs approval.

## Starting work

- For the current development assignment, read [ULTRA.md](ULTRA.md). Check `git status --short --branch` and recent commits first. Respect existing changes. The latest user request takes precedence over these notes.
- [README.md](README.md) covers setup. See the [code map](docs/DEVELOPMENT.md), [recovery guide](docs/GUIDE.md#keep-and-recover-drafts) and [local release procedure](docs/RELEASE.md). [Delivery](docs/product/DELIVERY.md) records evidence and limits. [Roadmap](ROADMAP.md) and [validation](docs/product/VALIDATION.md) define the goals. Keep the delivery record current as milestones change.
- The project lead owns integration, scope, acceptance tests and local commits. When delegating, give each agent a distinct set of files. Keep shared editor commands and final verification under one owner. No prior chat or active agents are required.

## Product and engineering constraints

- Development and usability come first. Keep the public site, SEO, marketing, donation setup and launch on hold. Leave publishing, creating remotes, pushing, changing the license, spending and outreach to an explicit owner decision.
- Keep every design, page, PDF and backup free, without account gates or watermarks. Use original assets. Novorésumé is a reference for ease of use and Reactive Resume is a comparator. The project was built from scratch.
- Preserve Vite, plain TypeScript, static HTML and CSS, self-hosted fonts and on-demand browser PDF generation. Maintain the initial JavaScript budget of 50,000 gzip bytes. Keep resume data out of URLs, logs, analytics and remote services.
- Preserve IndexedDB v2 drafts, legacy migration, revision checks and portable JSON. Use isolated profiles with fictional data for tests. Leave personal profiles, downloads, site data and secrets alone. Keep the Phase 1 fixtures unchanged.
- Preserve selectable text and reading order across all 103 designs, both paper sizes and long resumes. Check hidden content, zoom, photos, unsupported scripts, cancel and undo. Keep every core command usable without a mouse.
- The development origin is `http://127.0.0.1:5173/`. Keep this host and port for draft continuity. Playwright uses 4180. Run suites sequentially. Use `tmp/` for local evidence and scratch work.

## Before reporting completion

Run targeted checks while iterating, then `npm run verify`. Review the diff, stage intentional changes, run `git diff --cached --check` and make focused local commits. Leave unrelated edits untouched. Record the actual results and any gaps. Distinguish browser emulation from physical devices and real applicant sessions.
