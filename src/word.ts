import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  ExternalHyperlink,
  ImageRun,
  Footer,
  PageNumber,
  HeadingLevel,
  AlignmentType,
  type ParagraphChild,
} from 'docx'
import { safeLink } from './marks'
import type { Resume } from './model'
import { all } from './ui'
import { footerSpace, resume } from './layout'
import { portraitPng } from './templates'

function color(style: CSSStyleDeclaration) {
  return style.color
    .match(/\d+/g)
    ?.slice(0, 3)
    .map((c) => Number(c).toString(16).padStart(2, '0'))
    .join('')
}

// Word reflows editable paragraphs at the reader's font metrics. Emit the visible
// fields once in document order, using native bullets and headings, without page spacers.
function runs(field: HTMLElement) {
  const result: ParagraphChild[] = []
  const walker = document.createTreeWalker(field, NodeFilter.SHOW_TEXT)
  while (walker.nextNode()) {
    const node = walker.currentNode as Text
    const element = node.parentElement!
    const style = getComputedStyle(element)
    const href = element.closest('a')?.href
    const script = element.closest('sub,sup')
    // Word scales script runs itself, using the source paragraph's size.
    const fontSize = script ? getComputedStyle(script.parentElement!).fontSize : style.fontSize
    const text = node.data.replace(/[^\x09\x0a\x0d\x20-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu, '')
    const pieces = text.split(/\r\n?|\n/).map(
      (part, i) =>
        new TextRun({
          text: part,
          break: i ? 1 : undefined,
          bold: Number(style.fontWeight) >= 600,
          italics: style.fontStyle === 'italic',
          font: /Source Serif 4|Lora/.test(style.fontFamily) ? 'Georgia' : 'Arial',
          color: color(style),
          size: Math.round(parseFloat(fontSize) * 1.5),
          underline: href || element.closest('u') ? {} : undefined,
          subScript: script?.matches('sub') || undefined,
          superScript: script?.matches('sup') || undefined,
        }),
    )
    if (href && safeLink(href)) result.push(new ExternalHyperlink({ link: href, children: pieces }))
    else result.push(...pieces)
  }
  return result
}
function portrait() {
  const image = resume.querySelector<HTMLImageElement>('.portrait img')
  if (!image) return
  const data = Uint8Array.from(atob(portraitPng(image, 260).split(',')[1]), (c) => c.charCodeAt(0))
  return new ImageRun({
    type: 'png',
    data,
    transformation: { width: 66, height: 66 },
    altText: { name: 'Profile', title: 'Profile', description: 'Profile photo' },
  })
}

// Word may wrap the editable text onto a different number of pages.
function pageNumbers() {
  return new Footer({
    children: [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 0, after: 0 },
        children: [
          new TextRun({
            children: [PageNumber.CURRENT, ' / ', PageNumber.TOTAL_PAGES],
            font: 'Arial',
            color: '465470',
            size: 17,
          }),
        ],
      }),
    ],
  })
}

export async function exportWord(name: string, design: Resume['design']) {
  const paragraphs: Paragraph[] = []
  const photo = portrait()
  const center = design.template === 'graduate'
  const visible = (selector: string, root: Element) =>
    all(selector, root).filter((el) => el.getClientRects().length && el.textContent?.trim())
  const add = (fields: HTMLElement[], type: string) => {
    const heading = type === 'heading'
    const name = type === 'name'
    const children: ParagraphChild[] = []
    if (name && photo) children.push(photo, new TextRun('  '))
    fields.forEach((field, i) => {
      if (i) children.push(new TextRun(' · '))
      children.push(...runs(field))
    })
    if (!children.length) return
    paragraphs.push(
      new Paragraph({
        children,
        heading: heading ? HeadingLevel.HEADING_1 : name ? HeadingLevel.TITLE : undefined,
        alignment:
          fields.length === 1 && getComputedStyle(fields[0]).textAlign === 'justify'
            ? AlignmentType.JUSTIFIED
            : center && ['name', 'role', 'contacts'].includes(type)
              ? AlignmentType.CENTER
              : AlignmentType.LEFT,
        bullet: type === 'bullet' ? { level: 0 } : undefined,
        keepNext: heading || type === 'entry' || name,
        spacing: {
          before: heading ? design.gap * 9 : type === 'entry' ? 100 : 0,
          after: type === 'paragraph' ? 140 : 60,
          line: Math.round(240 * (design.leading ?? 1.12)),
        },
      }),
    )
  }
  add(visible('.fullName', resume), 'name')
  add(visible('.role', resume), 'role')
  add(visible('.contact .field', resume), 'contacts')
  for (const unit of all('.unit:not(.personal)', resume)) {
    add(
      visible('.field', unit),
      unit.matches('.heading')
        ? 'heading'
        : unit.matches('.entry-head')
          ? 'entry'
          : unit.matches('.bullet')
            ? 'bullet'
            : 'paragraph',
    )
  }
  const margin = design.margin * 15
  const bottom = design.pageNumbers ? Math.max(margin, footerSpace * 15) : margin
  const doc = new Document({
    creator: 'ResumeSuper',
    title: name,
    sections: [
      {
        footers: design.pageNumbers ? { default: pageNumbers() } : undefined,
        properties: {
          page: {
            margin: {
              top: margin,
              left: margin,
              right: margin,
              bottom,
              footer: design.pageNumbers ? 360 : undefined,
            },
            size:
              design.paper === 'letter' ? { width: 12240, height: 15840 } : { width: 11906, height: 16838 },
          },
        },
        children: paragraphs,
      },
    ],
  })
  const blob = await Packer.toBlob(doc)
  const a = document.createElement('a')
  a.download = name.replace(/[/\\:*?"<>|]/g, '-') + '.docx'
  a.href = URL.createObjectURL(blob)
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}
