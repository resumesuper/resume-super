import { portfolio, templates } from './catalog'
import { $, all } from './ui'
import type { Resume } from './model'
import { arrangeSections, isColumns, mountArt, templateId } from './templates'
import { readCaret, restoreCaret } from './selection'
import { t } from './locale'

// CSS pixels at 96 dpi. PDF measurements and print geometry share this source.
export const paperSizes = {
  a4: { width: 794, height: 1123 },
  letter: { width: 816, height: 1056 },
}
const pageGap = 26
// Leave the number below the text even at the smallest supported margin.
export const footerSpace = 48
export let WIDTH = paperSizes.a4.width
export let HEIGHT = paperSizes.a4.height
export let STEP = HEIGHT + pageGap
export const workspace = $('#workspace')
export const resume = $('#resume')
const bounds = $('#bounds')
const stack = $('#document')
const tools = $('.canvas-rail')
const trial = $('#trial')
const printSize = document.createElement('style')
document.head.appendChild(printSize)
export let scale = 1
export let pages = 1
let zoom: number | 'auto' | 'fit' = 'auto'

export function resize() {
  const style = getComputedStyle(workspace)
  const available = workspace.clientWidth - parseFloat(style.paddingLeft) * 2
  // Template comparisons have their own toolbar and must leave editor zoom intact.
  if (!trial.hidden && trial.querySelector('.compare-design')) {
    const room = workspace.clientHeight - bounds.offsetTop - parseFloat(style.paddingBottom)
    scale = trial.classList.contains('actual')
      ? 1
      : Math.max(0.1, Math.min(1, available / WIDTH, room / HEIGHT))
  } else {
    // The field tools share the document toolbar's row. Fit the counter
    // and its spacing below the sheet, including when the phone tools show.
    const height = workspace.clientHeight - bounds.offsetTop - $('.page-info').offsetHeight - 12
    scale =
      typeof zoom === 'number' ? zoom : Math.min(available / WIDTH, zoom === 'fit' ? height / HEIGHT : 1)
    scale = Math.max(0.2, scale)
  }
  stack.style.transform = 'scale(' + scale + ')'
  bounds.style.width = WIDTH * scale + 'px'
  bounds.style.height = (STEP * pages - pageGap) * scale + 'px'
  tools.style.width = Math.min(WIDTH * scale, available) + 'px'
  // Keep focused fields below the sticky tools, including any draft reminders.
  workspace.style.scrollPaddingTop = tools.offsetHeight + 4 + 'px'
  $('.scale').textContent = Math.round(scale * 100) + '%'
  $<HTMLButtonElement>('[data-action="in"]').disabled = scale >= 1.8
  $<HTMLButtonElement>('[data-action="out"]').disabled = scale <= 0.3
  pageCount()
}
export function changeZoom(action: string) {
  const ratio = workspace.scrollTop / scale
  if (action === 'fit') zoom = zoom === 'fit' ? 'auto' : 'fit'
  else if (action === 'reset-zoom') zoom = 'auto'
  else zoom = Math.max(0.3, Math.min(1.8, Math.round(scale * 10 + (action === 'in' ? 1 : -1)) / 10))
  resize()
  workspace.scrollTop = zoom === 'fit' && pages === 1 ? 0 : ratio * scale
}
function pageCount() {
  const page = Math.min(
    pages,
    1 +
      Math.floor(
        Math.max(0, workspace.scrollTop + workspace.clientHeight * 0.33 - tools.offsetHeight) /
          (STEP * scale),
      ),
  )
  $('#page-count').textContent = 'Page ' + page + ' of ' + pages
}
workspace.addEventListener('scroll', pageCount, { passive: true })
const sizes = new ResizeObserver(resize)
sizes.observe(workspace)
sizes.observe(tools)
sizes.observe(trial)
document.fonts.addEventListener('loadingdone', queueLayout)

