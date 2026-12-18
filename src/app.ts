import { createResume, entry, History, isText, kinds, section, type Kind, type Resume } from './model'
import { $, all, choice, contents, design, escape, gallery, icon, render, setters, tool } from './ui'
import { applyStyle, changeZoom, pages, paginate, queueLayout, resize, resume, workspace } from './layout'

import { includesExample, isEditedExample, LIMITS } from './backup'
import { getTemplate, library } from './library'
import { prepareTemplate } from './templates'
import { guidance, reviewHtml, previewText } from './review'
import './workspace.css'
import { initTouch, editOnPhone } from './touch'
import { readCaret, restoreCaret, type Caret } from './selection'

type EditorPosition = { field: string; caret?: Caret; top: number; left: number }
let history = new History<EditorPosition>()
const dialog = $<HTMLDialogElement>('dialog')
const panel = $('#controls')
const photoInput = $<HTMLInputElement>('#photo-file')
const btn = (action: string) => $<HTMLButtonElement>('[data-action="' + action + '"]')
let data: Resume
let designing = false,
  preview = false,
  exporting = false,
  tip = true
let toastTimer = 0
let trial: { design: Resume['design'] } | undefined
let previewOrigin: EditorPosition
let lastField = ''
let lastCaret: Caret | undefined
let beforeInput: EditorPosition | undefined
let loaded = false
try {
  tip = !localStorage.getItem('resumesuper:tip')
} catch {
  /* local preferences are optional */
}

for (const i of all('[data-icon]')) i.outerHTML = icon(i.dataset.icon as Parameters<typeof icon>[0])

const files = library({
  modal,
  toast,
  open(next, focus) {
    data = next
    lastField = ''
    lastCaret = beforeInput = undefined
    history = new History()
    btn('undo').disabled = btn('redo').disabled = true
    if (preview) setPreview(false)
    setPanel(false)
    designing = false
    draw()
    workspace.scrollTo(0, 0)
    if (focus) focusField('fullName')
  },
})
function changed() {
  btn('undo').disabled = !history.past.length
  btn('redo').disabled = !history.future.length
  files.session.change(data)
}

function toast(message: string) {
  const el = $('#toast')
  el.textContent = message
  el.hidden = false
  clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => (el.hidden = true), 3300)
}
function sidebar() {
  panel.innerHTML = designing ? design(data) : contents(data, files.session.draft.sample)
  if (!tip) $('#hint')?.remove()
  btn('content').setAttribute('aria-pressed', String(!designing))
  btn('design').setAttribute('aria-pressed', String(designing))
}
function draw() {
  $('#doc-title').textContent =
    files.session.draft.sample && data.name === 'My Resume' ? 'Example' : data.name
  sidebar()
  resume.innerHTML = render(data)
  if (preview) lockFields(true)
  prepareTemplate(data)
  applyStyle(data.design)
  paginate()
}
function update(action: () => void, target?: string, origin = position()) {
  const focused = document.activeElement as HTMLElement
  const currentAction = focused.dataset.action
  const parent = focused.closest<HTMLElement>('[data-id]')
  const entryId = parent && context(focused).record?.id
  const index = parent && data.sections.findIndex((s) => s.id === parent.dataset.id)
  history.checkpoint(data, origin)
  action()
  changed()
  draw()
  if (target) return focusField(target)
  if (!currentAction || focused.isConnected) return
  if (parent && index !== null && index >= 0) {
    const section =
      data.sections.find((s) => s.id === parent.dataset.id) ??
      data.sections[Math.min(index, data.sections.length - 1)]
    if (!section) return btn('add-section').focus()
    const id = CSS.escape(section.id)
    let match: HTMLElement | undefined
    if (parent.matches('.nav-row'))
      match = $('.nav-row[data-id="' + id + '"] [data-action="' + currentAction + '"]')
    else {
      const at = section.entries.findIndex((e) => e.id === entryId)
      const entry = $('.part[data-id="' + id + '"] [data-entry="' + at + '"]')
      if (entry) match = $('[data-action="entry-menu"],[data-action="hide-entry"]', entry)
      match ??= $('.part[data-id="' + id + '"] [data-action="section-menu"]')
    }
    ;(match ?? $('.nav-row[data-id="' + id + '"] .jump'))?.focus({ preventScroll: true })
  } else {
    const key = ['color', 'paper'].find((k) => focused.dataset[k])
    const selector =
      '[data-action="' +
      currentAction +
      '"]' +
      (key ? '[data-' + key + '="' + focused.dataset[key] + '"]' : '')
    $(selector)?.focus({ preventScroll: true })
  }
}
function setPanel(open: boolean) {
  document.body.classList.toggle('panel', open)
  $('#workspace').inert = open
  $('.bar').inert = open || !!trial
  $('#notice').inert = open || !!trial
  btn('open-panel').setAttribute('aria-expanded', String(open))
  if (open) btn(designing ? 'design' : 'content').focus()
}
function closePanel() {
  setPanel(false)
  btn('open-panel').focus()
}
matchMedia('(max-width: 960px)').addEventListener('change', (event) => {
  if (!event.matches) setPanel(false)
  else if (!workspace.inert && $('#sidebar').contains(document.activeElement)) closePanel()
})

