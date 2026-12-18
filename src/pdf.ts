import { PDFDocument, rgb, setCharacterSpacing } from 'pdf-lib'
import fontkit from '@pdf-lib/fontkit'
import normal from '@fontsource/inter/files/inter-latin-400-normal.woff?url'
import medium from '@fontsource/inter/files/inter-latin-500-normal.woff?url'
import semibold from '@fontsource/inter/files/inter-latin-600-normal.woff?url'
import bold from '@fontsource/inter/files/inter-latin-700-normal.woff?url'
import serif from '@fontsource/source-serif-4/files/source-serif-4-latin-600-normal.woff?url'
import { all } from './ui'
import { HEIGHT, WIDTH, STEP, pages, resume, scale, textRows } from './layout'

const sources: Record<string, string> = { 400: normal, 500: medium, 600: semibold, 700: bold, serif }
const pt = 72 / 96

function fontKey(style: CSSStyleDeclaration) {
  return style.fontFamily.includes('Source Serif 4') ? 'serif' : style.fontWeight
}

async function embedFonts(pdf: PDFDocument) {
  const required = new Set(
    all('.field', resume)
      .filter((el) => el.textContent && el.getClientRects().length)
      .map((el) => fontKey(getComputedStyle(el))),
  )
  const fonts = await Promise.all(
    [...required].map(async (weight) => {
      const url = sources[weight]
      const face = weight === 'serif' ? '600 16px "Source Serif 4"' : weight + ' 16px Inter'
      // A failed screen font changes the measured line widths, even if the PDF font loads.
      if (!url || !document.fonts.check(face)) throw new Error('Font unavailable')
      const response = await fetch(url).catch(() => undefined)
      if (!response?.ok) throw new Error('Font unavailable')
      const font = await pdf.embedFont(await response.arrayBuffer(), {
        subset: true,
        features: { liga: false, calt: false },
      })
      return [weight, { font, chars: new Set(font.getCharacterSet()) }] as const
    }),
  )
  return new Map(fonts)
}

function color(css: string) {
  const [r, g, b] = css.match(/[\d.]+/g)!.map(Number)
  return rgb(r / 255, g / 255, b / 255)
}

async function rasterize(el: HTMLElement, size: number) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  if (el instanceof HTMLImageElement) {
    ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2)
    ctx.clip()
    ctx.drawImage(el, 0, 0, size, size)
  } else {
    const svg = el.cloneNode(true) as SVGElement
    svg.setAttribute('stroke', getComputedStyle(el).color)
    svg.setAttribute('stroke-width', '2')
    svg.setAttribute('width', String(size))
    svg.setAttribute('height', String(size))
    const image = new Image()
    image.src =
      'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(svg))
    await image.decode()
    ctx.drawImage(image, 0, 0)
  }
  return canvas.toDataURL('image/png')
}

export async function exportPdf(name: string) {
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
  for (const el of all('.field,.masthead,.rule,.dot,.contact svg,.portrait img', resume)) {
    const rect = el.getBoundingClientRect()
    if (!rect.width || !rect.height) continue
    const style = getComputedStyle(el)
    if (el.classList.contains('field')) {
      if (!el.textContent) continue
      const key = fontKey(style)
      const { font, chars } = fonts.get(key)!
      const size = parseFloat(style.fontSize) * pt
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
      while (walker.nextNode()) {
        const node = walker.currentNode as Text
        for (const row of textRows(node)) {
          let text = node.data
            .slice(row.start, row.end)
            .replace(/\u00a0/g, ' ')
            .normalize('NFC')
          if (style.textTransform === 'uppercase') text = text.toUpperCase()
          if (!text.trim()) continue
          const letters = Array.from(text)
          // Route unsupported scripts to native print instead of silently losing glyphs.
          if (letters.some((c) => !chars.has(c.codePointAt(0)!)))
            throw new Error('Browser font fallback required')
          const { page, x, y, width, height } = position(row.rect)
          const spacing = (width - font.widthOfTextAtSize(text, size)) / letters.length
          page.pushOperators(setCharacterSpacing(spacing))
          // The Range gives the font box. Use each bundled face's ascent/descent to find its baseline.
          const baseline = y + height * (key === 'serif' ? 335 / (1036 + 335) : 494 / (1984 + 494))
          page.drawText(text, { font, size, color: color(style.color), x, y: baseline })
        }
      }
    } else {
      const { page, x, y, width, height } = position(rect)
      if (el.matches('.rule,.masthead')) {
        page.drawRectangle({
          x,
          y,
          width,
          height,
          color: color(style.backgroundColor),
          opacity: Number(style.opacity),
        })
      } else if (el.classList.contains('dot')) {
        page.drawCircle({
          x: x + width / 2,
          y: y + height / 2,
          size: width / 2,
          color: color(style.backgroundColor),
        })
      } else {
        images.push(
          rasterize(el, el instanceof HTMLImageElement ? 320 : 64)
            .then((image) => pdf.embedPng(image))
            .then((image) => page.drawImage(image, { x, y, width, height })),
        )
      }
    }
  }
  await Promise.all(images)
  const file = new Blob([new Uint8Array(await pdf.save())], { type: 'application/pdf' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = name.replace(/[/\\:*?"<>|]/g, '-') + '.pdf'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 30000)
}