export function applyStyle(design: Resume['design']) {
  const paper = design.paper === 'letter' ? 'letter' : 'a4'
  if (stack.dataset.paper !== paper) {
    stack.dataset.paper = paper
    WIDTH = paperSizes[paper].width
    HEIGHT = paperSizes[paper].height
    STEP = HEIGHT + pageGap
    stack.style.width = WIDTH + 'px'
    stack.style.setProperty('--sheet-height', HEIGHT + 'px')
    printSize.textContent = `@page { size: ${WIDTH}px ${HEIGHT}px; margin: 0 }
      @media print { html body, body main, body #workspace, body #bounds, body #document { width: ${WIDTH}px !important } }`
    bounds.removeAttribute('data-pages')
  }
  resume.dataset.template = templateId(design.template)
  mountArt(resume.querySelector('.personal'), resume.dataset.template)
  resume.dataset.family = templates.find((t) => t.id === resume.dataset.template)?.family ?? ''
  resume.toggleAttribute('data-portfolio', portfolio(resume.dataset.template))
  resume.toggleAttribute('data-lanes', isColumns(resume.dataset.template))
  arrangeSections(resume, resume.classList.contains('letter') ? '' : resume.dataset.template)
  resume.dataset.font = design.font ?? ''
  resume.dataset.portrait = design.portrait ?? ''
  resume.dataset.heading = design.heading ?? ''
  resume.toggleAttribute('data-icons', !!design.icons)
  resume.toggleAttribute('data-page-numbers', !!design.pageNumbers)
  for (const key of ['tracking', 'leading'] as const) {
    const value = design[key]
    resume.toggleAttribute('data-' + key, value !== undefined)
    if (value === undefined) resume.style.removeProperty('--' + key)
    else resume.style.setProperty('--' + key, String(value) + (key === 'tracking' ? 'em' : ''))
  }
  // Keep keyboard navigation, PDF text and the browser's print order consistent.
  const compact = resume.dataset.template === 'compact'
  for (const date of all(compact ? '.job .dates' : '.entry-head > .dates', resume)) {
    const entry = date.closest('.entry-head')!
    if (compact) $('.company', entry).after(date)
    else $('.job', entry).append(date)
  }
  const style = resume.style
  style.setProperty('--accent', design.color)
  style.setProperty('--band', design.color + '1a')
  for (const key of ['size', 'margin', 'gap'] as const) style.setProperty('--' + key, design[key] + 'px')
}

// PDF text follows the browser's actual wrapping, including unbroken words.
export function textRows(node: Text) {
  const rows: { start: number; end: number; rect: DOMRect }[] = []
  const range = new Range()
  let start = 0
  while (start < node.length) {
    if (node.data[start] === '\n') {
      start++
      continue
    }
    range.setStart(node, start)
    range.setEnd(node, start + 1)
    const first = range.getBoundingClientRect()
    const newline = node.data.indexOf('\n', start)
    let lo = start + 1,
      hi = newline < 0 ? node.length : newline
    while (lo < hi) {
      const mid = Math.ceil((lo + hi) / 2)
      range.setEnd(node, mid)
      if (range.getBoundingClientRect().bottom > first.bottom + 1) hi = mid - 1
      else lo = mid
    }
    range.setEnd(node, lo)
    rows.push({ start, end: lo, rect: range.getBoundingClientRect() })
    start = lo
  }
  return rows
}

function bookmark() {
  // Rebuilding page spacers replaces text nodes. Keep both ends of a selection
  // in document text offsets, including backward keyboard selections.
  const field = document.activeElement
  if (!(field instanceof HTMLElement && field.matches('.field'))) return
  const caret = readCaret(field)
  if (caret) return () => restoreCaret(field, caret)
}

let scheduled = 0
export function queueLayout() {
  if (!scheduled) scheduled = requestAnimationFrame(() => paginate())
}

