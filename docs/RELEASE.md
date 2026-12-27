# Preparing a local release

Source CI checks builds and packaging without publishing. The [separate Pages workflow](LAUNCH.md) is an inactive template in this repository. The repository and Worker have separate dependency trees. Only the standalone editor goes in the static ZIP.

## Review the candidate

1. Read the [changelog](../CHANGELOG.md), [license](../LICENSE) and [asset record](../ASSETS.md). Review embedded code, fonts, generated illustrations and dependency changes. Confirm that the project version in `package.json` matches the intended candidate.
2. Use a clean Git checkout and the Node versions in the two version files. Follow [the contributing guide](../CONTRIBUTING.md#set-up) to install dependencies and browsers. Run `npm run check:notices`, `npm run measure` and `npm run verify` in sequence. Port 4180 must be free. The browser tests include an English desktop and emulated Indonesian phone round trip using the standalone build.
3. After the browser suites finish, run `npm run check:pages` and follow the [offline Worker checks](../backend/README.md#verify-locally), including `npm run test:browser`, `npm run check:production` and `npm run test:pages` from `backend/`. The site test build from step 2 must still be present. Never provide a real account or a live AI binding to CI.
4. Follow the [Docker check](SELF-HOSTING.md#try-it-locally-with-docker-compose). Review [the release checklist](product/VALIDATION.md#go-or-hold) and record evidence, including anything outstanding, in [delivery](product/DELIVERY.md).
5. Inspect staged changes, run `git diff --cached --check` and commit the intended files locally. Review author and committer metadata as well as file contents. Scan the history you intend to distribute, including merged commits. With Gitleaks 8 installed, run `gitleaks git --redact --log-opts="--all --full-history -m" .`. Keep findings private. A clean automated scan cannot establish that every file is suitable for publication.

## Package and inspect

From the repository root, run

```sh
npm run release:local
```

The [packager](../scripts/package-release.mjs) requires Git, npm and installed root dependencies. It reads the committed tree, installs locked dependencies in a temporary directory and builds from that copy. Untracked and ignored workspace files stay out. Review any new intentional files before packaging. The script prints the output directory under `tmp/releases/`.

| File | Contents |
| --- | --- |
| `resumesuper-VERSION-source.zip` | Tracked source files in one directory, without Git history, installed dependencies or the built site |
| `resumesuper-VERSION-static.zip` | Standalone site at the ZIP root, including three entry pages, self-hosted assets, the project license and third-party notices |
| `SHA256SUMS` | Checksums for the two archives in this build |

For the separate [Pages launch](LAUNCH.md), `npm run prepare:pages` creates a second directory ending in `-pages`. It contains the same two ZIPs, plus `-pages-ai.zip` and `-pages-local.zip` for inspecting the two hosted builds and `-pages-repository.zip` for initializing the site repository. Its checksums cover all five files. Only the four files in the repository archive belong in the site repository. Neither static build needs a credential. Never serve the source archive or repository directory as the website.

In the chosen directory, run `shasum -a 256 -c SHA256SUMS` on macOS or `sha256sum -c SHA256SUMS` on Linux. Unpack each ZIP into a separate empty directory. Check the source instructions from the extracted project root and serve the static files over loopback as described in [self-hosting](SELF-HOSTING.md). Inspect the extracted files for private material as well. Keep each checksum file with the exact archives it describes.

## Before going public

- Confirm approval for publication and the repository destination. Check the [MIT license](../LICENSE), third-party notices and complete Git history, including author metadata.
- At repository setup, [enable private vulnerability reporting](https://docs.github.com/en/code-security/security-advisories/working-with-repository-security-advisories/configuring-private-vulnerability-reporting-for-a-repository) and verify the reporting route described in [SECURITY.md](../SECURITY.md). Confirm that maintainers receive notifications.
- Confirm repository permissions, review the first hosted CI run and verify the issue forms. Verify the Pages homepage links to source, license and privacy in both languages. Update the changelog when the release is tagged.
- Treat hosting, donations, external announcements and running a public AI service as separate decisions. Repository availability does not require any of them.