function position(el = document.activeElement as HTMLElement | null): EditorPosition {
  const field = el?.dataset.field
  return {
    field: field ?? lastField,
    caret: field ? readCaret(el!) : lastCaret,
    top: workspace.scrollTop,
    left: workspace.scrollLeft,
  }
}
function restorePosition(origin: EditorPosition) {
  const field = $('[data-field="' + CSS.escape(origin.field) + '"]', resume)
  if (workspace.inert) {
    if (!$('#sidebar').contains(document.activeElement)) btn(designing ? 'design' : 'content').focus()
  } else if (field) {
    field.focus({ preventScroll: true })
    if (origin.caret) restoreCaret(field, origin.caret)
  }
  workspace.scrollTo(origin.left, origin.top)
  return !!field
}
function focusField(id: string) {
  setPanel(false)
  const el = $('[data-field="' + CSS.escape(id) + '"]', resume)
  if (!el) return
  if (editOnPhone(el)) return
  el.focus({ preventScroll: true })
  el.scrollIntoView({ block: 'center', inline: 'nearest' })
  const range = new Range()
  range.selectNodeContents(el)
  getSelection()?.removeAllRanges()
  getSelection()?.addRange(range)
}
function travel(redo: boolean) {
  if (preview || exporting) return
  const next = history.step(data, position(), redo)
  if (!next) return
  data = next.data
  changed()
  draw()
  if (!restorePosition(next.position) && document.activeElement === document.body)
    btn(redo ? 'undo' : 'redo').focus()
  toast(redo ? 'Change redone.' : 'Change undone.')
}
function modal(title: string, html: string) {
  dialog.innerHTML = `<header><h2 id="dialog-title">${escape(title)}</h2>${tool('close', 'x', 'Close')}</header>${html}`
  dialog.scrollTop = 0
  if (!dialog.open) dialog.showModal()
  else $('header button', dialog).focus({ preventScroll: true })
}
function lockFields(on: boolean) {
  resume.setAttribute('aria-label', on ? 'Resume preview' : 'Editable resume')
  for (const field of all('.field', resume)) {
    field.contentEditable = on ? 'false' : 'plaintext-only'
    // Expose the actual document text in preview, including to assistive technology.
    if (on) {
      field.dataset.editLabel = field.getAttribute('aria-label')!
      field.removeAttribute('aria-label')
      field.removeAttribute('aria-multiline')
      field.removeAttribute('role')
    } else {
      field.setAttribute('aria-label', field.dataset.editLabel!)
      field.setAttribute('aria-multiline', String(field.matches('.body')))
      field.setAttribute('role', 'textbox')
      delete field.dataset.editLabel
    }
  }
  for (const button of all('button', resume)) button.inert = on
}
function setPreview(on: boolean) {
  if (on) previewOrigin = position()
  preview = on
  document.body.classList.toggle('previewing', on)
  setPanel(false)
  resume.classList.toggle('preview', on)
  lockFields(on)
  const label = on ? 'Back to editor' : 'Preview'
  btn('preview').innerHTML = icon(on ? 'back' : 'eye') + '<span>' + label + '</span>'
  btn('preview').setAttribute('aria-label', label)
  paginate()
  workspace.scrollTo(0, 0)
}