// A line can cross several bold, italic or linked spans. Map offsets in
// the full field back to the text node that contains a proposed break.
function textIndex(field: HTMLElement) {
  const walker = document.createTreeWalker(field, NodeFilter.SHOW_TEXT)
  const parts: { node: Text; start: number }[] = []
  let length = 0
  while (walker.nextNode()) {
    const node = walker.currentNode as Text
    if (!node.length) continue
    parts.push({ node, start: length })
    length += node.length
  }
  function point(index: number) {
    let lo = 0,
      hi = parts.length - 1
    while (lo < hi) {
      const mid = Math.ceil((lo + hi) / 2)
      if (parts[mid].start > index) hi = mid - 1
      else lo = mid
    }
    return { node: parts[lo].node, at: index - parts[lo].start }
  }
  return { length, point }
}

export function visiblePageText() {
  const already = resume.classList.contains('preview')
  resume.classList.add('preview')
  paginate()
  const origin = resume.getBoundingClientRect()
  const result = Array.from({ length: pages }, () => [] as string[])
  const range = new Range()
  for (const unit of all('.unit', resume)) {
    if (!unit.getClientRects().length) continue
    const blocks = new Map<number, string[]>()
    for (const field of all('.field', unit)) {
      if (!field.getClientRects().length) continue
      const walker = document.createTreeWalker(field, NodeFilter.SHOW_TEXT)
      const parts = new Map<number, string>()
      while (walker.nextNode()) {
        const node = walker.currentNode as Text
        if (!node.length) continue
        range.selectNodeContents(node)
        const index = Math.floor((range.getBoundingClientRect().top - origin.top) / scale / STEP)
        parts.set(index, (parts.get(index) ?? '') + node.data)
      }
      for (const [index, value] of parts) {
        if (value.trim()) blocks.set(index, [...(blocks.get(index) ?? []), value.trim()])
      }
    }
    for (const [index, fields] of blocks) result[index]?.push(fields.join('   '))
  }
  if (!already) {
    resume.classList.remove('preview')
    paginate()
  }
  return result.map((blocks) => blocks.join('\n'))
}

// Chrome turns an entire block inside an anchor into a PDF link, including
// a page spacer. Start a second anchor after the gap for print only, then
// restore the original formatting tree before laying out the editor again.
const printLinks = new Map<HTMLAnchorElement, Node[]>()
function placeBreak(node: Text, at: number, size: number, print: boolean) {
  const spacer = document.createElement('span')
  spacer.contentEditable = 'false'
  spacer.dataset.split = ''
  spacer.style.cssText = 'display:block;width:0;height:' + size + 'px;user-select:none;visibility:hidden'
  const link = node.parentElement?.closest('a')
  if (!print || !link) {
    node.splitText(at).before(spacer)
    return
  }
  if (!printLinks.has(link))
    printLinks.set(
      link,
      Array.from(link.childNodes, (c) => c.cloneNode(true)),
    )
  const range = new Range()
  range.selectNodeContents(link)
  range.setStart(node, at)
  const tail = link.cloneNode(false) as HTMLAnchorElement
  tail.dataset.printTail = ''
  tail.append(range.extractContents())
  link.after(spacer, tail)
}

