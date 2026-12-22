import './paper-preview.css'
import { isColumns, templateId, portfolio, templates } from './catalog'
import { designOptions, emptyLetter, isText, type Letter, type Mark, type Resume } from './model'
import { defaultColumn, mountArt } from './templates'
import { icon } from './ui'

function part(name: string, parent?: HTMLElement) {
  const node = document.createElement('span')
  node.className = 'paper-' + name
  parent?.append(node)
  return node
}

function visible(value: string) {
  return /\S/.test(value)
}

// Limit the work per column even with a very long import or a heavily marked
// paragraph. The editor handles actual page breaks when a document is opened.
function excerpt() {
  let characters = 7500
  let fields = 100
  let marks = 100
  const full = () => characters <= 0 || fields <= 0
  function write(parent: HTMLElement, name: string, value: string, runs?: Mark[]) {
    if (full() || !visible(value)) return
    const node = part(name, parent)
    if (runs?.[0]?.justify) node.style.textAlign = 'justify'
    const text = value.slice(0, characters)
    characters -= text.length
    fields--
    let at = 0
    for (const run of runs ?? []) {
      if (!marks || run.start >= text.length) break
      marks--
      node.append(text.slice(at, run.start))
      const span = part('mark', node)
      if (run.bold) span.style.fontWeight = '700'
      if (run.italic) span.style.fontStyle = 'italic'
      if (run.underline) span.style.textDecoration = 'underline'
      if (run.subscript || run.superscript) {
        span.style.fontSize = '0.75em'
        span.style.lineHeight = '0'
        span.style.verticalAlign = run.subscript ? '-0.24em' : '0.42em'
      }
      if (run.href) span.classList.add('paper-link')
      span.textContent = text.slice(run.start, run.end)
      at = run.end
    }
    node.append(text.slice(at))
    return node
  }
  return { write, full }
}

function profile(data: Resume) {
  const { write } = excerpt()
  const header = part('profile')
  const identity = part('identity')
  const name = part('byline')
  write(name, 'name', data.profile.fullName, data.format?.fullName)
  write(name, 'role', data.profile.role, data.format?.role)
  if (name.childElementCount) identity.append(name)
  // Backups permit embedded raster photos and a legacy sample path. The
  // latter must never cause a request from a dashboard or template card.
  if (!data.design.hidePhoto && /^data:image\/(jpeg|png|webp);base64,/.test(data.photo)) {
    const image = new Image()
    image.className = 'paper-photo'
    image.alt = ''
    image.decoding = 'async'
    image.src = data.photo
    identity.append(image)
  }
  if (identity.childElementCount) header.append(identity)
  const contacts = part('contacts')
  for (const key of ['email', 'phone', 'address', 'website'] as const) {
    const detail = write(contacts, key, data.profile[key], data.format?.[key])
    if (detail) detail.insertAdjacentHTML('afterbegin', icon(key))
  }
  if (contacts.childElementCount) header.append(contacts)
  return header
}

