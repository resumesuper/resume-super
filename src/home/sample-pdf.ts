import fontkit from '@pdf-lib/fontkit'
import {
  clip,
  drawEllipsePath,
  endPath,
  PageSizes,
  PDFDocument,
  type PDFFont,
  popGraphicsState,
  pushGraphicsState,
  rgb,
} from 'pdf-lib'
import regular from '@fontsource/inter/files/inter-latin-400-normal.woff?url'
import bold from '@fontsource/inter/files/inter-latin-700-normal.woff?url'

async function asset(url: string) {
  const response = await fetch(url)
  if (!response.ok) throw new Error('Sample asset unavailable')
  return response.arrayBuffer()
}

// The practice field is one bullet. Reflow at paper width, independent of
// phone size or zoom. A single long word must fit inside the margin, too.
function wrap(line: string, font: PDFFont, size: number, width: number) {
  let text = line.normalize('NFC').trim().replace(/\s+/g, ' ')
  const chars = new Set(font.getCharacterSet())
  if ([...text].some((c) => !chars.has(c.codePointAt(0)!))) throw new Error('Browser font fallback required')
  const rows: string[] = []
  while (text) {
    let end = 1
    while (end < text.length && font.widthOfTextAtSize(text.slice(0, end + 1), size) <= width) end++
    const breakAt = text.lastIndexOf(' ', end)
    if (end < text.length && breakAt > 0) end = breakAt
    rows.push(text.slice(0, end))
    text = text.slice(end).trimStart()
  }
  return rows
}

// Draw the short example directly in reading order. No editor session,
// saved profile, practice controls or editing hints belong in this PDF.
export async function downloadSample(paper: HTMLElement) {
  const field = (key: string) => paper.querySelector('[data-demo-' + key + ']')!.textContent!
  const bullet = paper.querySelector<HTMLTextAreaElement>('[data-demo-line]')!.value
  const graduate = paper.dataset.template === 'graduate'
  const studio = paper.dataset.template === 'studio'
  const pdf = await PDFDocument.create()
  pdf.registerFontkit(fontkit)
  pdf.setTitle('ResumeSuper Example')
  pdf.setCreator('ResumeSuper')
  const face = async (url: string) =>
    pdf.embedFont(await asset(url), {
      subset: true,
      features: { liga: false, calt: false },
    })
  const [body, strong, portrait] = await Promise.all([
    face(regular),
    face(bold),
    asset('/sample.jpg').then((bytes) => pdf.embedJpg(bytes)),
  ])
  const page = pdf.addPage(PageSizes.A4)
  const left = 52
  const right = page.getWidth() - left
  const center = page.getWidth() / 2
  const navy = rgb(22 / 255, 36 / 255, 59 / 255)
  const ink = rgb(67 / 255, 79 / 255, 102 / 255)
  const blue = rgb(44 / 255, 88 / 255, 199 / 255)
  const rule = rgb(212 / 255, 219 / 255, 237 / 255)
  function label(key: string, x: number, y: number, size: number, font = body, color = ink, align = 0) {
    const text = field(key)
    page.drawText(text, { x: x - align * font.widthOfTextAtSize(text, size), y, size, font, color })
  }
  function heading(key: string, y: number) {
    if (studio || graduate) {
      const bar = studio ? { y: y + 5, width: 28, height: 3 } : { y: y - 4, width: 3, height: 21 }
      page.drawRectangle({ x: left, ...bar, color: blue })
      label(key, left + bar.width + 12, y, 18, strong, navy)
    } else {
      const text = field(key).toUpperCase()
      page.drawText(text, { x: left, y, font: strong, size: 14, color: blue })
      const start = left + strong.widthOfTextAtSize(text, 14) + 14
      page.drawRectangle({ x: start, y: y + 5, width: right - start, height: 1, color: rule })
    }
  }
  const photoX = graduate ? center : studio ? left + 36 : right - 36
  const photoY = page.getHeight() - 90
  if (studio)
    page.drawRectangle({
      x: left - 16,
      y: photoY - 99,
      width: right - left + 32,
      height: 153,
      color: rgb(237 / 255, 242 / 255, 252 / 255),
    })
  page.pushOperators(
    pushGraphicsState(),
    ...drawEllipsePath({ x: photoX, y: photoY, xScale: 36, yScale: 36 }),
    clip(),
    endPath(),
  )
  page.drawImage(portrait, { x: photoX - 36, y: photoY - 36, width: 72, height: 72 })
  page.pushOperators(popGraphicsState())
  const x = graduate ? center : studio ? left + 94 : left
  const y = graduate ? photoY - 80 : photoY + 2
  label('name', x, y, 32, strong, studio ? blue : navy, graduate ? 0.5 : 0)
  label('role', x, y - 29, 18, body, studio ? navy : blue, graduate ? 0.5 : 0)
  if (graduate) {
    const email = body.widthOfTextAtSize(field('email'), 13)
    const location = body.widthOfTextAtSize(field('location'), 13)
    const start = center - (email + location + 18) / 2
    label('email', start, y - 62, 13)
    label('location', start + email + 18, y - 62, 13)
  } else {
    label('email', left, y - 83, 13, body, studio ? blue : ink)
    label('location', right, y - 83, 13, body, ink, 1)
    if (!studio) page.drawRectangle({ x: left, y: y - 101, width: right - left, height: 1, color: rule })
  }
  heading('work', y - 145)
  label('title', left, y - 182, 17, strong, navy)
  label('dates', right, y - 182, 14, body, ink, 1)
  label('company', left, y - 205, 15, body, studio ? blue : ink)
  let baseline = y - 242
  for (const text of wrap(bullet, body, 15, right - left)) {
    page.drawText(text, { x: left, y: baseline, font: body, size: 15, color: ink })
    baseline -= 23
  }
  heading('skills', baseline - 30)
  label('tools', left, baseline - 65, 15)

  const file = new Blob([new Uint8Array(await pdf.save())], { type: 'application/pdf' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = 'ResumeSuper-example.pdf'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 30000)
}
