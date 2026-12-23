import { templates, templateId, isColumns, defaultColumn } from './templates'
import type { Icon } from './editor-icons'
import { marks, renderMarks, type Binding } from './marks'
import {
  designOptions,
  type DesignOption,
  isText,
  kinds,
  emptyLetter,
  type Letter,
  type Formatted,
  type Kind,
  type Resume,
  type Section,
} from './model'

// Export rasterizes each SVG in isolation, so copy the paths into the icon
// instead of leaving a reference to a symbol elsewhere in the page.
const graphics = new Map<Icon, string>()
export function icon(key: Icon) {
  if (!graphics.has(key)) {
    const sheet = document.querySelector<HTMLTemplateElement>('#editor-icons')!
    const paths = sheet.content.getElementById(key)!.innerHTML
    graphics.set(
      key,
      `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`,
    )
  }
  return graphics.get(key)!
}
export const $ = <T extends HTMLElement = HTMLElement>(query: string, parent: ParentNode = document) =>
  parent.querySelector<T>(query)!
export const all = (query: string, parent: ParentNode = document) => [
  ...parent.querySelectorAll<HTMLElement>(query),
]
export const escape = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
export const guide = (id: string, cover = false) =>
  '/layouts/' +
  (document.documentElement.lang === 'id' ? 'id/' : '') +
  (cover ? (id === 'classic' ? 'letter' : 'letter-' + id) : id) +
  '.svg'
export function tool(action: string, graphic: Icon, title: string, attrs = '') {
  return `<button class="icon-btn" type="button" aria-label="${escape(title)}" title="${escape(title)}" data-action="${action}" ${attrs}>${icon(graphic)}</button>`
}
export function choice(action: string, graphic: Icon, label: string, attrs = '') {
  return `<button class="choice" type="button" data-action="${action}" ${attrs}>${icon(graphic)}${escape(label)}${icon('next')}</button>`
}

function sectionList(data: Resume) {
  // Number repeated headings in sidebar order across both columns. The stored
  // section titles stay untouched, including when the user changes templates.
  const key = (s: Section) => (s.label || kinds[s.kind]).trim().toLowerCase()
  const next = new Map<string, number>()
  for (const s of data.sections) {
    const name = key(s)
    next.set(name, next.has(name) ? 1 : 0)
  }
  function sectionRows(items: Section[]) {
    return items
      .map((s) => {
        const name = key(s)
        const n = next.get(name)!
        if (n) next.set(name, n + 1)
        const label = s.label || kinds[s.kind]
        const title = label + (n ? ' ' + n : '')
        return `<div class="nav-row ${s.hidden ? 'muted' : ''}" data-id="${escape(s.id)}">
      ${tool('section-menu', 'grip', 'Move or manage ' + title, 'data-handle')}
      <button class="jump" data-action="jump">${icon(s.kind)}<span translate="no">${escape(label)}</span>${n ? ' <small>' + n + '</small>' : ''}</button>
      ${tool('visibility', s.hidden ? 'hidden' : 'eye', (s.hidden ? 'Show ' : 'Hide ') + title)}
    </div>`
      })
      .join('')
  }
  if (!isColumns(data.design.template)) return sectionRows(data.sections)
  return ['main', 'side']
    .map((column) => {
      const items = data.sections.filter((s) => (s.column ?? defaultColumn(s.kind)) === column)
      if (!items.length) return ''
      return `<div class="column-group" role="group" aria-labelledby="${column}-title">
      <h3 id="${column}-title">${column === 'main' ? 'Main column' : 'Side column'}</h3>
      ${sectionRows(items)}
    </div>`
    })
    .join('')
}

const letterLabels = {
  date: 'Date',
  recipient: 'Recipient and company',
  subject: 'Subject',
  greeting: 'Greeting',
  body: 'Letter body',
  closing: 'Closing and signature',
}
const letterKeys = Object.keys(letterLabels) as (keyof Letter)[]
export function contents(data: Resume, sample = false, cover = false, standalone = false) {
  const content = cover
    ? `<button class="btn wide" data-action="letter">${icon('back')}${standalone ? 'My documents' : 'Back to resume'}</button><h2>Cover letter</h2>
    <p class="fine">${standalone ? 'This letter has its own contact details and design.' : 'Personal details and design are shared with your resume. Download each document separately.'}</p>
    ${letterKeys.map((key) => choice('letter-field', 'line', letterLabels[key], 'data-target="letter.' + key + '"')).join('')}
    ${choice('letter-plan', 'pencil', 'Plan your letter')}`
    : `<h2>Resume sections</h2>
    <div class="section-list">
      <div class="nav-row" data-id="profile">
        <span class="fixed"></span>
        <button class="jump" data-action="jump">${icon('profile')}<span>Personal Details</span></button>
        <span class="fixed" title="Personal details stay at the top">${icon('lock')}</span>
      </div>
      ${sectionList(data)}
    </div>
    <button class="add-section ui-button" data-action="add-section">${icon('plus')}Add section</button>
    <button class="add-letter ui-button ui-quiet" data-action="letter">${icon('email')}Cover letter${icon('next')}</button>`
  const example = sample && !cover
  const detail = cover
    ? ''
    : example
      ? '<button data-action="blank">Start with a blank resume</button>'
      : '<small id="next-hint" hidden>Enter for the next field</small>'
  return `<div class="content-links">${content}</div>
    <div id="hint"><span>${icon('tip')}</span><p><span id="guide-text" role="status">${example ? 'Try editing this example, or start yours without the sample text or photo.' : 'Select a field to edit it. Empty fields disappear in Preview and your PDF.'}</span>${detail}</p>${tool('dismiss', 'x', 'Dismiss tip')}</div>`
}

