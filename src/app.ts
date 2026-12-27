import { count } from './usage'
import { portfolio } from './catalog'
import { aiAvailable } from './ai-available'
import './editor.css'
import { t, savedLanguage, prepareLanguage } from './locale'
import { edited, marks, toggle, put, renderMarks, placeLine, spliceLines, splitLine } from './marks'
import { installGuidance } from './guidance'
import {
  createResume,
  emptyLetter,
  entry,
  History,
  isDesignChoice,
  isText,
  kinds,
  section,
  type Kind,
  type Resume,
} from './model'
import {
  $,
  all,
  choice,
  contents,
  design,
  escape,
  guide,
  icon,
  render,
  refreshSectionLabels,
  fields,
  setters,
  tool,
} from './ui'
import {
  applyStyle,
  changeZoom,
  pages,
  visiblePageText,
  paginate,
  queueLayout,
  resize,
  resume,
  workspace,
} from './layout'

import { includesExample, isEditedExample, LIMITS } from './backup'
import { getTemplate, library } from './library'
import { markBlank, standardDesign, prepareTemplate, isColumns, defaultColumn, templates } from './templates'
import './workspace.css'
import './workbench.css'
import './page-controls.css'
import './touch.css'
import './editing.css'
import './sidebar.css'
import { readCaret, restoreCaret, type Caret } from './selection'

if (import.meta.env.MODE === 'pages') count()

type EditorPosition = { cover: boolean; field: string; caret?: Caret; top: number; left: number }
let history = new History<EditorPosition>()
const dialog = $<HTMLDialogElement>('dialog')
const panel = $('#controls')
const companion = $('#companion')
const wide = matchMedia('(min-width: 1240px)')
let tab: 'content' | 'design' | 'utilities' = 'content'
let pinned = false
const pin = $('[data-action=pin-tools]')
const docked = () => wide.matches && pinned
function dockTools() {
  const focused = $(':focus', companion)
  if (docked() && tab === 'utilities') tab = 'content'
  if (docked()) $('main').append(companion)
  else if (companion.previousElementSibling !== panel) panel.after(companion)
  pin.hidden = !wide.matches
  $('span', pin).textContent = pinned ? 'Unpin actions' : 'Pin actions'
  selectTab()
  if (focused) {
    const fallback = btn('open-panel').offsetWidth ? 'open-panel' : 'utilities'
    const target = focused.offsetWidth ? focused : btn(fallback)
    target.focus({ preventScroll: true })
  }
}
function selectTab() {
  panel.hidden = tab === 'utilities'
  companion.hidden = !docked() && !panel.hidden
  btn('utilities').hidden = docked()
  for (const item of all('.tabs button'))
    item.setAttribute('aria-pressed', String(tab === item.dataset.action))
}
wide.addEventListener('change', dockTools)
// Keep a single pair of history controls, including across rotation. On
// phones they travel with the writing actions so save status stays legible.
const smallScreen = matchMedia(
  '(max-width: 760px) and (min-height: 501px), (max-width: 540px) and (min-height: 320px)',
)
function dockHistory() {
  const buttons = $('.history')
  const focused = buttons.querySelector<HTMLElement>(':focus')
  if (smallScreen.matches) $('.phone-start').append(buttons)
  else $('#preview').before(buttons)
  focused?.focus({ preventScroll: true })
}
smallScreen.addEventListener('change', dockHistory)
dockHistory()
const photoInput = $<HTMLInputElement>('#photo-file')
const btn = (action: string) => $<HTMLButtonElement>('[data-action="' + action + '"]')
let data: Resume
let checkFit: ((resume?: Resume) => void) | undefined
let cancelDrag: (() => void) | undefined
let preview = false,
  exporting = false,
  tip = true
let toastTimer = 0
let trial: { design: Resume['design']; originalPages: number } | undefined
let previewOrigin: EditorPosition
let lastField = ''
let lastCaret: Caret | undefined
let beforeInput: EditorPosition | undefined
let loaded = false,
  cover = false
try {
  tip = !localStorage.getItem('resumesuper:tip')
  pinned = !!localStorage.getItem('resumesuper:pin')
} catch {
  /* local preferences are optional */
}

dockTools()
for (const i of all('[data-icon]')) i.outerHTML = icon(i.dataset.icon as Parameters<typeof icon>[0])

const account = $('#ai-access')
account.hidden = !aiAvailable
window.addEventListener('ai-status', (event) => {
  const status = (event as CustomEvent).detail
  // Let the locale observer retain the original when switching languages.
  $('span', account).textContent = status ? 'AI account' : 'Sign in for AI'
  $('b', account).textContent = status?.remaining == null ? '' : status.remaining + '/3'
})

function showAccount(opener?: HTMLElement) {
  if (aiAvailable)
    loadTool('Sign in for AI', async () => {
      const { showAccount } = await import('./ai-account')
      return () => showAccount(opener)
    })
}