function chooseTemplate() {
  modal(
    'Choose a template',
    '<p>Try a design on your own text before applying it.</p>' + gallery(data.design.template),
  )
}

async function tryDesign(template?: string) {
  setPreview(true)
  paginate()
  const originalPages = pages
  const design = { ...data.design }
  trial = { design }
  document.body.classList.add('trying')
  const banner = $('#trial')
  banner.hidden = false
  banner.innerHTML = '<span>Preparing preview…</span>'
  $('.bar').inert = true
  $('#notice').inert = true
  const current = trial
  if (template) {
    design.template = template
    applyStyle(design)
    paginate()
    await document.fonts.ready
    if (trial !== current) return
    paginate()
  } else {
    for (const next of [
      { gap: Math.min(18, design.gap) },
      { margin: Math.min(38, design.margin) },
      { size: Math.min(14, design.size) },
    ]) {
      Object.assign(design, next)
      applyStyle(design)
      paginate()
      if (pages < originalPages) break
    }
    if (pages >= originalPages) {
      endTrial(false)
      toast('Your words need this space. We kept the original design.')
      return
    }
  }
  const label = template ? getTemplate(template).name : 'Tighter spacing'
  const settings = { gap: 'Section spacing', margin: 'Margins', size: 'Type' }
  const changes = (Object.keys(settings) as (keyof typeof settings)[])
    .filter((key) => design[key] !== data.design[key])
    .map((key) => ' · ' + settings[key] + ' ' + data.design[key] + ' → ' + design[key] + ' px')
    .join('')
  banner.innerHTML = `<span><b>${label}</b> · ${originalPages} → ${pages} page${pages === 1 ? '' : 's'}${changes}</span><button class="btn" data-action="cancel-design">Cancel</button><button class="btn primary" data-action="apply-design">Apply</button>`
  btn('apply-design').focus({ preventScroll: true })
}
function endTrial(apply: boolean) {
  const current = trial
  if (!current) return
  trial = undefined
  document.body.classList.remove('trying')
  $('#trial').hidden = true
  $('#trial').innerHTML = ''
  setPreview(false)
  if (apply && JSON.stringify(data.design) !== JSON.stringify(current.design))
    update(() => (data.design = current.design), undefined, previewOrigin)
  else {
    applyStyle(data.design)
    paginate()
  }
  if (!restorePosition(previewOrigin)) {
    const fallback = btn('open-panel').offsetWidth ? 'open-panel' : designing ? 'templates' : 'review'
    btn(fallback).focus({ preventScroll: true })
  }
}

resume.addEventListener('focusout', (event) => {
  const el = event.target as HTMLElement
  if (el.dataset.field === lastField) lastCaret = readCaret(el)
})
resume.addEventListener('focusin', (event) => {
  const el = event.target as HTMLElement
  if (!el.dataset.field) return
  lastField = el.dataset.field
  lastCaret = undefined
  const guide = $('#guide-text')
  if (guide) guide.textContent = guidance(el)
})
resume.addEventListener('input', (event) => {
  const el = event.target as HTMLElement
  const id = el.dataset.field!
  const set = setters.get(id)
  if (!set) return
  // Browsers represent pasted newlines as either text, divs or br elements.
  // Store the visual lines as text so pagination and reload see identical data.
  if (!(event as InputEvent).isComposing && el.querySelector(':scope > :not([data-split])')) {
    for (const spacer of all('[data-split]', el)) spacer.remove()
    const text = el.textContent ? el.innerText.replace(/\r/g, '') : ''
    el.textContent = el.classList.contains('body') ? text : text.replace(/\n/g, ' ')
    const range = new Range()
    range.selectNodeContents(el)
    range.collapse(false)
    getSelection()?.removeAllRanges()
    getSelection()?.addRange(range)
  }
  const text = el.textContent || ''
  const limit = el.classList.contains('body') ? LIMITS.line : LIMITS.field
  const origin = beforeInput?.field === id ? beforeInput : position(el)
  beforeInput = undefined
  if (text.length > limit) {
    draw()
    restorePosition(origin)
    toast('This field is too long. Your previous text is still here.')
    return
  }
  history.checkpoint(data, origin, id)
  set(text)
  if (!text && !(event as InputEvent).isComposing) el.replaceChildren()
  if (el.classList.contains('section-name')) sidebar()
  changed()
  queueLayout()
})
// Plain text only. Avoid rich clipboard markup or block-level children.
resume.addEventListener('paste', (e) => {
  const el = (e.target as HTMLElement).closest('.field')
  if (!el || !e.clipboardData || preview) return
  e.preventDefault()
  const text = e.clipboardData.getData('text/plain').replace(/\r\n?/g, '\n').replaceAll('\t', ' ')
  insertPlainText(el as HTMLElement, el.classList.contains('body') ? text.trim() : text.replace(/\n/g, ' '))
})