export const colors = {
  Blue: '#2c58c7',
  Ink: '#192438',
  Teal: '#087767',
  Purple: '#7e45ad',
  Rose: '#b23e5e',
  Brown: '#a55616',
  Ocean: '#08678b',
  Slate: '#495e76',
  Forest: '#377036',
  Plum: '#873969',
  Brick: '#a23a32',
  Ochre: '#84600b',
}
export function design(data: Resume, cover = false, shared = false) {
  const select = (key: DesignOption, label: string, id: string) =>
    `<label class="typeface">${label}<select id="${id}" data-design="${key}">
      <option value="">${key === 'portrait' ? 'Circle' : 'Template default'}</option>
      ${Object.entries(designOptions[key])
        .map(
          ([value, name]) =>
            `<option value="${value}" ${data.design[key] === value ? 'selected' : ''}>${name}</option>`,
        )
        .join('')}
    </select></label>`
  const slider = (
    key: 'size' | 'gap' | 'margin' | 'leading' | 'tracking',
    label: string,
    min: number,
    max: number,
    step = 1,
    unit = ' px',
    fallback = 0,
  ) =>
    `<label class="slider">${label}<output>${data.design[key] === undefined ? 'Auto' : data.design[key] + unit}</output>
      <input type="range" aria-label="${label}" data-setting="${key}" min="${min}" max="${max}" step="${step}" data-unit="${unit}" value="${data.design[key] ?? fallback}"></label>`
  const current = templates.find((t) => t.id === templateId(data.design.template))!
  return `${shared ? '<p class="shared-note">Changes to contact details and design also update the resume.</p>' : ''}<h2>Template</h2>
  <button class="active-design" data-action="templates"><span class="paper-thumb" aria-hidden="true" data-layout="${current.id}"><img src="${guide(current.id, cover)}" alt=""></span><span><b>${current.name}</b><small>Change template</small></span>${icon('next')}</button>
  ${current.id !== data.design.template ? '<p class="fine">Saved template unavailable. Showing Classic until you choose another.</p>' : ''}
  <button class="btn wide" data-shortcut="formats" aria-haspopup="dialog">${icon('download')}PDF download options</button>
  <div id="presets"></div>
  <h2>Page size</h2>
  <div class="size-switch ui-tabs">${['a4', 'letter'].map((key) => `<button data-action="paper" data-paper="${key}" aria-pressed="${data.design.paper === key}">${key === 'a4' ? 'A4' : 'US Letter'}</button>`).join('')}</div>
  <label class="design-switch"><input type="checkbox" data-setting="pageNumbers" ${data.design.pageNumbers ? 'checked' : ''}>Page numbers</label>
  <h2>Accent color</h2><div class="swatches">${Object.entries(colors)
    .map(
      ([name, color]) =>
        `<button style="--swatch:${color}" aria-label="${name}" title="${name}" aria-pressed="${color === data.design.color}" data-action="color" data-color="${color}">${icon('check')}</button>`,
    )
    .join('')}</div>
  ${select('font', 'Font family', 'font-family')}
  <div class="font-proof" aria-hidden="true">${data.profile.fullName.trim() ? `<span translate="no">${escape(data.profile.fullName)}</span>` : 'Your name'}</div>
  ${
    cover
      ? ''
      : `<div class="section-look">${select('heading', 'Section headings', 'heading-style')}
    <label><input type="checkbox" id="section-icons" ${data.design.icons ? 'checked' : ''}>Show section icons</label></div>`
  }
  ${slider('size', 'Font size', 13, 18)}${slider('gap', 'Section spacing', 14, 40)}${slider('margin', 'Page margins', 32, 74)}
  ${slider('leading', 'Line spacing', 1.2, 1.7, 0.05, '×', 1.5)}${slider('tracking', 'Letter spacing', -0.02, 0.05, 0.005, ' em', 0)}
  ${select('portrait', 'Photo shape', 'portrait-shape')}
  <button class="btn wide" data-action="photo">${icon('photo')}Profile photo</button>
  ${data.photo ? `<label class="design-switch"><input type="checkbox" data-setting="hidePhoto" ${data.design.hidePhoto ? 'checked' : ''}>Hide photo</label><p class="fine">Hidden photos stay in your editable backup.</p>` : ''}
  <button class="btn text-btn wide" data-action="reset-style">${icon('reset')}Reset design</button>`
}

