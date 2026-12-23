import {
  beginMarkedContent,
  endMarkedContent,
  PDFDocument,
  PDFHexString,
  rgb,
  setCharacterSpacing,
} from 'pdf-lib'
import fontkit from '@pdf-lib/fontkit'
import { safeLink } from './marks'
import { designOptions, isDesignChoice } from './model'
import { portraitPng } from './templates'
import { sources } from './pdf-fonts'
import { all } from './ui'
import { HEIGHT, WIDTH, STEP, pages, resume, scale, textRows } from './layout'

const pt = 72 / 96

// Fraction of the browser's line box below the baseline, using the local
// fonts' descent / (ascent + descent). Shared by all weights and styles.
const descents: Record<keyof typeof designOptions.font, number> = {
  inter: 494 / (1984 + 494),
  serif: 335 / (1036 + 335),
  dm: 310 / (992 + 310),
  lora: 274 / (1006 + 274),
}
const faces = Object.entries(designOptions.font)

function fontKey(style: CSSStyleDeclaration) {
  const family = faces.find(([, name]) => style.fontFamily.includes(name))?.[0]
  return [family, style.fontWeight, style.fontStyle].join('-')
}

async function embedFonts(pdf: PDFDocument) {
  const required = new Set(
    all('.field, .field *, .page-number', resume)
      .filter(
        (el) =>
          el.getClientRects().length &&
          [...el.childNodes].some((node) => node instanceof Text && node.length),
      )
      .map((el) => fontKey(getComputedStyle(el))),
  )
  const fonts = await Promise.all(
    [...required].map(async (key) => {
      const url = sources[key]
      const [family, weight, style] = key.split('-')
      if (!isDesignChoice('font', family)) throw new Error('Font unavailable')
      const descent = descents[family]
      const face = style + ' ' + weight + ' 16px "' + designOptions.font[family] + '"'
      // A failed screen font changes the measured line widths, even if the PDF font loads.
      if (!url || !document.fonts.check(face)) throw new Error('Font unavailable')
      const response = await fetch(url).catch(() => undefined)
      if (!response?.ok) throw new Error('Font unavailable')
      const font = await pdf.embedFont(await response.arrayBuffer(), {
        subset: true,
        features: { liga: false, calt: false },
      })
      return [key, { font, descent, chars: new Set(font.getCharacterSet()) }] as const
    }),
  )
  return new Map(fonts)
}

function color(css: string) {
  const [r, g, b] = css.match(/[\d.]+/g)!.map(Number)
  return rgb(r / 255, g / 255, b / 255)
}

// Only drawings and photos are rasterized. Set explicit dimensions and resolve
// currentColor before taking an illustration out of the styled document.
async function rasterize(el: HTMLElement, size: number) {
  if (el.matches('.project-image')) {
    const photo = el as HTMLImageElement
    await photo.decode().catch(() => {
      throw new Error('Project image unavailable')
    })
    const canvas = document.createElement('canvas')
    canvas.width = 384
    canvas.height = 256
    canvas.getContext('2d')!.drawImage(photo, 0, 0, 384, 256)
    return canvas.toDataURL('image/png')
  }
  if (el instanceof HTMLImageElement) return portraitPng(el, size)
  const canvas = document.createElement('canvas')
  const art = el.classList.contains('creative-art')
  const rect = el.getBoundingClientRect()
  canvas.width = art ? Math.ceil((3 * rect.width) / scale) : size
  canvas.height = art ? Math.ceil((3 * rect.height) / scale) : size
  const ctx = canvas.getContext('2d')!
  const svg = el.cloneNode(true) as SVGElement
  if (art) svg.setAttribute('color', getComputedStyle(el).color)
  else {
    svg.setAttribute('stroke', getComputedStyle(el).color)
    svg.setAttribute('stroke-width', '2')
  }
  svg.setAttribute('width', String(canvas.width))
  svg.setAttribute('height', String(canvas.height))
  const image = new Image()
  image.src =
    'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(svg))
  await image.decode()
  ctx.drawImage(image, 0, 0)
  return canvas.toDataURL('image/png')
}

