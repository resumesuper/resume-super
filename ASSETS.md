# Assets and third-party credits

## Original artwork and examples

The [ResumeSuper mark](public/mark.svg), [AI mark](public/intelligence.svg), [folder and paper plane](public/desk.svg) and homepage illustrations are original SVG and CSS artwork. The AI mark appears only in the interface.

The [sample portrait](public/sample.jpg) is an AI-generated image of a fictional person, converted to a 360-pixel JPEG. The [editor screenshot](docs/images/editor.png) shows the built-in [fictional example](src/model.ts). The README compares six designs using the same fictional resume. New personal drafts start without the sample text or photo.

The browser reuses the [creative artwork](src/creative-art.ts) for the page and preview. The [PDF renderer](src/pdf.ts) draws it separately from selectable text. The nine [collection icons](src/home/specialties.ts) and [specialist illustrations](src/editions/) are original SVG artwork. The [preview generator](scripts/previews.mjs) and [portfolio examples](scripts/press-examples.mjs) supply fictional project covers for the gallery.

## Regenerate previews

Run `npm ci`, install Chromium as described in [Contributing](CONTRIBUTING.md#set-up), then start `npm run dev`. Leave the server running on port 5173. In another terminal at the project root, rebuild only the designs you changed.

| Output | Example command |
| --- | --- |
| [Gallery](public/previews/) with a fictional example for each design | `npm run previews -- rail studio letter` |
| [Comparison](public/previews/compare/) with Sofia Park’s resume in each layout | `npm run previews -- --compare rail studio` |
| [Neutral guides](public/layouts/) for the first 40 designs | `node scripts/layout-guides.mjs rail` |
| Neutral guides for the 63 specialist designs | `node scripts/specialty-guides.mjs atelier` |

Omit the design IDs to regenerate the entire group. The [guide generator](scripts/layout-guides.mjs) measures a default A4 page for resumes and letters in both languages. The gallery generator checks that each example fits a single page. Inspect the results and review the changed files before committing.

The gallery examples live in the preview generator and the [collection](scripts/collection-examples.mjs), [press](scripts/press-examples.mjs), [study](scripts/study-examples.mjs), [stage](scripts/stage-examples.mjs), [engineering](scripts/engineering-examples.mjs), [community](scripts/community-examples.mjs) and [craft](scripts/craft-examples.mjs) data files. Use fictional details and reserved example domains. Leave [the original Phase 1 PDF](output/pdf/resume-super-sample.pdf) and migration fixtures unchanged.

## Distribution

The [MIT license](LICENSE) covers ResumeSuper’s original code, documentation and artwork. Third-party materials retain their own terms. The static build includes `LICENSE.txt` and [third-party-notices.txt](public/third-party-notices.txt).

Run `npm run check:notices` after `npm ci` to compare the installed browser dependencies with the notice file. Review embedded code, new dependencies and artwork manually too. The check excludes development, type-only and optional platform packages. The [Worker dependencies](backend/package-lock.json) stay out of the static site.

## Fonts, icons and document tools

- Fontsource provides the self-hosted Inter, Source Serif 4, DM Sans and Lora faces. The PDF exporter embeds subsets of local regular and italic fonts. The interface, contacts and optional section icons use Lucide.
- The PDF exporter uses pdf-lib and [@pdf-lib/fontkit](https://github.com/Hopding/fontkit). The fork declares MIT but its 1.1.1 npm archive omits a separate license file. The notices include the [upstream MIT notice](https://github.com/foliojs/fontkit/blob/master/LICENSE), fork credit and notices carried in the browser module. The pako entry includes the [separate zlib notice](https://github.com/nodeca/pako/blob/1.0.11/lib/zlib/deflate.js).
- PDF.js and its local worker read PDF text. The Word importer uses fflate. The docx package creates editable Word documents using fflate and Nano ID. The editor loads document tools on demand.
