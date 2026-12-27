# ResumeSuper

Write a resume directly on the page, check the exported text and make a separate copy for your next application. ResumeSuper runs in your browser. All 103 designs, cover letters and downloads are free, with no account, watermark or page limit.

[Open ResumeSuper](https://resumesuper.github.io/) · [Run locally](#run-the-editor) · [Self-host](docs/SELF-HOSTING.md) · [User guide](docs/GUIDE.md) · [Privacy](PRIVACY.md) · [Contribute](CONTRIBUTING.md) · [MIT license](LICENSE)

![ResumeSuper editing a fictional product designer’s resume, with section controls and a PDF download button](docs/images/editor.png)

## Run the editor

With Node.js and npm installed, open a terminal in the project root. The [version file](.nvmrc) pins Node 22.17.0.

```sh
npm ci
npm run dev
```

Open [ResumeSuper](http://127.0.0.1:5173/) or [try the editable example](http://127.0.0.1:5173/editor/?example=1). Choose **Start yours** for a clean draft. No environment file, API key or database setup is needed.

**Prefer Docker?** Run `docker compose up --build` and open [127.0.0.1:8080](http://127.0.0.1:8080/). For a static server, run `npm run build` and serve the contents of `dist/` at the site root. Follow the [hosting guide](docs/SELF-HOSTING.md) to preserve direct links.

**Keep your work safe.** Drafts belong to the current browser profile and address. Switching ports, browsers or devices gives you a separate library. Before moving or clearing site data, [download an editable backup](docs/GUIDE.md#keep-and-recover-drafts). The backup can contain hidden text and photos. Send employers only the finished document.

## One resume, six layouts

These previews use the same fictional application. Select an image for a closer look.

| Rail | Bloom | Kyoto |
| :---: | :---: | :---: |
| [![Rail preview](public/previews/compare/rail.webp)](public/previews/compare/rail.webp) | [![Bloom preview](public/previews/compare/bloom.webp)](public/previews/compare/bloom.webp) | [![Kyoto preview](public/previews/compare/kyoto.webp)](public/previews/compare/kyoto.webp) |
| **Gantry** | **Atelier** | **Frame** |
| [![Gantry preview](public/previews/compare/gantry.webp)](public/previews/compare/gantry.webp) | [![Atelier preview](public/previews/compare/atelier.webp)](public/previews/compare/atelier.webp) | [![Frame preview](public/previews/compare/frame.webp)](public/previews/compare/frame.webp) |

## Make a first application

1. **Start with what you have.** Choose a blank page, answer guided questions or import PDF or DOCX text. Check imported fields before saving. The interface supports English and Indonesian.
2. **Choose a layout.** Explore [nine specialist collections](docs/GUIDE.md#choose-a-format-for-your-work) or start from 63 profession outlines. Edit sections, typography and spacing on A4 or US Letter.
3. **Check the result.** Preview your resume and cover letter. Download the chosen design or a single-column PDF with selectable text. Word and plain text exports are available too. Use browser print for unsupported characters. Word can reflow, and PDF reading order can vary by reader.
4. **Tailor a copy.** Compare a pasted posting locally, choose relevant examples and keep your original intact. Use version history or Trash to recover edits.

The standalone app has no analytics. The hosted site collects [aggregate usage counts](PRIVACY.md#hosted-usage-counts) with a [browser opt-out](https://resumesuper.github.io/#counts). Loading a public job link contacts that board after confirmation. The standard build keeps AI off. The [dedicated GitHub Pages build](docs/LAUNCH.md) can offer optional Google sign-in and Cloudflare AI. Only use AI with text you choose to share. See [what stays on your device](PRIVACY.md).

## Verify changes

```sh
npx playwright install chromium firefox webkit
npm run check:notices
npm run verify
```

Leave port 4180 free. The [development guide](docs/DEVELOPMENT.md) maps the code, test builds and performance checks. Use [fictional data in reports](CONTRIBUTING.md) and follow the [security policy](SECURITY.md) for sensitive issues.

[Changelog](CHANGELOG.md) · [Roadmap](ROADMAP.md) · [Test evidence and limitations](docs/product/DELIVERY.md) · [Asset credits](ASSETS.md)

## License

ResumeSuper’s original code, documentation and artwork use the [MIT license](LICENSE). Fonts, icons and libraries retain their [own licenses](public/third-party-notices.txt).