function sections(data: Resume, columns: boolean, portfolio: boolean) {
  const main = part('main')
  const side = part('side')
  const left = excerpt()
  const right = excerpt()
  const headings = excerpt()
  for (const section of data.sections) {
    if (section.hidden) continue
    const aside = columns && (section.column ?? defaultColumn(section.kind)) === 'side'
    const { write, full } = aside ? right : left
    if (full()) continue
    const block = part('section')
    block.dataset.kind = section.kind
    const plain = isText(section.kind)
    for (const entry of section.entries) {
      if (full()) break
      if (entry.hidden) continue
      if (
        (plain || ![entry.title, entry.dates, entry.subtitle, entry.location].some(visible)) &&
        !entry.lines.some(visible)
      )
        continue
      const record = part('record')
      if (!plain) {
        const head = part('entry')
        const job = part('job')
        const company = part('company')
        write(job, 'title', entry.title, entry.format?.title)
        write(job, 'dates', entry.dates, entry.format?.dates)
        write(company, 'subtitle', entry.subtitle, entry.format?.subtitle)
        write(company, 'location', entry.location, entry.format?.location)
        if (job.childElementCount) head.append(job)
        if (company.childElementCount) head.append(company)
        if (head.childElementCount) {
          if (portfolio && section.kind === 'project' && entry.image?.startsWith('data:image/')) {
            const img = new Image(84, 56)
            img.src = entry.image
            img.className = 'project-image'
            img.alt = ''
            head.prepend(img)
          }
          record.append(head)
        }
      }
      for (const [i, line] of entry.lines.entries()) {
        if (full()) break
        write(record, plain ? 'plain' : 'bullet', line, entry.format?.[i])
      }
      if (record.childElementCount) block.append(record)
    }
    if (!block.childElementCount) continue
    const heading = part('heading')
    const label = headings.write(heading, 'label', section.label.slice(0, 250), section.format?.label)
    if (label) {
      if (data.design.icons) label.insertAdjacentHTML('afterbegin', icon(section.kind))
      block.prepend(heading)
    }
    const column = aside ? side : main
    column.append(block)
  }
  if (!main.childElementCount) return side
  if (!side.childElementCount) return main
  const pair = part('columns')
  pair.append(main, side)
  return pair
}

function cover(data: Resume) {
  const letter = part('letter')
  const { write } = excerpt()
  if (data.letter)
    for (const key of Object.keys(emptyLetter()) as (keyof Letter)[])
      write(letter, key, data.letter[key], data.format?.['letter.' + key])
  return letter
}

// An SVG viewport scales the same page at every card width without measuring
// the host, even if its parent dialog is still closed. No editor bindings, IDs
// or navigable links are created.
export function renderPaper(host: HTMLElement, data: Resume, template: string, letter = false): boolean {
  const layout = templateId(template)
  const header = profile(data)
  const body = letter ? cover(data) : sections(data, isColumns(layout), portfolio(layout))
  if (!header.childElementCount && !body.childElementCount) return false

  const { design } = data
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  const viewport = document.createElementNS('http://www.w3.org/2000/svg', 'foreignObject')
  const [width, height] = design.paper === 'letter' ? [816, 1056] : [794, 1123]
  svg.setAttribute('viewBox', '0 0 ' + width + ' ' + height)
  svg.setAttribute('preserveAspectRatio', 'xMidYMin meet')
  svg.setAttribute('aria-hidden', 'true')
  svg.setAttribute('translate', 'no')
  svg.setAttribute('class', 'paper-preview')
  svg.dataset.layout = layout
  svg.dataset.family = templates.find((t) => t.id === layout)?.family ?? ''
  svg.toggleAttribute('data-portfolio', portfolio(layout))
  svg.toggleAttribute('data-lanes', isColumns(layout))
  viewport.setAttribute('width', String(width))
  viewport.setAttribute('height', String(height))
  const page = part('page')
  page.translate = false
  page.dataset.heading = design.heading ?? ''
  page.dataset.portrait = design.portrait ?? ''
  page.style.setProperty('--accent', /^#[0-9a-f]{6}$/i.test(design.color) ? design.color : '#2c58c7')
  for (const key of ['size', 'margin', 'gap'] as const) page.style.setProperty('--' + key, design[key] + 'px')
  svg.style.setProperty('--accent', page.style.getPropertyValue('--accent'))
  svg.style.setProperty('--margin', design.margin + 'px')
  if (design.font) page.style.setProperty('--face', '"' + designOptions.font[design.font] + '"')
  if (design.leading) page.style.setProperty('--leading', String(design.leading))
  if (design.tracking !== undefined) page.style.setProperty('--tracking', design.tracking + 'em')
  if (header.childElementCount) {
    mountArt(header, layout)
    page.append(header)
  }
  if (body.childElementCount) page.append(body)
  viewport.append(page)
  svg.append(viewport)
  host.replaceChildren(svg)
  return true
}