let inputs: typeof import('./editor-input')
const files = library({
  async prepare() {
    if (inputs) return
    const module = await import('./editor-input').catch(() => {
      throw new Error(
        t('The editor could not load. Reconnect and reload the page. Your saved work is still here.'),
      )
    })
    if (!inputs) {
      inputs = module
      installInputs()
    }
  },
  exportCopy: (standard) => requestExport(standard ? 'standard' : 'download'),
  importFile: openImport,
  modal,
  toast,
  target() {
    if (preview) return
    const control = $<HTMLInputElement | HTMLTextAreaElement>('#touch-editor :is(input,textarea)')
    if (control)
      return {
        field: control,
        caret: { anchor: control.selectionStart ?? 0, focus: control.selectionEnd ?? 0 },
      }
    const field = $('[data-field="' + CSS.escape(lastField) + '"]', resume)
    if (field?.getClientRects().length)
      return { field, caret: document.activeElement === field ? readCaret(field) : lastCaret }
  },
  insert(field, caret, text) {
    if (!field.isConnected) return
    if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) {
      if (field instanceof HTMLInputElement) text = text.replace(/\r\n?|\n/g, ' ')
      const start = caret?.anchor ?? field.value.length,
        end = caret?.focus ?? start
      if (field.value.length + text.length - (end - start) > field.maxLength) {
        const message = 'Too much text to paste here. Try a shorter selection.'
        const error = $('#touch-error')
        if (error) error.textContent = message
        else toast(message)
        return
      }
      field.setRangeText(text, start, end, 'end')
      field.dispatchEvent(new Event('input', { bubbles: true }))
      field.focus()
      return
    }
    setPanel(false)
    field.focus({ preventScroll: true })
    const end = field.textContent?.length ?? 0
    restoreCaret(field, caret ?? { anchor: end, focus: end })
    insertPlainText(field, field.matches('.body') ? text : text.replace(/[\r\n]/g, ' '), true)
    field.scrollIntoView({ block: 'nearest' })
  },
  canLeave: () =>
    !exporting && !trial && !cancelDrag && !$('#touch-editor, #smart-field, #tailor-copy[aria-busy=true]'),
  leave() {
    checkFit?.()
    setPanel(false)
    if (preview) setPreview(false)
    data = createResume(false)
    history = new History()
    lastField = ''
    active = context(resume)
    lastCaret = beforeInput = undefined
    fields.clear()
    setters.clear()
    resume.replaceChildren()
    panel.replaceChildren()
    $('#doc-title').textContent = ''
    $('#notice').hidden = true
    $('#toast').hidden = true
    dialog.replaceChildren()
    document.body.classList.remove('example-mode')
  },
  open(next, focus, letter) {
    checkFit?.()
    cover = !!letter
    data = next
    active = context(resume)
    lastField = ''
    lastCaret = beforeInput = undefined
    history = new History()
    btn('undo').disabled = btn('redo').disabled = true
    if (preview) setPreview(false)
    setPanel(false)
    tab = 'content'
    draw()
    workspace.scrollTo(0, 0)
    resize()
    if (focus) focusField('fullName')
    else if (letter) {
      if (btn('return-resume').offsetWidth) btn('return-resume').focus()
      else focusField('letter.date', false)
    } else if (loaded) btn('preview').focus({ preventScroll: true })
  },
})
function changed() {
  checkFit?.(data)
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
function standalone() {
  return files.session.draft.kind === 'letter'
}
function hasPhoto() {
  return !!data.photo && !data.design.hidePhoto
}
function renderPreviews(scope: HTMLElement) {
  if (!hasPhoto() && !hasDetails()) {
    const host = $('.paper-thumb:has(.paper-preview)', scope)
    if (host) host.innerHTML = `<img src="${guide(host.dataset.layout!, cover)}" alt="">`
    return
  }
  const doc = data
  void import('./paper-preview').then(
    ({ renderPaper }) => {
      if (!scope.isConnected || data !== doc || files.onDashboard || scope.closest('dialog:not([open])'))
        return
      for (const thumb of all('.paper-thumb', scope)) renderPaper(thumb, doc, thumb.dataset.layout!, cover)
    },
    () => {
      /* The layout guide remains available offline. */
    },
  )
}
let proofTimer = 0
function updateProof() {
  clearTimeout(proofTimer)
  const sample = $('.font-proof', panel)
  if (!sample) return
  sample.translate = false
  sample.textContent = data.profile.fullName.trim() || t('Your name')
  sample.style.fontFamily = getComputedStyle($('.fullName', resume)).fontFamily
  renderPreviews(panel)
}
function presets(restore?: string) {
  const host = $('#presets')
  if (!host) return
  void import('./style-presets').then(
    ({ setupPresets }) => {
      if (!host.isConnected) return
      setupPresets(host, data.design, (patch) => {
        if (files.busy || exporting || preview || dialog.open || !host.isConnected) return
        const key = patch.font ? 'data-style-preset' : 'data-spacing-preset'
        const value = $('[' + key + ']:focus', host)?.getAttribute(key)
        history.checkpoint(data, position())
        Object.assign(data.design, patch)
        changed()
        applyStyle(data.design)
        paginate()
        sidebar(value ? `[${key}="${value}"]` : undefined)
      })
      if (restore && document.activeElement === document.body)
        $(restore, host)?.focus({ preventScroll: true })
    },
    () => {
      /* Manual settings remain available offline. */
    },
  )
}
function sidebar(restore?: string) {
  cancelDrag?.()
  document.body.classList.toggle('tip-dismissed', !tip)
  panel.innerHTML =
    tab === 'design'
      ? design(data, cover, cover && !standalone())
      : contents(data, files.session.draft.sample, cover, standalone())
  if (tab === 'design') {
    updateProof()
    presets(restore)
  }
  $('[data-shortcut="tailor"] span', companion).textContent = standalone()
    ? 'Duplicate letter'
    : 'Make a copy'
  for (const button of all('.resume-only', companion)) button.hidden = cover
  selectTab()
  if (!tip) $('#hint')?.remove()
  if (tab === 'content' && lastField) {
    const field = $('[data-field="' + CSS.escape(lastField) + '"]', resume)
    if (field) indicateField(field)
  }
}
function draw() {
  $('#doc-title').textContent =
    files.session.draft.sample && data.name === 'My Resume' ? t('Example') : data.name
  $('#rename').title = standalone() ? 'Rename letter' : 'Rename resume'
  $('.letter-nav small').hidden = standalone()
  if (cover) $('span', btn('return-resume')).textContent = standalone() ? 'My documents' : 'Back to resume'
  resume.classList.toggle('letter', cover)
  $('span', btn('review-end')).textContent = cover ? 'Review cover letter' : 'Review resume'
  resume.innerHTML = render(data, cover)
  $('#sidebar [data-bullet-help]').hidden = true
  if (preview) lockFields(true)
  else resume.setAttribute('aria-label', cover ? 'Editable cover letter' : 'Editable resume')
  prepareTemplate(data)
  applyStyle(data.design)
  sidebar()
  paginate()
}
function update(action: () => void, target?: string, origin = position()) {
  const focused = document.activeElement as HTMLElement
  const currentAction = focused.dataset.action
  const parent = focused.closest<HTMLElement>('[data-id]')
  const entryId = parent && context(focused).record?.id
  const index = parent && data.sections.findIndex((s) => s.id === parent.dataset.id)
  const previous = fields.get(lastField)
  history.checkpoint(data, origin)
  action()
  changed()
  draw()
  // Array positions can be reused when an entry is moved or removed.
  const current = fields.get(lastField)
  if (previous && (current?.owner !== previous.owner || current.value !== previous.value)) {
    lastField = ''
    lastCaret = undefined
  }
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
    const next = match ?? $('.nav-row[data-id="' + id + '"] .jump')
    next?.focus({ preventScroll: !panel.contains(next) })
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
  if (open) btn(tab).focus()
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
    cover,
    field: field ?? lastField,
    caret: field ? readCaret(el!) : lastCaret,
    top: workspace.scrollTop,
    left: workspace.scrollLeft,
  }
}
function restorePosition(origin: EditorPosition) {
  const field = $('[data-field="' + CSS.escape(origin.field) + '"]', resume)
  if (workspace.inert) {
    if (!$('#sidebar').contains(document.activeElement)) btn(tab).focus()
  } else if (field) {
    field.focus({ preventScroll: true })
    if (origin.caret) restoreCaret(field, origin.caret)
  }
  workspace.scrollTo(origin.left, origin.top)
  return !!field
}
function focusField(id: string, select = true) {
  setPanel(false)
  const el = $('[data-field="' + CSS.escape(id) + '"]', resume)
  if (!el) return
  if (inputs.editOnPhone(el)) return
  el.focus({ preventScroll: true })
  el.scrollIntoView({ block: 'center', inline: 'nearest' })
  const range = new Range()
  range.selectNodeContents(el)
  if (!select) range.collapse(false)
  getSelection()?.removeAllRanges()
  getSelection()?.addRange(range)
}
function travel(redo: boolean) {
  if (preview || exporting) return
  const next = history.step(data, position(), redo)
  if (!next) return
  lastField = ''
  lastCaret = undefined
  cover = next.position.cover
  files.setLetter(cover)
  data = next.data
  changed()
  draw()
  if (!restorePosition(next.position) && document.activeElement === document.body)
    btn(redo ? 'undo' : 'redo').focus()
  toast(redo ? 'Change redone.' : 'Change undone.')
}
function modal(title: string, html: string) {
  dialog.classList.remove('at-field')
  dialog.innerHTML = `<header><h2 id="dialog-title" tabindex="-1" autofocus>${escape(title)}</h2>${tool('close', 'x', 'Close')}</header>${html}`
  dialog.scrollTop = 0
  if (!dialog.open) dialog.showModal()
  else $('#dialog-title', dialog).focus({ preventScroll: true })
}
function lockFields(on: boolean) {
  resume.setAttribute(
    'aria-label',
    cover
      ? on
        ? 'Cover letter preview'
        : 'Editable cover letter'
      : on
        ? 'Resume preview'
        : 'Editable resume',
  )
  for (const a of all('.field a', resume)) a.tabIndex = on ? 0 : -1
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
  $('#empty-preview').hidden = !on || hasPhoto() || hasDetails()
  if (
    on &&
    !cover &&
    hasDetails() &&
    !all('.part .field:not(.section-name)', resume).some((el) => el.textContent?.trim())
  )
    toast('Add education, a project or skills to round out your resume.')
  setPanel(false)
  resume.classList.toggle('preview', on)
  lockFields(on)
  const label = on ? 'Back to editor' : 'Preview'
  btn('preview').innerHTML = icon(on ? 'back' : 'eye') + '<span>' + label + '</span>'
  btn('preview').setAttribute('aria-label', label)
  paginate()
  workspace.scrollTo(0, 0)
}