function insertPlainText(field: HTMLElement, text: string) {
  const selection = getSelection()
  if (!selection?.rangeCount) return
  const range = selection.getRangeAt(0)
  if (!text || !field.contains(range.commonAncestorContainer)) return
  const limit = field.classList.contains('body') ? LIMITS.line : LIMITS.field
  if ((field.textContent?.length ?? 0) - range.toString().length + text.length > limit) {
    toast('Too much text to paste here. Try a shorter selection.')
    return
  }
  beforeInput = position(field)
  range.deleteContents()
  const node = document.createTextNode(text)
  range.insertNode(node)
  selection.collapse(node, node.length)
  field.normalize()
  field.dispatchEvent(new InputEvent('input', { bubbles: true }))
}

function context(el: HTMLElement) {
  const id = el.closest<HTMLElement>('[data-id]')?.dataset.id || ''
  const index = data.sections.findIndex((s) => s.id === id)
  const section = data.sections[index]
  const at = Number(el.closest<HTMLElement>('[data-entry]')?.dataset.entry || 0)
  const line = Number(el.closest<HTMLElement>('[data-line]')?.dataset.line || 0)
  return { id, index, at, line, section, record: section?.entries[at] }
}
let active: ReturnType<typeof context>
function lineBreak(el: HTMLElement, back: boolean) {
  const { id, at, line, record } = context(el)
  const target = id + '-' + at + '-'
  if (back) {
    update(() => record.lines.splice(line, 1), line ? target + (line - 1) : target + 'title')
    getSelection()?.collapseToEnd()
    return
  }
  if (record.lines.length >= LIMITS.lines) return toast('This entry has reached its bullet limit.')
  const range = getSelection()?.getRangeAt(0)
  if (!range) return
  const start = range.cloneRange()
  start.selectNodeContents(el)
  start.setEnd(range.startContainer, range.startOffset)
  const before = start.toString()
  const after = record.lines[line].slice(before.length + range.toString().length)
  update(() => record.lines.splice(line, 1, before, after), target + (line + 1))
  getSelection()?.collapseToStart()
}
resume.addEventListener('beforeinput', (event) => {
  const e = event as InputEvent
  if (e.isComposing) return
  const el = e.target as HTMLElement
  beforeInput = position(el)
  const enter = ['insertParagraph', 'insertLineBreak'].includes(e.inputType)
  const back = e.inputType === 'deleteContentBackward' && !el.textContent
  if ((enter || back) && el.closest('.bullet')) {
    e.preventDefault()
    lineBreak(el, back)
    beforeInput = undefined
  } else if (enter) {
    e.preventDefault()
    if (el.classList.contains('body')) insertPlainText(el, '\n')
    else el.blur()
  }
})
panel.addEventListener('input', (e) => {
  const input = e.target as HTMLInputElement
  const setting = input.dataset.setting as 'margin' | 'gap' | 'size'
  if (!setting) return
  history.checkpoint(data, position(), setting)
  data.design[setting] = input.valueAsNumber
  $('output', input.parentElement!).textContent = input.value + ' px'
  applyStyle(data.design)
  changed()
  queueLayout()
})
dialog.addEventListener('click', (e) => {
  if (e.target === dialog) dialog.close()
})
dialog.addEventListener('submit', (e) => {
  e.preventDefault()
  const name = $<HTMLInputElement>('#rename-input').value.trim()
  if (name) {
    dialog.close()
    update(() => (data.name = name))
  }
})