export async function buildPdf(name: string) {
  const pdf = await PDFDocument.create()
  pdf.setTitle(name)
  pdf.setCreator('ResumeSuper')
  pdf.registerFontkit(fontkit)
  const fonts = await embedFonts(pdf)
  const output = Array.from({ length: pages }, () => pdf.addPage([WIDTH * pt, HEIGHT * pt]))
  const origin = resume.getBoundingClientRect()
  function position(rect: DOMRect) {
    const top = (rect.top - origin.top) / scale
    const index = Math.floor(top / STEP)
    const width = (rect.width / scale) * pt
    const height = (rect.height / scale) * pt
    const x = ((rect.left - origin.left) / scale) * pt
    const y = (HEIGHT - (top - index * STEP)) * pt - height
    if (!output[index] || y < -0.5 || x < -0.5 || x + width > WIDTH * pt + 0.5)
      throw new Error('Content outside the page')
    return { page: output[index], x, y, width, height }
  }

  const images: Promise<void>[] = []
  // Walk the document in reading order. Keep text as Unicode PDF text, not a screenshot.
  for (const el of all(
    '.field,.page-number,.column-accent,.masthead,.creative-art,.project-image,.rule,.dot,.contact svg,.portrait img,.heading-icon svg,[data-heading="band"] .heading-label',
    resume,
  )) {
    const rect = el.getBoundingClientRect()
    if (!rect.width || !rect.height) continue
    const style = getComputedStyle(el)
    if (el.matches('.field, .page-number')) {
      if (!el.textContent) continue
      // Keep visible runs together without adding any PDF text. Preserve
      // deliberate line breaks in free text by marking only single paragraphs.
      const group = el.matches('.bullet .body')
        ? 'LBody'
        : el.matches('.plain .body') && !el.textContent.includes('\n')
          ? 'P'
          : undefined
      let groupPage: (typeof output)[number] | undefined
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
      while (walker.nextNode()) {
        const node = walker.currentNode as Text
        if (!node.length) continue
        const container = node.parentElement!
        const style = getComputedStyle(container)
        const key = fontKey(style)
        const { font, descent, chars } = fonts.get(key)!
        const size = parseFloat(style.fontSize) * pt
        const href = container.closest('a')?.getAttribute('href')
        const underline = !!href || !!container.closest('u')
        const transform = (raw: string) => {
          const text = raw.replace(/\u00a0/g, ' ').normalize('NFC')
          return style.textTransform === 'uppercase' ? text.toUpperCase() : text
        }
        for (const row of textRows(node)) {
          const raw = node.data.slice(row.start, row.end)
          const text = transform(raw)
          if (!text.trim()) continue
          // Route unsupported scripts to native print instead of silently losing glyphs.
          if (Array.from(text).some((c) => !chars.has(c.codePointAt(0)!)))
            throw new Error('Browser font fallback required')
          const { page, x, y, width, height } = position(row.rect)
          if (group && groupPage !== page) {
            groupPage?.pushOperators(endMarkedContent())
            page.pushOperators(beginMarkedContent(group))
            groupPage = page
          }
          // The Range gives the font box. Use each bundled face's ascent/descent to find its baseline.
          const baseline = y + height * descent
          const ink = color(style.color)
          // Reuse the same PDF font resource for every word on a justified row.
          page.setFont(font)
          const draw = (word: string, left: number, span: number) => {
            const spacing = (span - font.widthOfTextAtSize(word, size)) / Array.from(word).length
            page.pushOperators(setCharacterSpacing(spacing))
            page.drawText(word, { size, color: ink, x: left, y: baseline })
          }
          if (style.textAlign === 'justify' && /\s/.test(raw)) {
            // Justification stretches spaces, not letters. Use the measured origin
            // of each word and keep a single link hitbox across the whole row.
            const range = new Range()
            for (const word of raw.matchAll(/\S+/g)) {
              const from = row.start + word.index
              range.setStart(node, from)
              range.setEnd(node, from + word[0].length)
              const box = position(range.getBoundingClientRect())
              draw(transform(word[0]), box.x, box.width)
            }
          } else draw(text, x, width)
          // A wrapped link gets a separate annotation for each rendered row.
          // Never let a URL cover a neighboring field or the gap between pages.
          if (href && safeLink(href)) {
            const annotation = pdf.context.obj({
              Type: 'Annot',
              Subtype: 'Link',
              Rect: [x, y, x + width, y + height],
              Border: [0, 0, 0],
              A: {
                Type: 'Action',
                S: 'URI', // A URI can contain unmatched parentheses, which would break a PDF literal string.
                URI: PDFHexString.of(
                  Array.from(new TextEncoder().encode(new URL(href).href), (byte) =>
                    byte.toString(16).padStart(2, '0'),
                  ).join(''),
                ),
              },
            })
            page.node.addAnnot(pdf.context.register(annotation))
          }
          if (underline) {
            const line = baseline - size * 0.14
            page.drawLine({
              start: { x, y: line },
              end: { x: x + width, y: line },
              color: ink,
              thickness: size * 0.05,
            })
          }
        }
      }
      groupPage?.pushOperators(endMarkedContent())
    } else {
      const { page, x, y, width, height } = position(rect)
      if (el.matches('.rule,.masthead,.column-accent,.heading-label')) {
        page.drawRectangle({
          x,
          y,
          width,
          height,
          color: color(style.backgroundColor),
          opacity: Number(style.opacity) * Number(style.backgroundColor.match(/[\d.]+/g)?.[3] ?? 1),
        })
      } else if (el.classList.contains('dot')) {
        page.drawCircle({
          x: x + width / 2,
          y: y + height / 2,
          size: width / 2,
          color: color(style.backgroundColor),
        })
      } else {
        // Preserve paint order for artwork that sits beneath selectable text.
        if (el.matches('.creative-art,.project-image')) {
          const graphic = await pdf.embedPng(await rasterize(el, 0))
          page.drawImage(graphic, { x, y, width, height })
          continue
        }
        images.push(
          rasterize(el, el instanceof HTMLImageElement ? 320 : 64)
            .then((image) => pdf.embedPng(image))
            .then((image) => page.drawImage(image, { x, y, width, height })),
        )
      }
    }
  }
  await Promise.all(images)
  return pdf.save()
}

export async function exportPdf(name: string) {
  const file = new Blob([new Uint8Array(await buildPdf(name))], { type: 'application/pdf' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = name.replace(/[/\\:*?"<>|]/g, '-') + '.pdf'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 30000)
}