export function paginate(print = false) {
  cancelAnimationFrame(scheduled)
  scheduled = 0
  resume.removeAttribute('data-print')
  const step = print ? HEIGHT : STEP
  const margin = parseInt(resume.style.getPropertyValue('--margin'))
  const numbered =
    resume.hasAttribute('data-page-numbers') &&
    !!$('.field:not(.section-name, [data-blank]), .portrait img', resume)
  const usable = HEIGHT - margin - (numbered ? Math.max(margin, footerSpace) : margin)
  const oldSplits = all('[data-split]', resume)
  let restore = oldSplits.length ? bookmark() : undefined
  if (printLinks.size) {
    for (const [link, children] of printLinks) link.replaceChildren(...children)
    for (const tail of all('[data-print-tail]', resume)) tail.remove()
    printLinks.clear()
  }
  for (const split of oldSplits) {
    const p = split.parentElement!
    split.remove()
    p.normalize()
  }
  for (const group of all('[data-stack]', resume)) {
    group.removeAttribute('data-stack')
    for (const child of all('[data-offset]', group)) {
      child.style.removeProperty('--break')
      child.removeAttribute('data-offset')
    }
  }
  // Some browsers activate print styles before dispatching beforeprint.
  const factor = resume.getBoundingClientRect().width / WIDTH || scale
  function measure(el: HTMLElement) {
    const rect = el.getBoundingClientRect()
    const lead = parseFloat(getComputedStyle(el).marginTop) - Number(el.dataset.offset || 0)
    const height = rect.height / factor
    const split = height > usable / 2 && el.matches('.paragraph, .field')
    return { el, height, lead, split }
  }
  // Measure once in normal use. Let oversized fields flow separately,
  // reserving room for the heading and first bullet of a long entry.
  let metrics = all('.unit', resume).map(measure)
  const oversized = metrics.filter(
    ({ height, split, el }) => !split && height > (el.matches('.heading, .entry-head') ? usable / 2 : usable),
  )
  if (oversized.length) {
    for (const { el } of oversized) {
      el.dataset.stack = ''
      el.style.removeProperty('--break')
      el.removeAttribute('data-offset')
    }
    metrics = all('.unit:not([data-stack]), [data-stack] :is(.field, .portrait, .project-media)', resume).map(
      measure,
    )
  }
  const splits: { node: Text; at: number; size: number }[] = []
  const offsets = new Map<HTMLElement, number>()
  function flow(items: typeof metrics, startPage = 0, startUsed = 0) {
    let page = startPage,
      used = startUsed
    items.forEach(({ el, height, lead, split }, i) => {
      if (!height) {
        offsets.set(el, 0)
        return
      }
      let required = height
      let keep = el
      for (let j = i + 1; keep.hasAttribute('data-keep') && j < items.length; j++) {
        // In preview a hidden record or empty bullet occupies no space.
        const next = items[j]
        if (!next.height) continue
        // A job with no visible bullets must not drag the next job along.
        if (
          next.el.classList.contains('heading') ||
          (keep.classList.contains('entry-head') && keep.parentElement !== next.el.parentElement)
        )
          break
        required += next.lead + (next.split ? 80 : next.height)
        keep = next.el
      }
      let offset = 0
      if (used && used + lead + (split ? 80 : required) > usable) {
        offset = step - used - lead
        page++
        used = 0
      } else {
        used += lead
      }
      // Long paragraphs can continue across a page. Keep shorter entries together.
      const field = el.matches('.field') ? el : el.querySelector<HTMLElement>('.body')
      if (split && used + height > usable && field) {
        const text = textIndex(field)
        const line = parseFloat(getComputedStyle(field).lineHeight)
        const top = field.getBoundingClientRect().top
        const range = new Range()
        function lineTop(index: number) {
          const { node, at } = text.point(index)
          range.setStart(node, at)
          range.setEnd(node, at + 1)
          const y = (range.getBoundingClientRect().top - top) / factor
          return Math.round(y / line) * line
        }
        // Locate the first character on the next page without measuring every
        // line on each keystroke. This includes runs of explicit blank lines.
        let consumed = 0
        let start = 0
        while (used + height - consumed > usable) {
          let lo = start,
            hi = text.length
          while (lo < hi) {
            const mid = Math.floor((lo + hi) / 2)
            if (used + lineTop(mid) - consumed + line <= usable) lo = mid + 1
            else hi = mid
          }
          if (lo === text.length || lo === start) break
          const y = lineTop(lo)
          splits.push({ ...text.point(lo), size: step - used - y + consumed })
          start = lo
          used = 0
          consumed = y
          page++
        }
        used += height - consumed
      } else used += height
      offsets.set(el, offset)
    })
    return { page, used }
  }
  const columns = $('.columns', resume)
  const hasColumns = columns && getComputedStyle(columns).display === 'grid'
  let firstShade = 0,
    shadeLeft = 0,
    lastShadePage = -1
  if (hasColumns) {
    // Both lanes inherit the header height. Thereafter each paginates
    // independently so extra material in one lane cannot evict the other.
    const header = flow(metrics.filter(({ el }) => el.closest('.personal')))
    const main = flow(
      metrics.filter(({ el }) => el.closest('.main-column')),
      header.page,
      header.used,
    )
    const side = flow(
      metrics.filter(({ el }) => el.closest('.side-column')),
      header.page,
      header.used,
    )
    pages = Math.max(main.page, side.page) + 1
    // Avoid painting a blank sidebar or divider on continuation pages.
    lastShadePage = ['rail', 'pulse', 'canvas-pro'].includes(resume.dataset.template!)
      ? side.page
      : Math.min(main.page, side.page)
    firstShade = header.page * step + header.used + margin + 10
    const left = $('.main-column', columns).getBoundingClientRect().right
    const right = $('.side-column', columns).getBoundingClientRect().left
    shadeLeft = ((left + right) / 2 - resume.getBoundingClientRect().left) / factor
  } else pages = flow(metrics).page + 1
  if (splits.length) {
    restore ??= bookmark()
    for (const { node, at, size } of splits.reverse()) placeBreak(node, at, size, print)
  }
  offsets.forEach((value, el) => {
    if (Number(el.dataset.offset || 0) !== value) {
      el.dataset.offset = String(value)
      el.style.setProperty('--break', value + 'px')
    }
  })
  restore?.()
  resume.toggleAttribute('data-print', print)
  const accents = all('.column-accent', resume)
  if (hasColumns) {
    for (let i = 0; i <= lastShadePage; i++) {
      const top = Math.max(i * step + margin / 2, firstShade)
      const height = i * step + HEIGHT - margin / 2 - top
      if (height < 40) continue
      const accent = accents.pop() ?? document.createElement('div')
      accent.className = 'column-accent'
      accent.setAttribute('aria-hidden', 'true')
      accent.style.cssText = `left:${shadeLeft}px;top:${top}px;height:${height}px`
      if (!accent.isConnected) resume.prepend(accent)
    }
  }
  for (const accent of accents) accent.remove()
  // The paper backdrop disappears in print. Keep the numbers in the document,
  // after all content in reading order and outside the editable fields.
  const footer = $('.page-numbers', resume)
  if (!numbered) footer?.remove()
  else if (
    footer?.childElementCount !== pages ||
    footer.dataset.step !== String(step) ||
    footer !== resume.lastElementChild
  ) {
    footer?.remove()
    const labels = Array.from(
      { length: pages },
      (_, i) =>
        `<span class="page-number" style="top:${i * step + HEIGHT - 39}px">${i + 1} / ${pages}</span>`,
    ).join('')
    resume.insertAdjacentHTML(
      'beforeend',
      `<div class="page-numbers" aria-hidden="true" translate="no" data-step="${step}">${labels}</div>`,
    )
  }
  const paper = $('#paper')
  const label = t('Page')
  if (
    paper.childElementCount !== pages ||
    paper.dataset.step !== String(STEP) ||
    paper.dataset.label !== label
  ) {
    paper.dataset.step = String(STEP)
    paper.dataset.label = label
    paper.innerHTML = Array.from(
      { length: pages },
      (_, i) => `<div class="sheet" data-label="${label} ${i + 1}" style="top:${i * STEP}px"></div>`,
    ).join('')
  }
  if (!print && bounds.dataset.pages !== String(pages)) {
    bounds.dataset.pages = String(pages)
    resize()
  }
}