document.addEventListener('keydown', (e) => {
  if (e.key === 'Tab') $('#toast').hidden = true
  if (!loaded || files.busy || document.querySelector('dialog[open]') || exporting || e.isComposing) return
  if (trial) {
    if (e.key === 'Escape') endTrial(false)
    return
  }
  if (e.key === 'Escape') {
    if (workspace.inert) closePanel()
    else if (preview) {
      setPreview(false)
      if (!restorePosition(previewOrigin)) btn('preview').focus()
    } else (document.activeElement as HTMLElement)?.blur()
  }
  if (e.ctrlKey || e.metaKey) {
    const key = e.key.toLowerCase()
    if (key === 'z' || key === 'y') {
      e.preventDefault()
      travel(key === 'y' || e.shiftKey)
    }
    if (key === 'p') {
      e.preventDefault()
      requestExport('print')
    }
    if (key === 's') {
      e.preventDefault()
      void files.session.flush()
    }
  }
})
function move<T>(list: T[], from: number, to: number) {
  if (to >= 0 && to < list.length) list.splice(to, 0, list.splice(from, 1)[0])
}

document.addEventListener('click', (e) => {
  const el = (e.target as HTMLElement).closest<HTMLElement>('[data-action]')
  if (!el || exporting || !loaded || files.busy) return
  const action = el.dataset.action!
  if (dialog.open) dialog.close()
  if (el.closest('[data-id]')) active = context(el)
  const { id, section: s, index, record, at, line } = active || {}
  switch (action) {
    case 'close':
      break
    case 'templates':
      chooseTemplate()
      break
    case 'try-template':
      void tryDesign(el.dataset.template)
      break
    case 'try-fit':
      void tryDesign()
      break
    case 'apply-design':
    case 'cancel-design':
      endTrial(action === 'apply-design')
      break
    case 'paper':
      update(() => (data.design.paper = el.dataset.paper === 'letter' ? 'letter' : 'a4'))
      break
    case 'review-end':
    case 'review-back':
    case 'review': {
      // Empty editor prompts can push real content onto a phantom extra page.
      const origin = position()
      resume.classList.add('preview')
      paginate()
      const outputPages = pages
      resume.classList.remove('preview')
      paginate()
      workspace.scrollTo(origin.left, origin.top)
      modal('Review your resume', reviewHtml(data, outputPages))
      break
    }
    case 'review-preview':
      setPreview(true)
      btn('preview').focus()
      break
    case 'fix':
      if (preview) setPreview(false)
      focusField(el.dataset.target!)
      break
    case 'plain-text':
      modal('Text order', previewText())
      break
    case 'confirm-download':
    case 'confirm-print':
      finishExport(action === 'confirm-print' ? 'print' : 'download')
      break
    case 'retry-download': {
      const photo = $<HTMLImageElement>('.portrait img')
      if (photo && !photo.naturalWidth) photo.src = photo.src
      void download()
      break
    }
    case 'rename':
      modal(
        'Rename resume',
        `<form><input id="rename-input" aria-label="Resume name" required maxlength="80" value="${escape(data.name)}"><button class="btn primary wide">Save name</button></form>`,
      )
      $<HTMLInputElement>('#rename-input').select()
      break
    case 'open-panel':
      setPanel(true)
      break
    case 'close-panel':
      closePanel()
      break
    case 'content':
    case 'design':
      designing = action === 'design'
      sidebar()
      break
    case 'dismiss':
      tip = false
      $('#hint').remove()
      try {
        localStorage.setItem('resumesuper:tip', '1')
      } catch {
        /* optional preference */
      }
      break
    case 'jump': {
      if (s?.hidden) {
        toast('This section is hidden. Use the eye button to show it.')
        el.parentElement?.querySelector<HTMLElement>('[data-action="visibility"]')?.focus()
        break
      }
      const first = s?.entries.findIndex((item) => !item.hidden)
      focusField(
        id === 'profile'
          ? 'fullName'
          : first === -1
            ? id
            : id + '-' + first + '-' + (isText(s.kind) ? '0' : 'title'),
      )
      break
    }
    case 'add-section':
      modal(
        'Add section',
        (Object.keys(kinds) as Kind[]).map((k) => choice('insert', k, kinds[k], `data-kind="${k}"`)).join(''),
      )
      break
    case 'insert': {
      if (data.sections.length >= LIMITS.sections) return toast('This resume has reached its section limit.')
      const item = section(el.dataset.kind as Kind)
      update(() => data.sections.push(item), item.id)
      break
    }
    case 'visibility':
      update(() => (s.hidden = !s.hidden))
      toast((s.label || kinds[s.kind]) + (s.hidden ? ' hidden.' : ' shown.'))
      break
    case 'section-menu':
      modal(
        s.label || kinds[s.kind],
        (!s.hidden && !isText(s.kind) ? choice('add-entry', 'plus', 'Add entry') : '') +
          (index > 0 ? choice('up', 'up', 'Move up') : '') +
          (index < data.sections.length - 1 ? choice('down', 'down', 'Move down') : '') +
          (s.hidden
            ? ''
            : s.entries
                .map((item, i) =>
                  item.hidden
                    ? choice(
                        'show-entry',
                        'eye',
                        'Show ' + (item.title || 'entry ' + (i + 1)),
                        `data-index="${i}"`,
                      )
                    : '',
                )
                .join('')) +
          choice('visibility', s.hidden ? 'eye' : 'hidden', s.hidden ? 'Show section' : 'Hide section') +
          choice('delete-section', 'delete', 'Remove section'),
      )
      break
    case 'up':
    case 'down':
      update(() => move(data.sections, index, index + (action === 'up' ? -1 : 1)))
      toast((s.label || kinds[s.kind]) + ' moved ' + action + '.')
      break
    case 'delete-section':
      update(() => data.sections.splice(index, 1))
      toast('Section removed. Use Undo to restore it.')
      break
    case 'add-entry':
      if (s.hidden) return toast('Show this section before adding an entry.')
      if (s.entries.length >= LIMITS.entries) return toast('This section has reached its entry limit.')
      update(
        () => {
          s.entries.push(entry(s.kind))
        },
        id + '-' + s.entries.length + '-title',
      )
      break
    case 'entry-menu':
      modal(
        record.title || 'Entry',
        choice('add-line', 'line', 'Add bullet') +
          choice('duplicate-entry', 'copy', 'Duplicate entry') +
          choice('hide-entry', 'hidden', 'Hide entry') +
          (at ? choice('entry-up', 'up', 'Move up') : '') +
          (at < s.entries.length - 1 ? choice('entry-down', 'down', 'Move down') : '') +
          choice('delete-entry', 'delete', s.entries.length > 1 ? 'Remove entry' : 'Clear entry'),
      )
      break
    case 'entry-up':
    case 'entry-down':
      update(() => move(s.entries, at, at + (action === 'entry-up' ? -1 : 1)))
      break
    case 'duplicate-entry': {
      if (s.entries.length >= LIMITS.entries) return toast('This section has reached its entry limit.')
      const copy = structuredClone(record)
      copy.id = crypto.randomUUID()
      update(() => s.entries.splice(at + 1, 0, copy), id + '-' + (at + 1) + '-title')
      break
    }
    case 'hide-entry':
      update(() => (record.hidden = !record.hidden))
      toast(record.hidden ? 'Entry hidden. You can show it again in the editor.' : 'Entry shown.')
      break
    case 'show-entry':
      update(() => (s.entries[Number(el.dataset.index)].hidden = false))
      toast('Entry shown.')
      break
    case 'delete-entry':
      update(() => {
        if (s.entries.length > 1) s.entries.splice(at, 1)
        else s.entries[0] = entry(s.kind)
      })
      break
    case 'line-menu':
      modal(
        'Bullet',
        choice('insert-line', 'plus', 'Add bullet below') + choice('delete-line', 'delete', 'Remove bullet'),
      )
      break
    case 'add-line':
    case 'insert-line': {
      if (record.lines.length >= LIMITS.lines) return toast('This entry has reached its bullet limit.')
      const i = action === 'add-line' ? record.lines.length : line + 1
      update(() => record.lines.splice(i, 0, ''), id + '-' + at + '-' + i)
      break
    }
    case 'delete-line':
      update(() => record.lines.splice(line, 1))
      break
    case 'color':
      update(() => (data.design.color = el.dataset.color!))
      break
    case 'reset-style':
      update(
        () =>
          (data.design = {
            ...createResume(false).design,
            template: data.design.template,
            paper: data.design.paper,
          }),
      )
      break
    case 'photo':
      modal(
        'Profile photo',
        '<p>Choose a JPG, PNG or WebP. The photo is cropped to a square and saved in this browser.</p>' +
          choice('upload', 'addPhoto', data.photo ? 'Replace photo' : 'Add photo') +
          (data.photo ? choice('delete-photo', 'delete', 'Remove photo') : ''),
      )
      break
    case 'upload':
      photoInput.click()
      break
    case 'delete-photo':
      update(() => (data.photo = ''))
      break
    case 'help':
      modal(
        'Help & shortcuts',
        `<p>Click text to change it. Use the + beside a section heading for a new entry. Press Enter in a bullet to add another.</p>
        <p>Drag the six dots to reorder sections or click them for more options. Use the eye to hide a section without deleting it.</p>
        <p>Undo with Ctrl/⌘ Z. Redo with Ctrl/⌘ Shift Z.</p>
        <p>Your draft stays in this browser. Clearing site data removes it. Preview hides empty fields before export.</p>` +
          choice('options', 'settings', 'Document options'),
      )
      break
    case 'options':
      modal(
        'Document options',
        choice('rename', 'pencil', 'Rename resume') +
          choice('new', 'fresh', 'New resume') +
          choice('tailor', 'copy', 'Tailor a copy') +
          choice('backup', 'download', 'Download editable backup') +
          choice('restore', 'upload', 'Restore from backup') +
          choice('library', 'library', 'My resumes') +
          choice('sample', 'reset', 'Open example') +
          choice('print', 'print', 'Print or save as PDF'),
      )
      break
    case 'undo':
    case 'redo':
      travel(action === 'redo')
      break
    case 'in':
    case 'out':
    case 'fit':
    case 'reset-zoom':
      changeZoom(action)
      break
    case 'preview':
      setPreview(!preview)
      if (!preview) restorePosition(previewOrigin)
      break
    case 'print':
    case 'download':
      requestExport(action)
      break
    default:
      files.run(action, el)
  }
})