// Keep the focused DOM node alive while typing. Only structural edits rebuild the fields.
export const fields = new Map<string, Binding>()
export const setters = new Map<string, (value: string) => void>()
function field(
  id: string,
  value: string,
  hint: string,
  set: (v: string) => void,
  cls: string,
  owner: Formatted,
  key: string,
  multiline = false,
  accessibleName = hint,
) {
  const binding = { owner, key, value }
  fields.set(id, binding)
  setters.set(id, (text) => {
    binding.value = text
    set(text)
  })
  return `<div class="field ${cls}" data-field="${escape(id)}" data-hint="${escape(hint)}" role="textbox" aria-label="${escape(accessibleName)}" aria-multiline="${multiline}" contenteditable="plaintext-only" spellcheck="false">${renderMarks(value, marks(binding), escape)}</div>`
}

function personal(data: Resume) {
  const p = data.profile
  const detail = (key: keyof typeof p, label: string) =>
    field(key, p[key], label, (v) => (p[key] = v), key, data, key)
  const photo = data.photo ? `<img alt="Profile" src="${escape(data.photo)}">` : icon('addPhoto')
  const contacts = { email: 'Email', phone: 'Phone', address: 'City, State', website: 'Website' }
  return `<section data-id="profile" class="unit personal">
    <div class="identity">
      ${data.design.hidePhoto ? '' : `<button class="portrait ${!data.photo ? 'empty' : ''}" data-action="photo" aria-label="Profile photo">${photo}</button>`}
      <div>${detail('fullName', 'Your name')}${detail('role', 'Target job title')}</div>
    </div>
    <div class="contacts">${(Object.keys(contacts) as (keyof typeof contacts)[])
      .map((key) => `<div class="contact">${icon(key)}${detail(key, contacts[key])}</div>`)
      .join('')}</div>
    </section>`
}

// A renamed section reverts to the generic project hints. Switching
// designs leaves these expectations intact, just like the section label.
export const projectPrompts: Record<string, string[]> = Object.create(null)
for (const [en, id, ...prompts] of [
  ['Publications', 'Publikasi', 'Publication title', 'Journal or publisher', 'Authors'],
  ['Credits', 'Kredit produksi', 'Production', 'Role or credit', 'Company or director'],
  ['Selected stories', 'Artikel pilihan', 'Story title', 'Publication'],
  ['Board service', 'Pengalaman dewan', 'Board role', 'Organization'],
  ['Engineering projects', 'Proyek teknik', 'Project name', 'Team or client'],
  ['Programs', 'Program', 'Program name', 'Organization'],
  ['Selected work', 'Karya pilihan', 'Work title', 'Client'],
  ['Selected projects', 'Proyek pilihan', 'Project title', 'Client'],
])
  projectPrompts[en] = projectPrompts[id] = prompts

function sectionLabels(s: Section) {
  const single = isText(s.kind)
  const label = s.label || kinds[s.kind]
  const prompts = s.kind === 'project' ? projectPrompts[label] : undefined
  const hints = {
    title:
      prompts?.[0] ??
      (s.kind === 'school'
        ? 'Degree'
        : s.kind === 'work' || s.kind === 'volunteer'
          ? 'Position held'
          : 'Title'),
    subtitle:
      prompts?.[1] ?? (s.kind === 'school' ? 'School' : s.kind === 'work' ? 'Company' : 'Organization'),
    location: prompts?.[2] ?? 'Location',
    dates: 'Dates',
  }
  const body = single ? 'Write your ' + label.toLowerCase() : 'Add a highlight'
  const context = (i: number) => label + ', entry ' + (i + 1)
  return {
    single,
    label,
    hints,
    body,
    add: 'Add entry to ' + label,
    manage: 'Manage ' + label,
    entry: (i: number) => 'Manage entry ' + (i + 1) + ' in ' + label,
    detail: (hint: string, i: number) => hint + ', ' + context(i),
    line: (i: number, j: number) => (single ? body : body + ', bullet ' + (j + 1) + ' in ' + context(i)),
    bullet: (i: number, j: number) => 'Manage bullet ' + (j + 1) + ' in ' + context(i),
  }
}