function chooseTemplate(restore = false) {
  loadTool('Choose a template', async () => {
    const { gallery, filterPicker } = await import('./template-picker')
    return () => {
      modal(
        'Choose a template',
        (cover && !standalone()
          ? '<p>Try another design on your letter. A matching resume will change too.</p>'
          : '') + gallery(data.design.template, false, cover),
      )
      filterPicker(hasPhoto() || hasDetails() ? data : undefined, cover)
      if (restore) $('[data-action="style-studio"]', dialog).focus()
    }
  })
}
function showReview(restore = '') {
  // Empty editor prompts can push real content onto a phantom extra page.
  const origin = position()
  const output = visiblePageText()
  workspace.scrollTo(origin.left, origin.top)
  const title = cover ? 'Review cover letter' : 'Review your resume'
  loadTool(title, async () => {
    const { reviewHtml } = await import('./review')
    return () => {
      modal(title, reviewHtml(data, output.map(excerpt), cover))
      if (restore) {
        const button = $('[data-action=' + restore + ']', dialog)
        const group = button?.closest('details')
        if (group) group.open = true
        button?.focus()
      }
    }
  })
}

// Keep optional tools out of the initial bundle. Closing the loading dialog
// also cancels opening the tool when a slow chunk eventually arrives.
function loadTool(title: string, load: () => Promise<() => void>) {
  modal(title, '<p role="status">Opening…</p>')
  const status = $('[role=status]', dialog)
  void load()
    .then((open) => {
      if (!dialog.open || !status.isConnected) return
      dialog.close()
      open()
    })
    .catch(() => {
      if (status.isConnected && dialog.open)
        status.textContent = 'Could not load this tool. Close and try again.'
    })
}

function openImport() {
  loadTool('Import PDF or Word', async () => {
    const { startImport } = await import('./importer')
    return () => startImport(files.importResume)
  })
}

async function testPdf() {
  const controller = new AbortController()
  modal('Test PDF text order', '<p role="status">Reading your PDF on this device…</p>')
  const status = $('[role=status]', dialog)
  // An earlier Review dialog can dispatch a queued close after this one opens.
  const cancel = () => {
    if (!dialog.open || !status.isConnected) controller.abort()
  }
  dialog.addEventListener('close', cancel)
  let result: string
  try {
    const { checkPdf } = await import('./check-pdf')
    result = await checkPdf(controller.signal)
  } catch (error) {
    result = '<p>' + exportMessage(error) + '</p>' + choice('plain-text', 'content', 'Check text order')
  } finally {
    dialog.removeEventListener('close', cancel)
  }
  if (!controller.signal.aborted && dialog.open && status.isConnected)
    modal('Test PDF text order', result + choice('inspect', 'back', 'Back to checks'))
}

async function tryDesign(template?: string, direction?: string) {
  // All comparisons share one origin and create at most one undo step.
  if (!trial && !preview) setPreview(true)
  const originalPages = trial?.originalPages ?? pages
  const design = { ...data.design }
  trial = { design, originalPages }
  document.body.classList.add('trying')
  const banner = $('#trial')
  banner.hidden = false
  banner.innerHTML =
    '<span>Preparing preview…</span><button class="btn" data-action="cancel-design">Cancel</button>'
  workspace.scrollTo(0, 0)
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
  const nextPage = pages > 1 ? visiblePageText()[1] : ''
  const breakLabel = nextPage
    ? '<small>Page 2 starts with <b translate="no">' + escape(excerpt(nextPage)) + '</b></small>'
    : ''
  const large = banner.classList.contains('actual')
  const compare = template
    ? `<div class="compare-design">${tool('previous-template', 'next', 'Previous template')}${tool('next-template', 'next', 'Next template')}${tool('trial-zoom', large ? 'fit' : 'enlarge', large ? 'Fit page' : 'Actual size')}</div>`
    : ''
  // A new draft has no printable fields. Keep the illustration completely
  // outside the document, print styles, saved data and undo history.
  const empty = template && !hasPhoto() && !hasDetails()
  if (empty)
    $('#paper').style.setProperty('--layout-sheet', `url("${guide(getTemplate(template).id, cover)}")`)
  const info = empty
    ? cover
      ? '<small>Layout preview. Your letter will stay blank.</small>'
      : '<small>Layout preview. Your resume will stay blank.</small>'
    : ` · ${originalPages} → ${pages} page${pages === 1 ? '' : 's'}${changes}${breakLabel}`
  banner.innerHTML = `<span role="status"><b>${label}</b>${info}</span>${compare}<button class="btn" data-action="cancel-design">Cancel</button><button class="btn primary" data-action="apply-design">Apply</button>`
  resize()
  btn(direction ?? 'apply-design').focus({ preventScroll: true })
}
function excerpt(text: string) {
  const first = text.split('\n')[0]
  return first.length <= 60 ? first : first.slice(0, 59) + '…'
}
function endTrial(apply: boolean) {
  const current = trial
  if (!current) return
  trial = undefined
  $('#paper').style.removeProperty('--layout-sheet')
  document.body.classList.remove('trying')
  $('#trial').hidden = true
  $('#trial').classList.remove('actual')
  $('#trial').innerHTML = ''
  setPreview(false)
  resize()
  if (apply && JSON.stringify(data.design) !== JSON.stringify(current.design))
    update(() => (data.design = current.design), undefined, previewOrigin)
  else {
    applyStyle(data.design)
    paginate()
  }
  if (!restorePosition(previewOrigin)) {
    const fallback = btn('open-panel').offsetWidth ? 'open-panel' : tab === 'design' ? 'templates' : 'review'
    btn(fallback).focus({ preventScroll: true })
  }
}

resume.addEventListener('focusout', (event) => {
  const el = event.target as HTMLElement
  if (el.dataset.field === lastField) lastCaret = readCaret(el) ?? lastCaret
  if (el.matches('.section-name')) refreshSectionLabels(el, context(el).section)
})
resume.addEventListener('focusin', (event) => {
  const el = event.target as HTMLElement
  if (!el.dataset.field) return
  lastField = el.dataset.field
  lastCaret = undefined
  indicateField(el)
})