photoInput.addEventListener('change', async () => {
  const current = data
  const file = photoInput.files?.[0]
  if (!file) return
  photoInput.value = ''
  if (file.size > 10_000_000) {
    toast('Please choose a photo under 10 MB.')
    return
  }
  try {
    const img = await createImageBitmap(file)
    const size = Math.min(img.width, img.height)
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 384
    const pen = canvas.getContext('2d')!
    pen.fillStyle = 'white'
    pen.fillRect(0, 0, 384, 384)
    pen.drawImage(img, (img.width - size) / 2, (img.height - size) / 2, size, size, 0, 0, 384, 384)
    img.close()
    if (current !== data || exporting || files.busy) return toast('Please choose the photo again.')
    update(() => (data.photo = canvas.toDataURL('image/jpeg', 0.9)))
  } catch {
    toast('Could not load this photo. Try another JPG, PNG or WebP.')
  }
})

let dragging = false
panel.addEventListener('pointerdown', (e) => {
  const handle = (e.target as HTMLElement).closest<HTMLElement>('[data-handle]')
  if (!handle || e.button !== 0) return
  const row = handle.closest<HTMLElement>('.nav-row')!
  const rows = all('.nav-row:not([data-id="profile"])', panel)
  const from = rows.indexOf(row)
  let to = from
  const y = e.clientY
  const centers = rows.map((r) => r.getBoundingClientRect().top + r.offsetHeight / 2)
  handle.setPointerCapture(e.pointerId)
  const clear = () => rows.forEach((r) => r.classList.remove('before', 'after'))
  handle.onpointermove = (moveEvent) => {
    const delta = moveEvent.clientY - y
    if (!dragging && Math.abs(delta) < 5) return
    dragging = true
    row.classList.add('drag')
    row.style.transform = 'translateY(' + delta + 'px)'
    clear()
    to = centers.reduce(
      (best, c, i) =>
        Math.abs(c - moveEvent.clientY) < Math.abs(centers[best] - moveEvent.clientY) ? i : best,
      0,
    )
    if (to !== from) rows[to].classList.add(to > from ? 'after' : 'before')
  }
  handle.onpointerup = handle.onpointercancel = (end) => {
    clear()
    row.classList.remove('drag')
    row.style.transform = ''
    handle.onpointermove = null
    if (dragging) {
      handle.onclick = (click) => click.stopPropagation()
      setTimeout(() => (handle.onclick = null), 0)
      if (to !== from && end.type === 'pointerup') update(() => move(data.sections, from, to))
    }
    dragging = false
  }
})