// Keep editable nodes, bindings and selection intact when a heading changes.
export function refreshSectionLabels(heading: HTMLElement, s: Section) {
  const part = heading.closest('.part')
  if (!part || !s) return
  const names = sectionLabels(s)
  const button = (el: HTMLElement, title: string) => {
    el.title = title
    el.setAttribute('aria-label', title)
  }
  heading.setAttribute('aria-label', names.label)
  button($('[data-action=section-menu]', part), names.manage)
  if (!names.single) button($('[data-action=add-entry]', part), names.add)
  for (const row of all('.record:not(.record-hidden)', part)) {
    const i = Number(row.dataset.entry)
    if (!names.single) {
      button($('[data-action=entry-menu]', row), names.entry(i))
      for (const [key, hint] of Object.entries(names.hints)) {
        const el = $('.field.' + key, row)
        el.dataset.hint = hint
        el.setAttribute('aria-label', names.detail(hint, i))
      }
    }
    for (const line of all('[data-line]', row)) {
      const j = Number(line.dataset.line)
      const el = $('.body', line)
      el.dataset.hint = names.body
      el.setAttribute('aria-label', names.line(i, j))
      if (!names.single) button($('[data-action=line-menu]', line), names.bullet(i, j))
    }
  }
}

function renderSection(s: Section) {
  const names = sectionLabels(s)
  const { single, hints } = names
  const heading = field(
    s.id,
    s.label,
    kinds[s.kind],
    (v) => (s.label = v),
    'section-name',
    s,
    'label',
    false,
    names.label,
  )
  return `<section data-id="${escape(s.id)}" class="part" ${s.column ? 'data-column="' + s.column + '"' : ''}>
    <div class="unit heading" data-keep>
      <div class="heading-label"><span class="heading-icon" aria-hidden="true">${icon(s.kind)}</span>${heading}</div><div class="rule"></div>
      <div class="inline-tools">
        ${single ? '' : tool('add-entry', 'plus', names.add)}
        ${tool('section-menu', 'more', names.manage)}
      </div>
    </div>
    ${s.entries
      .map((item, i) => {
        const base = s.id + '-' + i + '-'
        const detail = (key: keyof typeof hints) =>
          field(
            base + key,
            item[key],
            hints[key],
            (v) => (item[key] = v),
            key,
            item,
            key,
            false,
            names.detail(hints[key], i),
          )
        if (item.hidden)
          return `<div class="record record-hidden unit" data-entry="${i}"><button class="unhide-entry" data-action="hide-entry">${icon('hidden')} Show ${escape(item.title || 'hidden entry')}</button></div>`
        const start = single
          ? ''
          : `<div class="unit entry-head" ${item.lines.length ? 'data-keep' : ''}>
        ${s.kind === 'project' ? `<button type="button" class="project-media" data-action="project-media" aria-label="${item.image ? 'Project image' : 'Add project image'}">${item.image ? `<img class="project-image" alt="" width="84" height="56" src="${escape(item.image)}">` : icon('addPhoto')} </button>` : ''}
        <div class="job">${detail('title')}${detail('dates')}</div>
        <div class="company">${detail('subtitle')}<span class="dot"></span>${detail('location')}</div>
        <div class="inline-tools">${tool('entry-menu', 'more', names.entry(i))}</div>
      </div>`
        return `<div class="record" data-entry="${i}">${start}${item.lines
          .map(
            (line, j) =>
              `<div class="unit paragraph ${single ? 'plain' : 'bullet'}" data-line="${j}">
          ${single ? '' : '<span class="dot"></span>'}
          ${field(base + j, line, names.body, (v) => (item.lines[j] = v), 'body', item, String(j), true, names.line(i, j))}
          ${single ? '' : `<div class="inline-tools">${tool('line-menu', 'more', names.bullet(i, j))}</div>`}
        </div>`,
          )
          .join('')}</div>`
      })
      .join('')}
  </section>`
}

export function render(data: Resume, cover = false) {
  setters.clear()
  fields.clear()
  if (cover)
    return (
      personal(data) +
      letterKeys
        .map((key) => {
          const id = 'letter.' + key
          return `<div class="unit paragraph letter-${key}" ${key === 'greeting' ? 'data-keep' : ''}>${field(id, data.letter?.[key] ?? '', letterLabels[key], (v) => ((data.letter ??= emptyLetter())[key] = v), 'body', data, id, true)}</div>`
        })
        .join('')
    )
  return (
    personal(data) +
    data.sections
      .filter((s) => !s.hidden)
      .map(renderSection)
      .join('')
  )
}
