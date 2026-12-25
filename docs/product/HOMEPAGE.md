# ResumeSuper homepage · Design decisions and checklist

## Current decision · Keep the path to a first draft short

Keep **Templates**, **ResumeSuper AI** and **Resources** in the main navigation. Keep the language picker and **My documents** within reach. The compact menu groups the same links under **Get started** and **Help**. Preserve the original bookmark destinations, including [what’s free](http://127.0.0.1:5173/#free).

| Visitor’s question | What the homepage shows |
|---|---|
| Which design will I start with? | The featured sheet stays still until selected. A choice updates both start routes and the closing preview. The gallery keeps specialty filters under **By field**. |
| What is editing like? | The [16-second walkthrough](http://127.0.0.1:5173/#how-it-works) shows Jamie Lee choosing a design, writing on the page, previewing the resume and downloading a PDF. It plays once in view. Visitors can pause, resume or replay it. With reduced motion, it starts still and visitors can follow the steps without animation. |
| Can I start right away? | **Create my resume** opens blank setup at any point in the walkthrough. It uses Rail or the visitor’s selection at the top of the page. The walkthrough never enters text in a draft or downloads a file. |
| How can AI help? | The [read-only comparison](http://127.0.0.1:5173/#ai) highlights a different skill when the visitor switches jobs. Keep the prewritten example, separate-copy promise and daily allowance visible. **Tailor my resume** opens the real workflow. |
| Can I look around first? | Clicking or tapping one of eight [topics](http://127.0.0.1:5173/#tools) changes the example below and keeps the controls in place. Enter moves focus to the example heading. Visitors can return to the list, share a topic link or revisit examples through browser history. The FAQ, letter, download and storage information stay available without opening a topic. |
| Will I lose my work? | Keep the browser storage warning near the start controls. Include a backup link under **Resources**. The paired document preview offers the action for the page being viewed. |

See the [walkthrough checks](DELIVERY.md#homepage-walkthrough), [homepage checks](DELIVERY.md#shorter-bilingual-homepage) and [observation guide](VALIDATION.md#homepage-observation-guide).

### Earlier revision · Shared controls and ResumeSuper AI

The returning screen offered six actions around the storage note. Guide and Continue looked unrelated even though they shared a row. The filled create button pulled attention away from the document the visitor came back for. Keep the art, colors and type. Change which task gets the most emphasis.

| State | First action | Other routes |
|---|---|---|
| No saved draft | Create my resume | Import PDF or Word alongside it, followed by a prompt for Guide me |
| Saved draft | Continue editing | New resume alongside it, followed by equal links for import and guidance |
| Last draft moved to Trash | Create my resume | Restore the first-visit order and skip target. Check again on return to the page. |

The first button and first skip destination change together. Rail is the default for both the quick start and the guide. Rotation changes the sample only. An explicit choice sets the design for both routes and leaves existing documents alone. The storage note closes the group. A separate ResumeSuper AI invitation follows the practice tools. The navigation, illustrated tool index and **See how it works** open the same prewritten example. The invitation hides while the example is open. **Tailor my resume** stays available there for working on a separate copy.

The original [AI mark](../../public/intelligence.svg) uses two folds around a small star. Its teal, blue and violet connect the action in the navigation with the account, job and writing tools. The example shows how the same facts lead to different wording for two roles. Explain the prewritten example before offering a live tool. Keep review and consent explicit. See the [shared control guide](DESIGN.md#shared-styles) and [verification record](DELIVERY.md#shared-controls-and-resumesuper-ai).

- [x] Preserve the stacked pages, wordmark, colors and type. Use the same button variants, filters and keyboard states in the three surfaces.
- [x] Check the change in emphasis with no draft, one draft, several documents and the last draft in Trash. Check the two languages, phone widths and keyboard order.
- [x] Inspect the AI mark on a small toolbar and a large invitation. Check local practice and simulated account flows without a live request.
- [x] Correct the narrow dashboard sign-in row and reserve space for the longer Indonesian page count.
- [x] Load sample typefaces when a keyboard user focuses the practice area before scrolling. Keep them deferred at the top of the page.
- [x] Compare the nine widths and both languages in all three browser engines. Check the [desktop and phone comparisons](http://127.0.0.1:5173/tmp/system/review.html) and record the verification results.
- [ ] Observe whether returning visitors find import and new work, and whether people can predict when a live AI request will be made.

### Earlier revision · Content and layout at `8cb1a94`

The owner liked the visual style at `07185aa` and wanted new content with room to restructure the UI. The print studio study at `d0f45bb` changed too much of the identity. The revision at `8cb1a94` restores the familiar look and carries forward the parts of the study that make the product easier to understand. See the [verification record](DELIVERY.md#homepage-content-and-layout) and [applicant questions](VALIDATION.md#homepage-observation-guide).

The original page showed the product unusually well. Its biggest problem was the reading order. Someone reading from top to bottom passed demonstrations of every editing tool before reaching the detailed download terms. Each was useful in isolation. Together they gave a first-time visitor too many decisions before the most important questions were answered.

| Area | Decision at this revision | Reason |
|---|---|---|
| First screen | Keep the two-color wordmark, teal promise, DM Sans headings, Inter controls, soft waves, upright resume and two angled sheets. Remove the print study’s hand and pencil. | The three designs are useful controls. They also make the connection to the editor immediately recognizable. |
| Getting started | At this stage, group all six start and job links with the storage note. Add **How it works** to the navigation. The shared controls revision above changes that grouping. | State that PDF and Word are free without an account or watermark before visitors spend time writing. |
| Designs | Keep the colored preview cards, layout and profession filters, comparison, enlargement and grid. Explain the same-text comparison and blank start. | Seeing the same wording in two layouts helps visitors choose. Example details must stay out of personal work. |
| Practice | Follow the gallery with a three-step exercise about Jamie’s career fair. Edit one line and preview it. | A specific prompt illustrates the value of a writing suggestion and distinguishes practice from a real application. |
| Tool examples | Reuse the original illustrations as labeled links above one active example. Use eight columns on wide screens, four on tablets and two on phones. | Keep eight working examples within reach. Restore keyboard focus, direct links, browser history and practice state between choices. |
| Work samples and letter | Give each occupation one writing tip. Keep the matching resume and letter inside the blue envelope with a full-size preview. | Show how one applicant can adapt a document for a particular opening. |
| Price, storage and AI | Move the zero-cost receipt ahead of the shield. Include plain text and put file advice and transfer steps in disclosures. Keep the backup warning and AI limits visible. | Local editing and exports are free. Signing in for optional AI does not sync drafts. The practice demo sends no request. |
| FAQ and close | Answer the account question first. Keep the selected design in the closing stack, offer create and import again, and describe open source as a plan. | Answer remaining concerns where people are ready to start. Avoid promising a release or a license. |

### Revision checklist

- [x] Compare the opening, controls, illustrations and typography against the original at desktop and phone sizes. Keep existing editor, dashboard, file, draft and consent behavior.
- [x] Review the English and Indonesian text independently. Clarify how to compare designs and give the back portrait more space above the letter.
- [x] Capture every requested width in both languages across three engines. Keep full pages, sections, alternate tools and return states in the local viewer at `tmp/homepage/familiar.html`. The original captures and print study remain separate.
- [x] Create a fictional draft, return in both languages and reopen it. Check that personal details stay out of the homepage and no off-site requests occur.
- [x] Check the budget, deferred fonts, keyboard, focus after reload, motion preferences and wave behavior. Check color over gradients as well as flat backgrounds.
- [x] Record the sequential verification results and local implementation commit in [Delivery](DELIVERY.md#homepage-content-and-layout).
- [ ] Observe discovery of the examples, price comprehension, practice versus real editing and the small-screen style chooser with real applicants when sessions are authorized.

At `8cb1a94` the English default at 1440px was 7,393px tall, down from 12,426px. At 390px it was 8,681px, down from 15,481px. These figures describe the page geometry with reduced motion. The tradeoff is that a visitor must choose an example to see more than the initial design tool. On a short phone the style selector needs a scroll, and the sample documents still use English text in both languages. Browser checks cannot tell us how often visitors find these controls or whether they trust the free offer.

---

## Earlier exploration · Print studio

The following audit, choices and evidence describe the first implementation at `d0f45bb`. The revision above supersedes its visual direction. The research, three alternatives and historical checklist are retained to explain how we got here.

### What the visit should prove

Someone looking for a resume builder should be able to tell what they can make, see a design they would actually send, try an edit and understand the cost before giving us any information. A returning writer should reach the right draft without exposing it on the homepage.

I followed a first application in an isolated browser at the development origin. I opened a large template, chose Bold, used the first-job start, entered a fictional name, role and student film festival project, saw the saved state and came back through the brand. Continue editing reopened the work. The valuable part was how quickly a small real contribution became a presentable page. That encounter informed three decisions.

1. Lead with one of the actual layouts. Enlarge it in place and start with the same layout, free of example details.
2. Let a visitor change something small before committing. Keep the example and personal work clearly separated.
3. Say what "free" covers in terms of the file the applicant will send. Say where the draft lives and what could erase it.

Creative and art direction, senior UI design, brand identity, UX research and bilingual writing informed the initial review. Interaction and motion, frontend, mobile and accessibility specialists tested feasibility. One contributor owned gallery and industry files and another owned practice and AI examples. The lead owned the page structure, integration, shared interactions, acceptance and commits. Two further reviews challenged the rendered work independently. These are design judgments and observations in software. Applicant research is still open.

### What we learned from other sites

We examined the public pages linked below during this review. Team members compared desktop and phone compositions in Chrome, including the way an interactive scene was cut down or rearranged. For Resume.io, Teal and Canva we used the official page content available through web search and reading tools. Challenges limited direct browser inspection of those three. We make no mobile behavior claims for them. All artwork, templates, copy and components in the implementation come from this project.

| Reference | Useful observation | Decision for ResumeSuper |
|---|---|---|
| [Novorésumé](https://novoresume.com/) | Create and import are easy to distinguish. A centered phone opening puts the actions high, while proof competes with the paper. | Preserve the paired actions, with a separate prompt for guidance and an explicit return path. Give the remaining space to a real resume. |
| [Reactive Resume](https://rxresu.me/) | A large document anchors a split headline that recomposes on a phone. | Use a working page as the focal point. Give each line of our headline a distinct job. |
| [Kickresume](https://www.kickresume.com/en/) | Serif type carries a personal voice. The primary action and a multi-mode demonstration give the eye clear places to stop. Social proof takes space before the document. | Use contrast between interface and editorial type. Earn trust by showing an output and a price. |
| [Resume.io](https://resume.io/resume-templates) | File formats and free access need to be read together to tell what the visitor can take away. | State PDF, Word, account and watermark terms on the opening screen. List plain text, additional pages and copies on the receipt. |
| [Teal](https://www.tealhq.com/) | Related tasks around one job explain why an applicant might return. | Compare a job to a specific resume and show which copy changes. Avoid an unverified hiring score. |
| [Canva](https://www.canva.com/create/resumes/) | A large selection is more legible when the reader can think in styles, uses and simple steps. | Keep purpose and layout filters, same-content comparison and a short practice sequence. |
| [Linear](https://linear.app/) | Plausible work in the UI rewards closer inspection. | Give Jamie a specific task at a career fair. Make the line editable. |
| [Stripe](https://stripe.com/) | The phone composition removes competing details and protects the primary action. | Change the action geometry on the smallest screens. Keep an intentional crop of the paper and a full-size preview. |
| [Framer](https://www.framer.com/) | A recognizable canvas persists across variations. | Hold the sample writing steady when a visitor changes design. |
| [Notion](https://www.notion.com/) | A large headline yields to a recomposed product view at phone scale. | Give the mobile lesson its own reading order. Put a short sequence directly above the working sample. |
| [Webflow](https://webflow.com/) | Partial views of adjacent examples and task-oriented navigation help discovery. | Allow the next sheet to peek in on mobile. Provide real arrows, grid mode, direct links and a bypass for keyboard users. |
| [Paper](https://paper.design/) | One carefully styled record and playlist can carry an entire software demonstration. | Use one oversized, tangible subject. Keep the pencil on the paper and the writing legible. |
| [Superlist](https://www.superlist.com/) | Short task chapters sustain interest. Detailed desktop scenes can get too small on phones. | Rebuild controls and text at phone sizes. Use a selectable example instead of stacking every lesson. |

The patterns we declined were interchangeable headline claims, undifferentiated feature tiles, social-proof strips without a source, a permanently moving background and miniaturized screenshots standing in for use. None answers the anxious question an applicant has just before download.

### Three directions considered before implementation

**Print studio.** A warm sheet, tightly set ink headline and an italic cobalt answer to the price question. A halftone hand draws on a real layout. The same yellow reappears on the practice line, behind a field example and at the closing invitation. A paper receipt settles the price question.

**Live desk.** Open straight into a monochrome working editor. The visitor edits one line in a page-sized demo, then sees the preview update and the file choices appear alongside. A short column of annotated actions doubles as navigation. Strong demonstration, but a visitor might put personal details into a disposable practice session. It also gives the price promise less space.

**Type specimen.** A centered, oversize typographic poster over a panoramic run of five different designs. Visitors discover styles through a visual index, with a large document viewer and a small editorial caption for each selection. The range is compelling. On a phone the range collapses to one crop and the starting design becomes ambiguous.

The table records relative judgments before selection. Strong means a direct fit. Mixed means the design depends on extra explanation or adaptation.

| Criterion | Print studio | Live desk | Type specimen |
|---|---|---|---|
| Brand recognition | Strong, repeatable hand and underline | Mixed, familiar productivity UI | Strong, typographic campaign |
| Clarity | Strong, one claim beside one output | Mixed, practice and personal editing compete | Mixed, five competing starts |
| Originality | Strong, physical print treatment tied to writing | Mixed, editor-first product tour | Strong, catalog as poster |
| Usability | Strong, simple entry and full preview | Strong for hands-on learners | Mixed, phone cropping and navigation |
| Trust | Strong, specific free terms before starting | Mixed, disposable example resembles a saved draft | Mixed, pricing and storage come later |
| Emotional appeal | Strong, personal and optimistic | Mixed, practical and restrained | Strong, expressive visual range |
| Feasibility | Strong, local type, one new image and existing examples | Mixed, more focus, state and loading work | Mixed, multiple large previews to deliver |

**Decision.** Choose the print studio. The hand only earns its place if the visitor can take over. The real design changes, the page enlarges, the highlighted line accepts an edit and the original application remains untouched. Use the useful part of the live desk for the practice lesson and the useful part of the specimen direction for the gallery. Keep the established logo and product controls. An identity replacement would have created a mismatch at the editor boundary.

### Audit and decisions by section

The old page was functional, specific and unusually generous with demonstrations. It repeated the same visual weight too often. At 1440px wide, the price section began 10,364px down a 12,426px page. At 390px it began 13,001px down a 15,481px page. A visitor got a short free claim early but had to travel a long way for the details. Height figures are CSS pixels in isolated English Chrome captures with reduced motion and the default gallery, measured at the local development origin. They are not completion or conversion measurements.

| Area | Friction on the previous page | Decision in the new page |
|---|---|---|
| Logo and navigation | A credible mark competed with a busy row, overlapping feature paths and multiple tinted surfaces. | Keep the original mark, two-tone wordmark and My documents. Use a fine rule, one outline and a shorter top level. Put PDF text order and tailoring under Features. Preserve Help, direct anchors and language selection. |
| First screen and language | The generic promise and cool background could have belonged to nearly any builder. A stack of partly obscured sheets diluted the selected one. | “Your resume. Really free.” and “Buat CV Anda. Gratis sepenuhnya.” place the document first. The supporting sentence names 82 designs, direct editing and unrestricted PDF and Word export. Adjust Indonesian italic sizing independently. |
| Create, import, guidance and return | Too many paths looked equally urgent, including an AI shortcut. | One solid start, one outlined import. Keep guidance and storage beside them. Show Continue editing only when saved work exists. Keep tailoring and AI accessible by menu, examples and existing links. |
| Illustration and motion | Scroll-linked waves and repeated floating elements required motion without clarifying an action. | Remove the waves. Pair one [original hand](../../ASSETS.md#writing-hand-in-the-earlier-homepage-study) with a CSS halftone disk, independent SVG stroke and the existing rendered page. The magnifier opens the full design. A manual selection pauses rotation. Keyboard focus, visibility, hover and reduced motion govern automatic changes. |
| Gallery | The containers and controls competed with the thing being chosen. | Let the paper dominate. Put title, purpose and Use below. Keep all 82 layouts, the one-row and grid modes, the field index, comparison, zoom, keyboard skip and studio route. |
| Practice | A long explanation and the sample looked equally important. | Separate the practice page on deep ink. Number three actions, highlight one editable sentence and show a local preview. Keep a blank start with the chosen style. Do not carry fictional content or practice typing into it. |
| Feature explanations | Eight illustrated shortcuts were followed by the same topics in a long sequence. | More tools opens one of eight examples at a time. Keep actual links, old fragments, state across switches, browser history and focused headings. The first control after a reloaded heading belongs to that example. |
| Writing, fit, review and files | Valuable line edits and text-order comparisons were easy to miss in a continuous tour. | Show the effect on the same work. Keep layout choices, a more specific example, page-fit change, duplicate removal and PDF reading-order comparison independently accessible. Avoid guarantees about employer software. |
| Copies, matching and AI | The distinction between a local demonstration and a signed-in request needed to be obvious. | Keep the original beside its tailored copy. Compare a specific role with the applicant’s words. Label the AI example as prewritten and editable. It sends no request and consumes no credit. State the real account and credit limits, shared budget and consent boundary. |
| Industries | Many subjects competed at once, with a small document to inspect. | Index nine choices beside a large yellow-backed example and a short writing tip. On a phone use a selector and directional controls. Keep preview, comparison and the intended profession on entry. |
| Cover letters | The matching set was far from the main design decision. | Give both pieces of paper breathing room in an envelope on a warm surface. Keep the pair preview and direct collection entry. |
| Pricing and trust | The useful zero-cost receipt came late. Format guidance and transfer steps extended the scroll. | Keep an itemized, circled $0 or Rp0. Locate the AI exception in the main explanation. Keep the storage warning visible. Expand file advice and private transfer steps on request. |
| FAQ | Repeated explanations interrupted the way to a new start. | Keep ten answers with native disclosures, five initially on compact screens. Include recovery, switching devices and download choices. |
| Final action and footer | Closing controls had little visual relation to the first screen. | Repeat the selected sheet and opening yellow with create and import. Finish with navy navigation, recovery, credits and the honest planned open-source status. No license or publication claim. |
| Mobile | The tour grew to over 15,000px and scaled-down pages were hard to inspect. | Center the phone opening, stack actions below 370px, retain large touch surfaces, show a neighboring template, reflow tools to two columns, move guidance next to examples and allow full-page inspection. |

### Review record and checklist

- [x] Read the product brief, handoff, design and refinement guides, usability audit, delivery record, roadmap and validation protocol. Inspect a fresh and a returning session with fictional data.
- [x] Capture before views, including every section and the design dialog, blank setup, editor and returning view. Keep this evidence local in the ignored `tmp/homepage/` directory.
- [x] Review public references, evaluate three alternatives and select one direction. Use the existing self-hosted type collection and keep new art separate from the editable samples.
- [x] Review all three hero styles. Correct the hand and stroke that covered lower copy on the longer layouts, the detached tablet cuff and an envelope crop near the portrait. Repeat the independent visual review.
- [x] Check the bilingual desktop and mobile layouts at 320, 375, 390, 430, 768, 1024, 1280, 1440 and 1920 CSS pixels in Chrome, Firefox and WebKit. Capture first screens and full pages in all 54 combinations. Capture individual sections and practice states in both languages at 1440 and 390 in Chrome.
- [x] Check focus, skip links, menu dismissal, heading navigation, browser Back and Forward, per-example state, legible color combinations, high-contrast selection cues, keyboard and touch alternatives, and reduced motion. Correct focus after a fragment reload. Use Option-Tab for button navigation in macOS WebKit.
- [x] Check loading order with delayed scripts, styles and fonts. Bring first-screen styles forward, reserve gallery space and restore the saved language in the static opening before the deferred module. Count the inline script in the budget.
- [x] Keep production entry points, home-only draft detection, no account requirement for local work, AI consent and existing data contracts intact. No analytics or new remote assets.
- [x] Run the project checks sequentially and record the results, including the WebKit timeout and complete rerun, in [Delivery](DELIVERY.md#homepage-design-review). Review the staged changes and commit the implementation and documentation locally.
- [ ] During a separately authorized pilot, test the first five seconds, tool discovery, price comprehension, practice versus personal work, accessibility with assistive technology, keyboard and real phone behavior. See the [protocol](VALIDATION.md#homepage-observation-guide).

### Evidence and remaining judgment

The local comparison viewer at `tmp/homepage/comparison.html` pairs 21 views at both desktop and phone size. It also includes a browser gallery with both languages, the three opening styles, practice preview and returning state. A browser check successfully opened all 208 distinct captures in the viewer and confirmed the controls fit at 320px. Screenshots are local working evidence and are intentionally excluded from Git. The permanent record is this document, the delivery measurements, the implementation and the browser tests.

The default English page now occupies 6,968px at 1440 and 8,196px at 390. A shorter page trades some passive discovery for choice. The hand still sits close to the graduation date on the Bold example at desktop size. The full preview is unobstructed. The Features menu still carries many links. On a short phone, the control to switch styles sits below the first fold and detailed proofreading still depends on enlargement. The gallery and industry sample documents stay in English even when the controls are Indonesian. The price and the backup warning are explicit, but only actual applicants can tell us whether they trust them. No adoption, satisfaction or conversion claim follows from these screenshots.
