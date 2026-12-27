# Changelog

## Unreleased · 0.1.0 candidate

Initial standalone release in preparation. No release tag has been published.

- Write directly on a resume or cover letter in English or Indonesian. Begin with a blank page, guided interview, profession outline or reviewed PDF and DOCX import.
- Choose among 103 layouts and two paper sizes. Export a designed or single-column PDF, editable Word file or plain text.
- Keep drafts on the device. Tailor a separate copy, recover earlier versions and move work with editable backups.
- Run the static site with Node or Docker Compose. The standard build needs no backend.
- Prepare a separate [GitHub Pages site](docs/LAUNCH.md) with an optional Cloudflare Worker, Google sign-in for AI and a fallback without AI.
- Include the MIT license and third-party notices with the static build.

### Compatibility

Keep your existing address to access previous drafts. The IndexedDB v2 store, legacy migration and JSON backup format remain in use. Older versions may reject newer styles, images or template IDs. Back up work before switching versions. See [recovery notes](docs/GUIDE.md#keep-and-recover-drafts) and [tested limits](docs/product/DELIVERY.md).
