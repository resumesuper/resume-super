# Visual assets

The identity mark in `public/mark.svg` is original. The local homepage uses CSS gradients and original inline SVG drawings for its template controls and illustrations. The envelope, folded pocket, paper plane, highlighted examples and page transitions are local HTML, CSS and SVG. Each full-page preview comes from the editor with fictional content. The fictional example portrait in `public/sample.jpg` was created with the built-in image generation tool. The output was converted to a 360-pixel JPEG for the editor.

## Portrait prompt

A single photorealistic square 1:1, high-quality natural professional headshot for a fictional senior product designer’s resume. A friendly woman about 32, medium lightly tanned skin, brown eyes, dark chestnut wavy shoulder length hair parted slightly off-center, genuine confident warm smile showing teeth, wearing a simple charcoal navy crewneck, tiny gold stud earrings. Front-facing looking directly into the lens, shoulders slightly turned. Head and upper shoulders only, top of hair fully in frame with a little headroom, face centered, whole head occupies roughly 72% of height. Softly lit by diffused daylight from left against a plain warm light dove-gray studio backdrop, editorial portrait photography, subtle skin texture, sharp eyes, believable natural hair. Neutral elegant understated professional look. This is a real-looking individual portrait, not a graphic. No border, no layout, no circle, no objects, no text.

The [folder and paper plane](public/desk.svg) and [twelve anonymous layout illustrations](public/layouts/) are original, local vector artwork. The layout illustrations show structure with shapes. They contain no names, photos or contact information. Use them in setup, design controls and the dashboard. The fictional gallery previews are reserved for the homepage.

## Bundled assets

Inter, Source Serif 4, DM Sans and Lora are self-hosted via Fontsource. The browser requests only the faces used on the page. The PDF exporter embeds subsets of local regular and italic faces at the selected weights. The twelve WebP resume previews and one matching letter in `public/previews/` are captured from the local editor using fictional data by `scripts/previews.mjs`. The interface, contacts and optional section icons use Lucide. Distribution notices are included in `public/third-party-notices.txt`.

## Document tools

PDF.js and its local worker read PDF text. The Word importer uses fflate to read the document body. The docx package creates editable Word documents using fflate and Nano ID. Their package notices are included in the static build. The editor fetches these tools on demand.
