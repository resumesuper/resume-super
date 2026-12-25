# Assets and third-party credits

The [ResumeSuper AI mark](public/intelligence.svg) is an original, hand-coded SVG. Two folded shapes echo the S in ResumeSuper and leave room for a small four-point star. Both application shells reference this local file. The [shared stylesheet](src/system.css) defines the matching colors for AI controls and credit indicators. The mark is only for the interface and never appears on a resume or letter.

The identity mark in `public/mark.svg` is original. The local homepage uses CSS gradients and original inline SVG drawings for its template controls and illustrations. The envelope, folded pocket, paper plane, highlighted examples and page transitions are local HTML, CSS and SVG. Each full-page preview comes from the editor with fictional content. The fictional example portrait in `public/sample.jpg` was created with the built-in image generation tool. The output was converted to a 360-pixel JPEG for the editor.

## Portrait prompt

A single photorealistic square 1:1, high-quality natural professional headshot for a fictional senior product designer’s resume. A friendly woman about 32, medium lightly tanned skin, brown eyes, dark chestnut wavy shoulder length hair parted slightly off-center, genuine confident warm smile showing teeth, wearing a simple charcoal navy crewneck, tiny gold stud earrings. Front-facing looking directly into the lens, shoulders slightly turned. Head and upper shoulders only, top of hair fully in frame with a little headroom, face centered, whole head occupies roughly 72% of height. Softly lit by diffused daylight from left against a plain warm light dove-gray studio backdrop, editorial portrait photography, subtle skin texture, sharp eyes, believable natural hair. Neutral elegant understated professional look. This is a real-looking individual portrait, not a graphic. No border, no layout, no circle, no objects, no text.

The [folder and paper plane](public/desk.svg) and [layout guides](public/layouts/) are original local vector artwork. The guides show instructional text and section headings for each of 103 designs in English and Indonesian, for resumes and letters. They contain no personal details. With the development server running, `node scripts/layout-guides.mjs` rebuilds the first 40 designs and `node scripts/specialty-guides.mjs` rebuilds the remaining 63. The [generator](scripts/layout-guides.mjs) measures line widths, type sizes and positions in the editor at its default A4 dimensions. Static images use fallback fonts constrained to those widths.

The [homepage gallery](public/previews/) uses separate one-page examples. The 28 examples added after the first twelve live in [the collection script](scripts/collection-examples.mjs), outside the application. The [preview script](scripts/previews.mjs) uses an isolated local browser and checks for a single rendered page before writing the images.

The [comparison images](public/previews/compare/) show the same fictional designer, Sofia Park, in all 103 templates. The script uses her Canvas example with Tools and Languages as the two additional sections so it fits every single-page rendering. Run `npm run previews -- --compare` with the development server on port 5173. Only opening comparison requests these files.

## Distribution

The [MIT license](LICENSE) covers ResumeSuper’s original code, documentation and artwork. Third-party materials retain their own terms. The static build carries the project license in `LICENSE.txt` and [dependency notices](public/third-party-notices.txt) in `third-party-notices.txt`. The [editor screenshot](docs/images/editor.png) is a capture of the built-in fictional example. The README gallery uses existing previews.

Run `npm run check:notices` after `npm ci` to compare the installed browser dependencies with the notice file. Review new dependencies, embedded code and artwork manually too. The check excludes development, type-only and optional platform packages. The Worker has a [separate dependency tree](backend/package-lock.json) and is absent from the static site.

## Bundled assets

Inter, Source Serif 4, DM Sans and Lora are self-hosted via Fontsource. The browser requests only the faces used on the page. The PDF exporter embeds subsets of local regular and italic faces at the selected weights. The interface, contacts and optional section icons use Lucide. Distribution notices are included in `public/third-party-notices.txt`.

## Document tools

The PDF exporter uses pdf-lib and [@pdf-lib/fontkit](https://github.com/Hopding/fontkit). The fontkit fork declares MIT in its manifest and describes its [upstream](https://github.com/foliojs/fontkit/blob/master/LICENSE) in its README. The 1.1.1 npm archive omits a separate license file. We include the upstream MIT notice, fork credit and notices carried in the browser module. The pako entry includes the [separate zlib notice](https://github.com/nodeca/pako/blob/1.0.11/lib/zlib/deflate.js).

PDF.js and its local worker read PDF text. The Word importer uses fflate to read the document body. The docx package creates editable Word documents using fflate and Nano ID. Their package notices are included in the static build. The editor fetches these tools on demand.


## Creative Collection

[Original illustrations](src/creative-art.ts) accompany nine of the original Creative Collection layouts. Muse uses typography for its masthead. The build includes these drawings as inert templates on the document pages. The browser reuses them for the live page and personal previews. The [PDF renderer](src/pdf.ts) embeds the artwork separately from the selectable text. [Layout styles](src/creative.css) define each composition.

The two fictional Canvas Pro project covers are drawn by the [preview script](scripts/previews.mjs) solely for the gallery. A personal thumbnail comes from a local file chosen by its author.

## Specialized collections

The nine collection icons are [original inline SVGs](src/home/specialties.ts). The [editorial and portfolio](src/editions/press-art.ts), [academic and executive](src/editions/study-art.ts) and [international and entertainment](src/editions/stage-art.ts) modules contain the original document illustrations. The [engineering](src/editions/engineering-art.ts), [community](src/editions/community-art.ts) and [craft and trades](src/editions/craft-art.ts) drawings include a survey profile, a quilt and a dress pattern. The SVGs use local paths and shapes.

The matching fictional examples live in [press](scripts/press-examples.mjs), [study](scripts/study-examples.mjs), [stage](scripts/stage-examples.mjs), [engineering](scripts/engineering-examples.mjs), [community](scripts/community-examples.mjs) and [craft](scripts/craft-examples.mjs). The press examples include original miniature project covers. These scripts run during local generation. Their example entries are never inserted into new drafts. The guide and preview generators also accept individual design IDs to refresh just those files.

## Writing hand in the earlier homepage study

The first homepage study at `d0f45bb` included `public/writing-hand.webp`. The isolated illustration came from the built-in image generation tool. The transparent source was reduced locally to a 720 × 480 WebP (102,896 bytes). The preview, blue pen stroke, halftone disk and yellow mark were separate elements. The [current homepage](docs/product/HOMEPAGE.md) uses the original stack of resumes and omits this file.

### Generation prompt

Use case: illustration-story. Asset type: original isolated transparent spot illustration for a premium independent print-studio website. A single right hand holding a long golden yellow sharpened pencil in a natural, anatomically accurate WRITING grip, pencil tip pointing diagonally towards the lower LEFT. View from above as if this is the viewer's own hand. The graphite point is near the lower left, the eraser near top right. The wrist enters from and is abruptly cropped by the RIGHT edge of the canvas. A short glimpse of dark blue ribbed sweater cuff. Entire pencil visible from graphite tip to pink eraser, no other objects. Composition tightly framed landscape, very little padding. The hand and sleeve are entirely DUOTONE, saturated vivid ultramarine/cobalt ink and solid opaque warm ivory highlights. The hand is a cut-out of an authentic mid-century printed black and white editorial photograph recolored in vivid cobalt blue ink, with a bold coarse visible halftone dot screen and rich inky blue shadows, sophisticated vintage photocopy collage art direction. The pencil is colored bright golden yellow, cedar wood at tip, dark lead, pink eraser and silver ferrule. Chic, human, tactile and punchy. Clear silhouette. Transparent alpha background around the silhouette. No sheet of paper, no marks or scribbles, no white outline, no drop shadow, no other elements. No writing on pencil, no text or logo.