function indicateField(el: HTMLElement) {
  const section = el.closest<HTMLElement>('[data-id]')?.dataset.id
  $('[aria-current=location]', panel)?.removeAttribute('aria-current')
  if (cover)
    $('[data-action=letter-field][data-target="' + CSS.escape(el.dataset.field!) + '"]', panel)?.setAttribute(
      'aria-current',
      'location',
    )
  if (section)
    $('.nav-row[data-id="' + CSS.escape(section) + '"] .jump', panel)?.setAttribute(
      'aria-current',
      'location',
    )
  const guide = $('#guide-text')
  if (guide) guide.textContent = inputs.guidance(el)
  const shortcut = $('#next-hint')
  if (shortcut) shortcut.hidden = el.matches('.body')
}
resume.addEventListener('input', (event) => {
  const el = event.target as HTMLElement
  const id = el.dataset.field!
  const set = setters.get(id)
  if (!set) return
  if (id === lastField) lastCaret = undefined
  // Browsers represent pasted newlines as either text, divs or br elements.
  // Store the visual lines as text so pagination and reload see identical data.
  if (!(event as InputEvent).isComposing && el.querySelector('div,br,p')) {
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
  const beforeInputCaret = beforeInput?.field === id ? beforeInput.caret : undefined
  beforeInput = undefined
  if (text.length > limit) {
    draw()
    restorePosition(origin)
    toast('This field is too long. Your previous text is still here.')
    return
  }
  const style = inputs.typing.get(el)
  history.checkpoint(
    data,
    origin,
    event instanceof CustomEvent || (event as InputEvent).inputType === 'insertReplacementText'
      ? ''
      : id + (style?.key ?? ''),
  )
  const binding = fields.get(id)!
  const formatted = style || marks(binding).length || el.querySelector('a,em,strong,u,sub,sup,.justified')
  if (event instanceof CustomEvent) put(binding, event.detail)
  else if (formatted) {
    const runs = edited(marks(binding), binding.value, text, beforeInputCaret)
    put(binding, style?.apply(runs, binding.value, text, beforeInputCaret) ?? runs)
  }
  set(text)
  if ((formatted || event instanceof CustomEvent) && !(event as InputEvent).isComposing) {
    const caret = readCaret(el)
    el.innerHTML = renderMarks(text, marks(binding), escape)
    if (caret) restoreCaret(el, caret)
  }
  if (!text && !(event as InputEvent).isComposing) el.replaceChildren()
  markBlank(el)
  if (el.classList.contains('section-name')) sidebar()
  else if (tab === 'design') {
    clearTimeout(proofTimer)
    proofTimer = window.setTimeout(updateProof, 120)
  }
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

function insertPlainText(field: HTMLElement, text: string, separate = false) {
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
  field.dispatchEvent(
    new InputEvent('input', {
      bubbles: true,
      inputType: separate ? 'insertReplacementText' : 'insertFromPaste',
    }),
  )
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
    update(() => spliceLines(record, line, 1), line ? target + (line - 1) : target + 'title')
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
  const end = before.length + range.toString().length
  update(() => splitLine(record, line, before.length, end), target + (line + 1))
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
    else {
      // Keep Tab available for every control. Enter follows the fields in
      // reading order, skipping headings and leaving existing words intact.
      beforeInput = undefined
      const inputs = all('.field', resume)
      const next = inputs.slice(inputs.indexOf(el) + 1).find((field) => !field.matches('.section-name'))
      if (next) focusField(next.dataset.field!, false)
      else btn('review-end').focus()
    }
  }
})
panel.addEventListener('change', (e) => {
  const control = e.target
  const style = data.design
  if (control instanceof HTMLInputElement && control.dataset.setting) {
    const key = control.dataset.setting
    if (key === 'pageNumbers' || key === 'hidePhoto') {
      update(() => {
        if (control.checked) style[key] = true
        else delete style[key]
      })
      $('input[data-setting="' + key + '"]', panel)?.focus({ preventScroll: true })
    }
    return
  }
  if (control instanceof HTMLInputElement && control.id === 'section-icons') {
    history.checkpoint(data, position())
    if (control.checked) style.icons = true
    else delete style.icons
  } else if (control instanceof HTMLSelectElement) {
    const {
      value,
      dataset: { design: key },
    } = control
    if (key !== 'font' && key !== 'heading' && key !== 'portrait') return
    history.checkpoint(data, position())
    if (!value) delete style[key]
    else if (key === 'font' && isDesignChoice(key, value)) style.font = value
    else if (key === 'heading' && isDesignChoice(key, value)) style.heading = value
    else if (key === 'portrait' && isDesignChoice(key, value)) style.portrait = value
  } else return
  changed()
  applyStyle(data.design)
  updateProof()
  $('#presets')?.dispatchEvent(new Event('presets-sync'))
  queueLayout()
})
panel.addEventListener('input', (e) => {
  const input = e.target as HTMLInputElement
  const setting = input.dataset.setting as 'margin' | 'gap' | 'size' | 'leading' | 'tracking'
  if (!setting || input.type !== 'range') return
  clearTimeout(proofTimer)
  proofTimer = window.setTimeout(updateProof, 120)
  history.checkpoint(data, position(), setting)
  data.design[setting] = input.valueAsNumber
  $('#presets')?.dispatchEvent(new Event('presets-sync'))
  $('output', input.parentElement!).textContent = input.value + input.dataset.unit
  applyStyle(data.design)
  changed()
  queueLayout()
})
dialog.addEventListener('click', (e) => {
  if (e.target === dialog && dialog.dispatchEvent(new Event('cancel', { cancelable: true }))) dialog.close()
})
dialog.addEventListener('submit', (e) => {
  e.preventDefault()
  if (files.onDashboard) {
    const form = e.target as HTMLElement
    files.run(form.dataset.submit ?? 'save-title', form)
    return
  }
  const name = $<HTMLInputElement>('#rename-input').value.trim()
  if (name) {
    dialog.close()
    update(() => (data.name = name))
  }
})

document.addEventListener('pointerdown', () => resume.classList.remove('keyboard'), true)
document.addEventListener('keydown', (e) => {
  if (e.key === 'Tab' || e.key === 'Enter' || e.altKey) resume.classList.add('keyboard')
  if (e.key === 'Tab') $('#toast').hidden = true
  if (
    !loaded ||
    files.onDashboard ||
    files.busy ||
    document.querySelector('dialog[open]') ||
    exporting ||
    e.isComposing
  )
    return
  if (trial) {
    if (e.key === 'Escape') endTrial(false)
    return
  }
  if (e.key === 'Escape') {
    if ($('#document-menu:popover-open')) return
    if (CSS.supports('selector(select:open)') && document.querySelector('select:open')) return
    if (cancelDrag) return cancelDrag()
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
  const el = (e.target as HTMLElement).closest<HTMLElement>('[data-action],[data-shortcut]')
  if (!el || exporting || !loaded || files.busy) return
  const action = el.dataset.action ?? el.dataset.shortcut!
  execute(el, action)
  if (dialog.open && ['entry-menu', 'line-menu', 'section-menu'].includes(action) && resume.contains(el)) {
    inputs.anchorMenu(dialog, el)
  }
})
function execute(el: HTMLElement, action: string) {
  if (dialog.open) dialog.close()
  if (el.closest('[data-id]')) active = context(el)
  const { id, section: s, index, record, at, line } = active || {}
  switch (action) {
    case 'account':
      showAccount(el)
      break
    case 'ai-tailor':
      if (workspace.inert) closePanel()
      files.run(action, el)
      break
    case 'language':
      modal(
        'Choose language',
        '<p>This changes the editor and new section headings. Your existing text stays the same.</p>' +
          ['en', 'id']
            .map((lang) =>
              choice(
                'choose-language',
                lang === document.documentElement.lang ? 'check' : 'language',
                lang === 'en' ? 'English' : 'Bahasa Indonesia',
                `data-language="${lang}" lang="${lang}" translate="no" aria-pressed="${lang === document.documentElement.lang}"`,
              ),
            )
            .join(''),
      )
      break
    case 'choose-language':
      loadTool('Choose language', async () => {
        const apply = await prepareLanguage(el.dataset.language === 'id' ? 'id' : 'en')
        return () => {
          apply()
          // Keep the current draft and its undo history in this session.
          if (files.onDashboard) return files.run('refresh-language', el)
          checkFit?.(data)
          draw()
          resize()
          btn('language').focus()
        }
      })
      break
    case 'import-start':
    case 'import-file':
      files.run('import-file', el)
      break
    case 'close':
      break
    case 'return-resume':
    case 'letter':
      if (standalone()) return files.run('library', el)
      if (preview) setPreview(false)
      setPanel(false)
      cover = !cover
      files.setLetter(cover)
      lastField = ''
      lastCaret = undefined
      tab = 'content'
      draw()
      workspace.scrollTo(0, 0)
      if (btn('open-panel').offsetWidth) btn(cover ? 'return-resume' : 'open-panel').focus()
      else if (cover) focusField('letter.date')
      else btn('letter').focus()
      break
    case 'letter-field':
      focusField(el.dataset.target!)
      break
    case 'letter-plan': {
      const source = data
      const body = source.letter?.body ?? ''
      const current = () => cover && !preview && source === data && (data.letter?.body ?? '') === body
      loadTool('Plan your letter', async () => {
        const { planLetter } = await import('./ai-letter')
        return () => {
          if (!current()) return
          modal('Plan your letter', '<div class="ai-letter" translate="no"></div>')
          planLetter($('.ai-letter', dialog), source, standalone(), current, (text) => {
            if (!current()) return
            dialog.close()
            update(() => {
              const field = fields.get('letter.body')!
              put(field, edited(marks(field), body, text))
              ;(data.letter ??= emptyLetter()).body = text
            })
            focusField('letter.body', false)
          })
        }
      })
      break
    }
    case 'continue-writing': {
      const editable = all('.field:not(.section-name)', resume).filter(
        (field) => field.getClientRects().length,
      )
      const target =
        editable.find((field) => field.dataset.field === lastField) ??
        editable.find(
          (field) => !field.textContent?.trim() && (!cover || field.dataset.field?.startsWith('letter.')),
        ) ??
        editable[0]
      if (target) focusField(target.dataset.field!, false)
      break
    }
    case 'fonts':
    case 'layout': {
      tab = 'design'
      sidebar()
      const target = $(action === 'fonts' ? '#font-family' : '[data-action=paper][aria-pressed=true]', panel)
      target.focus({ preventScroll: true })
      target.scrollIntoView({ block: 'center' })
      break
    }
    case 'style-studio': {
      modal('Template studio', '<p role="status">Opening…</p>')
      const status = $('p', dialog)
      void import('./studio')
        .then(({ showStudio }) => {
          if (!dialog.open || !status.isConnected) return
          showStudio(dialog, data, {
            letter: cover,
            restore: () => chooseTemplate(true),
            finish: (styled) => {
              dialog.close()
              update(() => (data.design = styled.design))
            },
          })
        })
        .catch(() => {
          if (dialog.open && status.isConnected) chooseTemplate()
        })
      break
    }
    case 'templates':
      chooseTemplate()
      break
    case 'one-column':
      void tryDesign('classic')
      break
    case 'try-template':
      void tryDesign(el.dataset.template)
      break
    case 'trial-zoom': {
      const large = $('#trial').classList.toggle('actual')
      el.innerHTML = icon(large ? 'fit' : 'enlarge')
      el.title = large ? 'Fit page' : 'Actual size'
      el.setAttribute('aria-label', el.title)
      resize()
      workspace.scrollTo(0, 0)
      break
    }
    case 'previous-template':
    case 'next-template': {
      if (!trial) break
      const id = trial.design.template
      const index = templates.findIndex((t) => t.id === id)
      const offset = action === 'next-template' ? 1 : -1
      void tryDesign(templates[(index + offset + templates.length) % templates.length].id, action)
      break
    }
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
    case 'review':
      showReview()
      break
    case 'inspect':
      loadTool('Readability and writing', async () => {
        const { inspectionHtml } = await import('./inspection')
        return () => modal('Readability and writing', inspectionHtml(data))
      })
      break
    case 'inspect-design': {
      tab = 'design'
      sidebar()
      if (btn('open-panel').offsetWidth) setPanel(true)
      const key = el.dataset.target!
      const dest =
        key === 'templates' || key === 'color' ? btn(key) : $('[data-setting="' + key + '"]', panel)
      dest.focus()
      dest.scrollIntoView({ block: 'nearest' })
      break
    }
    case 'inspect-bullet': {
      // Some imported jobs have no bullet field yet. Only create the first
      // editable line when the person chooses this specific suggestion.
      const target = el.dataset.target!
      const title = $('[data-field="' + CSS.escape(target.slice(0, -1) + 'title') + '"]', resume)
      if (title) {
        const entry = context(title).record
        if (!entry.lines.length) update(() => entry.lines.push(''), target)
      }
      break
    }
    case 'verify-pdf':
      void testPdf()
      break
    case 'practice':
    case 'opportunities':
    case 'job-match':
      loadTool(el.textContent!.trim(), async () => {
        const { reviewTool } = await import('./review')
        return reviewTool(
          action,
          data,
          () => showReview(action),
          el,
          update,
          (fn) => (checkFit = fn),
          () => {
            if (workspace.inert) closePanel()
            if (preview) setPreview(false)
          },
        )
      })
      break
    case 'review-preview':
      setPreview(true)
      btn('preview').focus()
      break
    case 'add-contact':
    case 'fix':
      if (preview) setPreview(false)
      focusField(action === 'add-contact' ? 'email' : el.dataset.target!)
      break
    case 'plain-text':
      loadTool('Text order', async () => {
        const { previewText } = await import('./review')
        return () => modal('Text order', previewText())
      })
      break
    case 'formats':
      loadTool('Download options', async () => {
        const { formats, showPapers } = await import('./file-options')
        return () => {
          modal('Download options', formats(exportName(), !standalone() && !!data.letter))
          showPapers(dialog, data, cover)
        }
      })
      break
    case 'export-file': {
      const format = el.dataset.format
      if (format === 'download' || format === 'standard' || format === 'word' || format === 'txt') {
        const name = $<HTMLInputElement>('#export-name', dialog).value.trim()
        const stem = name.replace(/\.(pdf|docx|txt)$/i, '').trim() || exportName()
        requestExport(
          format,
          format === 'standard' && stem === exportName() ? stem + ' – ' + t('Standard') : stem,
        )
      }
      break
    }
    case 'confirm-txt':
    case 'confirm-word':
    case 'confirm-standard':
    case 'confirm-download':
    case 'confirm-print':
      if (el.dataset.standard) {
        setPanel(false)
        withStandardPrint()
        break
      }
      finishExport(action.slice('confirm-'.length) as ExportMode, el.dataset.filename)
      break
    case 'retry-download': {
      const photo = $<HTMLImageElement>('.portrait img')
      if (photo && !photo.naturalWidth) photo.src = photo.src
      void download(false, el.dataset.filename, !!el.dataset.standard)
      break
    }
    case 'rename':
      modal(
        standalone() ? 'Rename letter' : 'Rename resume',
        `<form><input id="rename-input" aria-label="${standalone() ? 'Letter name' : 'Resume name'}" required maxlength="80" value="${escape(data.name)}"><button class="btn primary wide">Save name</button></form>`,
      )
      $<HTMLInputElement>('#rename-input').select()
      break
    case 'open-panel':
      setPanel(true)
      break
    case 'close-panel':
      closePanel()
      break
    case 'pin-tools':
      pinned = !pinned
      if (!pinned) tab = 'utilities'
      dockTools()
      sidebar()
      pin.focus()
      try {
        if (pinned) localStorage.setItem('resumesuper:pin', '1')
        else localStorage.removeItem('resumesuper:pin')
      } catch {
        /* This session can still use the preference. */
      }
      break
    case 'content':
    case 'utilities':
    case 'design':
      tab = action
      sidebar()
      panel.scrollTop = 0
      break
    case 'show-tips':
      tip = true
      tab = 'content'
      sidebar()
      panel.scrollTop = 0
      btn('content').focus()
      try {
        localStorage.removeItem('resumesuper:tip')
      } catch {
        /* optional preference */
      }
      break
    case 'dismiss':
      tip = false
      document.body.classList.add('tip-dismissed')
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
        false,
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
      item.label = t(item.label)
      const target = item.kind === 'custom' ? item.id : item.id + '-0-' + (isText(item.kind) ? '0' : 'title')
      update(() => data.sections.push(item), target)
      break
    }
    case 'visibility':
      update(() => (s.hidden = !s.hidden))
      toast((s.label || kinds[s.kind]) + (s.hidden ? ' hidden.' : ' shown.'))
      break
    case 'section-menu': {
      const siblings = data.sections.filter(
        (item) =>
          !isColumns(data.design.template) ||
          (item.column ?? defaultColumn(item.kind)) === (s.column ?? defaultColumn(s.kind)),
      )
      const rank = siblings.indexOf(s)
      modal(
        s.label || kinds[s.kind],
        (isColumns(data.design.template)
          ? choice(
              'switch-column',
              'panel',
              (s.column ?? defaultColumn(s.kind)) === 'side' ? 'Move to main column' : 'Move to side column',
            )
          : '') +
          (!s.hidden && !isText(s.kind) ? choice('add-entry', 'plus', 'Add entry') : '') +
          (rank > 0
            ? choice('up', 'up', 'Move up', 'data-to="' + data.sections.indexOf(siblings[rank - 1]) + '"')
            : '') +
          (rank < siblings.length - 1
            ? choice(
                'down',
                'down',
                'Move down',
                'data-to="' + data.sections.indexOf(siblings[rank + 1]) + '"',
              )
            : '') +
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
    }
    case 'switch-column':
      update(() => (s.column = (s.column ?? defaultColumn(s.kind)) === 'side' ? 'main' : 'side'))
      break
    case 'up':
    case 'down':
      update(() => move(data.sections, index, Number(el.dataset.to)))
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
        (s.kind === 'project'
          ? choice('project-link', 'website', 'Link project title') +
            (record.image || portfolio(data.design.template)
              ? choice('project-media', 'addPhoto', record.image ? 'Project image' : 'Add project image')
              : '')
          : '') +
          choice('add-line', 'line', 'Add bullet') +
          choice('duplicate-entry', 'copy', 'Duplicate entry') +
          choice('hide-entry', 'hidden', 'Hide entry') +
          (at ? choice('entry-up', 'up', 'Move up') : '') +
          (at < s.entries.length - 1 ? choice('entry-down', 'down', 'Move down') : '') +
          choice('delete-entry', 'delete', s.entries.length > 1 ? 'Remove entry' : 'Clear entry'),
      )
      break
    case 'project-link': {
      if (!record.title.trim()) return toast('Add a project title before linking it.')
      const binding = fields.get(id + '-' + at + '-title')!
      const runs = marks(binding)
      inputs.linkDialog(runs.find((r) => r.href)?.href ?? '', (href) => {
        if (href !== undefined && fields.get(id + '-' + at + '-title') === binding)
          update(
            () => put(binding, toggle(runs, 0, record.title.length, 'href', href)),
            id + '-' + at + '-title',
          )
      })
      break
    }
    case 'project-media':
      modal(
        'Project image',
        '<p>Add a project title to show this image in portfolio layouts. Other layouts and the standard PDF omit it. Use a JPG, PNG or WebP. The center is cropped to 3:2.</p>' +
          choice('upload-project', 'addPhoto', record.image ? 'Replace image' : 'Add project image') +
          (record.image ? choice('delete-project-image', 'delete', 'Remove image') : ''),
      )
      break
    case 'delete-project-image':
      update(() => delete record.image)
      break
    case 'upload-project':
      projectUpload = record
      photoInput.click()
      break
    case 'entry-up':
    case 'entry-down': {
      const dest = at + (action === 'entry-up' ? -1 : 1)
      const origin = position()
      update(() => move(s.entries, at, dest))
      if (el.dataset.field) {
        const field = origin.field.replace(id + '-' + at + '-', () => id + '-' + dest + '-')
        if (restorePosition({ ...origin, field }))
          document.activeElement?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
      }
      break
    }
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
        choice('insert-line', 'plus', 'Add bullet below') +
          (aiAvailable && record.lines[line].trim() ? choice('rewrite', 'spark', 'Rewrite with AI') : '') +
          choice('duplicate-line', 'copy', 'Duplicate bullet') +
          (line ? choice('line-up', 'up', 'Move up') : '') +
          (line < record.lines.length - 1 ? choice('line-down', 'down', 'Move down') : '') +
          choice('delete-line', 'delete', 'Remove bullet'),
      )
      break
    case 'rewrite': {
      const field = $('[data-field="' + CSS.escape(id + '-' + at + '-' + line) + '"]', resume)
      loadTool('Rewrite with AI', async () => {
        const { showRewrite } = await import('./ai-rewrite')
        return () => showRewrite(field)
      })
      break
    }
    case 'line-up':
    case 'line-down':
    case 'duplicate-line': {
      const copy = action === 'duplicate-line'
      if (copy && record.lines.length >= LIMITS.lines)
        return toast('This entry has reached its bullet limit.')
      const dest = action === 'line-up' ? line - 1 : line + 1
      update(() => placeLine(record, line, dest, copy), id + '-' + at + '-' + dest)
      break
    }
    case 'add-line':
    case 'insert-line': {
      if (record.lines.length >= LIMITS.lines) return toast('This entry has reached its bullet limit.')
      const i = action === 'add-line' ? record.lines.length : line + 1
      update(() => spliceLines(record, i, 0, ''), id + '-' + at + '-' + i)
      break
    }
    case 'delete-line':
      update(() => spliceLines(record, line, 1))
      lastField = ''
      lastCaret = undefined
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
            ...(data.design.hidePhoto ? { hidePhoto: true } : {}),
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
      projectUpload = undefined
      photoInput.click()
      break
    case 'delete-photo':
      update(() => {
        data.photo = ''
        delete data.design.hidePhoto
      })
      break
    case 'help':
      modal(
        'Help & shortcuts',
        $('#shortcut-help').innerHTML +
          (tip ? '' : choice('show-tips', 'tip', 'Show writing tips')) +
          choice('options', 'settings', 'Document options'),
      )
      break
    case 'options':
      modal(
        'Document options',
        choice('rename', 'pencil', standalone() ? 'Rename letter' : 'Rename resume') +
          choice('new', 'fresh', 'New resume') +
          choice('tailor', 'copy', standalone() ? 'Duplicate letter' : 'Make a copy') +
          choice('word', 'download', 'Download editable Word file') +
          choice('import-file', 'upload', 'Import PDF or Word') +
          (standalone() ? '' : choice('letter', 'email', cover ? 'Back to resume' : 'Cover letter')) +
          choice('versions', 'reset', 'Version history') +
          choice('achievements', 'work', 'Saved content') +
          choice('backup', 'download', 'Download editable backup') +
          choice('restore', 'upload', 'Restore from backup') +
          choice('library', 'library', 'My documents') +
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
    case 'start-writing':
      setPreview(false)
      focusField('fullName')
      break
    case 'word':
    case 'print':
    case 'download':
      requestExport(action, el.dataset.filename)
      break
    default:
      files.run(action, el)
  }
}

let projectUpload: import('./model').Entry | undefined
photoInput.addEventListener('change', async () => {
  const project = projectUpload
  projectUpload = undefined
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
    const ratio = project ? 1.5 : 1
    const size = Math.min(img.width / ratio, img.height)
    const canvas = document.createElement('canvas')
    canvas.width = 384
    canvas.height = 384 / ratio
    const pen = canvas.getContext('2d')!
    pen.fillStyle = 'white'
    pen.fillRect(0, 0, 384, 384)
    pen.drawImage(
      img,
      (img.width - size * ratio) / 2,
      (img.height - size) / 2,
      size * ratio,
      size,
      0,
      0,
      384,
      canvas.height,
    )
    img.close()
    if (current !== data || exporting || files.busy) return toast('Please choose the photo again.')
    if (project) {
      if (!data.sections.some((s) => s.entries.includes(project))) return
      update(() => {
        project.image = canvas.toDataURL('image/jpeg', 0.86)
      })
      return
    }
    update(() => {
      if (!data.photo) delete data.design.hidePhoto
      data.photo = canvas.toDataURL('image/jpeg', 0.9)
    })
    if (data.design.hidePhoto) toast('Photo replaced. It stays hidden until you show it in Design.')
  } catch {
    toast('Could not load this photo. Try another JPG, PNG or WebP.')
  }
})