window.addEventListener('beforeprint', () => {
  resume.classList.add('preview')
  paginate(true)
})
window.addEventListener('afterprint', () => {
  resume.classList.toggle('preview', preview)
  paginate()
})
function requestExport(mode: 'print' | 'download') {
  if (!all('.field:not(.section-name)', resume).some((field) => field.textContent?.trim())) {
    toast('Add your details before exporting.')
    return
  }
  const doc = files.session.draft
  if (doc.sample || doc.needsReview) {
    const original = createResume(true)
    if ((doc.needsReview || isEditedExample(data, original)) && includesExample(data, original)) {
      modal(
        'Check for sample details',
        '<p>This resume still contains example details. Check the photo, contact information and work history before sharing. You can also start a separate blank resume and keep these edits.</p>' +
          choice('close', 'pencil', 'Return to editing') +
          choice('new', 'fresh', 'Start a clean resume') +
          choice('confirm-' + mode, 'check', mode === 'print' ? 'Continue to print' : 'Continue to download'),
      )
      return
    }
  }
  finishExport(mode)
}
function finishExport(mode: 'print' | 'download') {
  if (mode === 'print') {
    setPanel(false)
    window.print()
  } else void download()
}
function exportMessage(error: unknown) {
  switch (error instanceof Error && error.message) {
    case 'Content outside the page':
      return 'Some content extends beyond the page. Adjust the layout and check the print preview.'
    case 'Browser font fallback required':
      return 'Some characters need fonts from your device. Choose Save as PDF in your browser and check the result.'
    case 'Font unavailable':
      return 'A font could not load. Retry when connected or check the fonts in your browser’s print preview.'
    case 'Photo unavailable':
      return 'The profile photo could not load. Try replacing or removing the photo before exporting.'
    default:
      return 'The exporter could not load everything it needs. Your draft is still here. Retry or use your browser’s print preview.'
  }
}
async function download() {
  exporting = true
  const button = btn('download')
  const restoreFocus = document.activeElement === button
  let recovery = ''
  button.disabled = true
  button.setAttribute('aria-busy', 'true')
  button.innerHTML = icon('spinner') + '<span>Exporting…</span>'
  resume.classList.add('preview')
  $('main').inert = true
  try {
    const [{ exportPdf }] = await Promise.all([
      import('./pdf'),
      document.fonts.ready,
      $<HTMLImageElement>('.portrait img')
        ?.decode()
        .catch(() => {
          throw new Error('Photo unavailable')
        }),
    ])
    paginate()
    await exportPdf(data.name)
    toast('Your PDF is ready.')
  } catch (error) {
    const retryable = !(
      error instanceof Error &&
      ['Browser font fallback required', 'Content outside the page'].includes(error.message)
    )
    recovery =
      '<p>' +
      exportMessage(error) +
      '</p>' +
      (retryable ? choice('retry-download', 'reset', 'Retry download') : '') +
      choice('confirm-print', 'print', 'Print or save as PDF')
  } finally {
    resume.classList.toggle('preview', preview)
    $('main').inert = false
    paginate()
    exporting = false
    button.disabled = false
    button.removeAttribute('aria-busy')
    button.innerHTML = icon('download') + '<span>Download PDF</span>'
    if (restoreFocus || recovery) button.focus({ preventScroll: true })
  }
  if (recovery) modal('Use browser PDF export', recovery)
}
resize()
initTouch((el, value) => {
  const { record, line } = context(el)
  update(() => record.lines.splice(line + 1, 0, value))
})
void files
  .start()
  .then(() => {
    loaded = true
    document.fonts.ready.then(queueLayout)
  })
  .catch(() => {
    $('#notice').hidden = false
    $('#notice').textContent =
      'Unable to open this draft. Reload to retry. Existing local files have not been replaced.'
  })