panel.addEventListener('pointerdown', (e) => {
  const handle = (e.target as HTMLElement).closest<HTMLElement>('[data-handle]')
  if (!handle || e.button !== 0 || !e.isPrimary || cancelDrag || files.busy || exporting || trial) return
  handle.onclick = null
  let dragging = false
  const row = handle.closest<HTMLElement>('.nav-row')!
  const rows = all('.nav-row:not([data-id="profile"])', panel)
  const from = rows.indexOf(row)
  let to = from
  const y = e.clientY
  const centers = rows.map((r) => r.getBoundingClientRect().top + r.offsetHeight / 2)
  handle.setPointerCapture(e.pointerId)
  const clear = () => rows.forEach((r) => r.classList.remove('before', 'after'))
  handle.onpointermove = (moveEvent) => {
    if (moveEvent.pointerId !== e.pointerId) return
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
  // A redraw (including Undo) can remove the captured element before pointerup.
  const finish = (end?: PointerEvent) => {
    if (end && end.pointerId !== e.pointerId) return
    cancelDrag = undefined
    handle.onpointerup = handle.onpointercancel = handle.onlostpointercapture = null
    if (!end && handle.hasPointerCapture(e.pointerId)) handle.releasePointerCapture(e.pointerId)
    clear()
    row.classList.remove('drag')
    row.style.transform = ''
    handle.onpointermove = null
    if (dragging) {
      // Escape can precede pointerup by an arbitrary time. Ignore the
      // resulting pointer click but keep keyboard activation available.
      handle.onclick = (click) => {
        if (click.detail) click.stopPropagation()
        handle.onclick = null
      }
      if (to !== from && end?.type === 'pointerup')
        update(() => {
          // Rows follow the displayed columns. The draft keeps its original
          // interleaved order so switching back to one column is reversible.
          const source = context(row)
          const dest = context(rows[to])
          if (isColumns(data.design.template))
            source.section.column = dest.section.column ?? defaultColumn(dest.section.kind)
          const insert = dest.index + Number(to > from) - Number(source.index < dest.index)
          move(data.sections, source.index, insert)
        })
    }
  }
  cancelDrag = () => finish()
  handle.onpointerup = handle.onpointercancel = handle.onlostpointercapture = finish
})

window.addEventListener('beforeprint', () => {
  if (files.onDashboard) return
  resume.classList.add('preview')
  paginate(true)
})
window.addEventListener('afterprint', () => {
  if (files.onDashboard) return
  resume.classList.toggle('preview', preview)
  paginate()
})
function hasDetails() {
  return all('.field:not(.section-name)', resume).some((field) => field.textContent?.trim())
}
type ExportMode = 'print' | 'download' | 'standard' | 'word' | 'txt'
function exportName() {
  const name = data.profile.fullName.trim()
  const untitled = data.name === 'My Resume' || data.name === 'CV Saya'
  const stem =
    !cover && name && untitled && !files.session.draft.sample
      ? name.replace(/\s+/g, ' ').slice(0, 65) +
        ' – ' +
        (document.documentElement.lang === 'id' ? 'CV' : 'Resume')
      : data.name
  return stem + (cover && !standalone() ? ' – ' + t('Cover letter') : '')
}
function requestExport(mode: ExportMode, name = exportName()) {
  if (cover && !data.letter?.body.trim()) return toast('Write the letter body before exporting.')
  if (!hasDetails()) {
    toast('Add your details before exporting.')
    return
  }
  const doc = files.session.draft
  if (doc.sample || doc.needsReview) {
    const original = createResume(true)
    if (
      (cover || doc.needsReview || isEditedExample(data, original)) &&
      includesExample(data.design.hidePhoto ? { ...data, photo: '' } : data, original)
    ) {
      modal(
        'Check for sample details',
        '<p>This resume still contains example details. Check the photo, contact information and work history before sharing. You can also start a separate blank resume and keep these edits.</p>' +
          choice('close', 'pencil', 'Return to editing') +
          choice('new', 'fresh', 'Start a clean resume') +
          choice('confirm-' + mode, 'check', mode === 'print' ? 'Continue to print' : 'Continue to download'),
      )
      $('[data-action="confirm-' + mode + '"]', dialog).dataset.filename = name
      return
    }
  }
  finishExport(mode, name)
}
function finishExport(mode: ExportMode, name = exportName()) {
  if (mode === 'txt') {
    // Read complete visible fields in DOM order so a page break inside a
    // paragraph never inserts a line break or breaks a word in the text file.
    resume.classList.add('preview')
    const text = all('.unit', resume)
      .map((unit) =>
        all('.field', unit)
          .filter((field) => field.getClientRects().length)
          .map((field) => field.textContent?.trim())
          .filter(Boolean)
          .join('   '),
      )
      .filter(Boolean)
      .join('\n')
    resume.classList.toggle('preview', preview)
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([text + '\n'], { type: 'text/plain;charset=utf-8' }))
    a.download = name.replace(/[/\\:*?"<>|]/g, '-') + '.txt'
    a.click()
    if (import.meta.env.MODE === 'pages') count('export')
    setTimeout(() => URL.revokeObjectURL(a.href), 30000)
    return
  }
  if (mode === 'print') {
    setPanel(false)
    window.print()
  } else void download(mode === 'word', name, mode === 'standard')
}
function exportMessage(error: unknown) {
  switch (error instanceof Error && error.message) {
    case 'Content outside the page':
      return 'Some content extends beyond the page. Adjust the layout and check the print preview.'
    case 'Browser font fallback required':
      return 'Some characters need fonts from your device. Choose Save as PDF in your browser and check the result.'
    case 'Font unavailable':
      return 'A font could not load. Retry when connected or check the fonts in your browser’s print preview.'
    case 'Project image unavailable':
      return 'A project image could not load. Replace it or choose Standard PDF.'
    case 'Photo unavailable':
      return 'The profile photo could not load. Try replacing or removing the photo before exporting.'
    default:
      return 'The exporter could not load everything it needs. Your draft is still here. Retry or use your browser’s print preview.'
  }
}
// Restyle the live page without rebuilding fields, changing the model, or
// adding an undo step. Restore its geometry even on errors or canceled print.
function standardPage() {
  const { scrollTop, scrollLeft } = workspace
  resume.dataset.standard = ''
  applyStyle(standardDesign(data.design))
  return () => {
    delete resume.dataset.standard
    applyStyle(data.design)
    paginate()
    workspace.scrollTo(scrollLeft, scrollTop)
  }
}
function withStandardPrint() {
  const undo = standardPage()
  try {
    window.print()
  } finally {
    undo()
  }
}
async function download(word = false, name = exportName(), standard = false) {
  exporting = true
  const button = btn('download')
  const restoreFocus =
    document.activeElement === btn('formats')
      ? btn('formats')
      : document.activeElement === button
        ? button
        : undefined
  let recovery = ''
  button.disabled = btn('formats').disabled = true
  button.setAttribute('aria-busy', 'true')
  const busy = word ? 'Exporting…' : 'Preparing PDF…'
  button.setAttribute('aria-label', busy)
  button.innerHTML = icon('spinner') + '<span>' + busy + '</span>'
  toast(busy)
  clearTimeout(toastTimer)
  resume.classList.add('preview')
  $('main').inert = true
  let restore: (() => void) | undefined
  try {
    if (standard) {
      restore = standardPage()
      paginate()
    }
    const [module] = await Promise.all([
      word ? import('./word') : import('./pdf'),
      document.fonts.ready,
      !standard &&
        $<HTMLImageElement>('.portrait img')
          ?.decode()
          .catch(() => {
            throw new Error('Photo unavailable')
          }),
    ])
    paginate()
    if ('exportWord' in module) await module.exportWord(name, data.design)
    else await module.exportPdf(name)
    if (import.meta.env.MODE === 'pages') count('export')
    toast(word ? 'Your editable Word file is ready.' : 'Your PDF is ready.')
  } catch (error) {
    if (word) {
      recovery =
        '<p>Could not create the Word file. Your draft is safe. Try again or choose PDF.</p>' +
        choice('word', 'reset', 'Try again') +
        choice('download', 'download', 'Download PDF')
      return
    }
    const retryable = !(
      error instanceof Error &&
      ['Browser font fallback required', 'Content outside the page'].includes(error.message)
    )
    recovery =
      '<p>' +
      exportMessage(error) +
      '</p>' +
      (!standard &&
      error instanceof Error &&
      ['Project image unavailable', 'Photo unavailable'].includes(error.message)
        ? '<p>Same text and links in one column, without images.</p>' +
          choice('confirm-standard', 'download', 'Standard PDF')
        : '') +
      (retryable ? choice('retry-download', 'reset', 'Retry download') : '') +
      choice('confirm-print', 'print', 'Print or save as PDF')
  } finally {
    resume.classList.toggle('preview', preview)
    $('main').inert = false
    if (restore) restore()
    else paginate()
    exporting = false
    button.disabled = btn('formats').disabled = false
    button.removeAttribute('aria-busy')
    button.setAttribute('aria-label', 'Download PDF')
    button.innerHTML = icon('download') + '<span>Download PDF</span>'
    if (restoreFocus || recovery) (restoreFocus ?? button).focus({ preventScroll: true })
    if (recovery) {
      $('#toast').hidden = true
      modal(word ? 'Word export' : 'Use browser PDF export', recovery)
      for (const option of all('.choice', dialog)) {
        option.dataset.filename = name
        if (standard) option.dataset.standard = 'true'
      }
    }
  }
}
resize()
installGuidance(() => data)
function installInputs() {
  const menu = $('#document-menu')
  menu.addEventListener('beforetoggle', (event) => {
    if ((event as ToggleEvent).newState === 'closed') return
    const rect = $('.tools').getBoundingClientRect()
    menu.style.setProperty('--menu-y', rect.bottom - 5 + 'px')
    menu.style.setProperty('--menu-x', ($('#format-dock.editing') ? rect.right : rect.left) + 'px')
  })
  window.addEventListener('resize', () => menu.hidePopover())
  menu.onclick = (e) => {
    if ((e.target as Element).closest('[data-shortcut]')) menu.hidePopover()
  }
  inputs.installBulletHelp(closePanel)
  inputs.desktopFormat(
    (field, caret, runs, value) => {
      if (preview || exporting || files.busy || trial) return
      const origin = { ...position(field), caret }
      const binding = fields.get(origin.field)!
      update(
        () => {
          put(binding, runs)
          if (value !== undefined) setters.get(origin.field)!(value)
        },
        undefined,
        origin,
      )
      restorePosition(origin)
    },
    // WebKit can clear the selection before focusout when opening Document options.
    (caret) => {
      lastCaret = caret
    },
    (field, action) => {
      if (field.isConnected && !preview && !exporting && !files.busy && !trial && !dialog.open)
        execute(field, action)
    },
    toast,
  )
  inputs.initTouch((el, value, runs) => {
    const { record, line } = context(el)
    update(() => {
      spliceLines(record, line + 1, 0, value)
      if (runs.length) (record.format ??= {})[line + 1] = runs
    })
  })
}
// Capture only the requested tool before the dashboard normalizes its URL.
const entryPoint = ['account', 'tailor'].find((key) => new URLSearchParams(location.search).get(key) === '1')
void savedLanguage()
  .then(() => files.start())
  .then(() => {
    loaded = true
    document.fonts.ready.then(queueLayout)
    if (files.onDashboard && !dialog.open && !files.busy) {
      if (entryPoint === 'account') showAccount()
      else if (entryPoint === 'tailor') $('#dashboard [data-action=ai-tailor]')?.click()
    }
  })
  .catch(() => {
    $('#notice').hidden = false
    $('#notice').textContent =
      'Unable to open this draft. Reload to retry. Existing local files have not been replaced.'
  })
