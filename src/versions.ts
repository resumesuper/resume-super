import { LIMITS, type Draft } from './backup'
import { designOptions, kinds, type Resume } from './model'
import { t } from './locale'
import type { Caret } from './selection'
import {
  ConflictError,
  deleteAchievement,
  listAchievements,
  previousVersions,
  saveAchievement,
  type Achievement,
  type ContentCategory,
} from './storage'
import { templates } from './templates'
import { $, all, colors, escape, icon } from './ui'
import './versions.css'

type Modal = (title: string, html: string) => void
type Target = { field: HTMLElement; caret?: Caret }
type Hooks = {
  modal: Modal
  insert: (field: HTMLElement, caret: Caret | undefined, text: string) => void
}

function timestamp(doc: Draft) {
  return new Date(doc.updatedAt).toLocaleString(document.documentElement.lang || undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
  })
}

function styleDetails(design: Resume['design']) {
  const template = templates.find((item) => item.id === design.template) ?? templates[0]
  const accent = Object.entries(colors).find(([, value]) => value === design.color.toLowerCase())
  const style = [
    template.name,
    design.paper === 'a4' ? 'A4' : 'US Letter',
    design.size + 'px',
    accent ? t(accent[0]) : design.color,
    design.font && designOptions.font[design.font],
    design.heading && t(designOptions.heading[design.heading]),
    design.icons && t('Section icons'),
    design.pageNumbers && t('Page numbers'),
    design.hidePhoto
      ? t('Photo hidden')
      : design.portrait && t(design.portrait === 'square' ? 'Square photo' : 'Rounded photo'),
  ]
    .filter(Boolean)
    .join(' · ')
  return `<span class="version-style" translate="no">${escape(style)}</span>`
}
function tagDetails(doc: Draft) {
  return doc.tags?.length
    ? `<span class="version-style"><span>Tags</span> · <span translate="no">${escape(doc.tags.join(', '))}</span></span>`
    : ''
}
function versionDetails(doc: Draft) {
  return `<span class="version-meta"><span>Version</span> ${doc.revision} · <span translate="no">${timestamp(doc)}</span></span>${styleDetails(doc.data.design)}${tagDetails(doc)}`
}

// Surface the earlier value that distinguishes adjacent saves, so several
// edits within the same minute can be identified before opening a preview.
function excerpt(data: Resume, next: Resume) {
  const fields = (resume: Resume) => [
    resume.name,
    ...Object.values(resume.profile),
    ...resume.sections
      .filter((s) => !s.hidden)
      .flatMap((s) => [
        s.label,
        ...s.entries
          .filter((e) => !e.hidden)
          .flatMap((e) => [e.title, e.subtitle, e.location, e.dates, ...e.lines]),
      ]),
    ...(resume.letter ? Object.values(resume.letter) : []),
  ]
  const newer = fields(next)
  return (
    fields(data).find((entry, i) => entry && entry !== newer[i]) ||
    data.profile.fullName ||
    data.profile.role ||
    data.name
  )
}

function preview(data: Resume, label = 'Version preview') {
  const { fullName, role, ...contact } = data.profile
  const lines = (parts: string[]) => parts.filter(Boolean).map(escape).join(' · ')
  const hidden = (label: string, body: string) => `<details><summary>${label}</summary>${body}</details>`
  const sections = data.sections
    .map((s) => {
      const content = s.entries
        .map((e) => {
          const details = lines([e.title, e.dates, e.subtitle, e.location])
          const text = e.lines
            .filter(Boolean)
            .map((line) => `<div translate="no">${escape(line)}</div>`)
            .join('')
          if (!details && !text) return ''
          const entry = `<div class="version-entry"><strong translate="no">${details}</strong>${text}</div>`
          return e.hidden ? hidden('Hidden entry', entry) : entry
        })
        .join('')
      if (!content) return ''
      const body = `<h4 translate="no">${escape(s.label || kinds[s.kind])}</h4>${content}`
      return s.hidden ? hidden('Hidden section', body) : body
    })
    .join('')
  const details = lines(Object.values(contact))
  const paragraphs = (data.letter ? Object.values(data.letter) : [])
    .filter(Boolean)
    .map((part) => `<div translate="no">${escape(part)}</div>`)
    .join('')
  const letter = paragraphs ? '<h4>Cover letter</h4>' + paragraphs : ''
  const radius = data.design.portrait === 'square' ? '0' : data.design.portrait === 'rounded' ? '16%' : '50%'
  const photo =
    data.photo && !data.design.hidePhoto
      ? `<img alt="Profile photo" width="48" height="48" style="border-radius:${radius}" src="${escape(data.photo)}">`
      : ''
  return `<div class="version-page" role="region" aria-label="${escape(label)}" tabindex="0" style="border-top-color:${data.design.color}">
    ${photo}<strong translate="no">${escape(fullName)}</strong><div translate="no">${escape(role)}</div>
    <div translate="no">${details}</div>${sections}
    ${photo || fullName || role || details || sections || letter ? '' : '<span>Empty document</span>'}${letter}</div>`
}

export function conflictPreview(saved: Draft, local: Draft) {
  return `<div class="version-panel conflict-review">
    <strong>Saved in this browser</strong>
    <div translate="no">${escape(saved.data.name)}</div>${versionDetails(saved)}${preview(saved.data, 'Saved in this browser')}
    <details><summary>Unsaved edits in this tab</summary>
      <div translate="no">${escape(local.data.name)}</div>${styleDetails(local.data.design)}${tagDetails(local)}${preview(local.data, 'Unsaved edits in this tab')}
    </details>
    <p>Opening the saved document will discard this tab’s edits. Save a copy to keep both versions.</p>
  </div>`
}

export async function showVersions(doc: Draft, modal: Modal) {
  const versions = doc.revision ? await previousVersions(doc) : []
  function list(focus?: number) {
    const rows = versions
      .map((snapshot, i) => {
        const summary = excerpt(snapshot.data, (versions[i - 1] || doc).data).slice(0, 120)
        return `<button class="version-row" type="button" data-version="${snapshot.revision}">
        <span><b translate="no">${escape(summary)}</b>${versionDetails(snapshot)}</span>${icon('next')}</button>`
      })
      .join('')
    modal(
      'Version history',
      `<div class="version-panel">
      <div class="version-current"><span>Current document</span><b translate="no">${escape(doc.data.name)}</b>${tagDetails(doc)}</div>
      ${
        rows
          ? '<p>Preview a previous save before restoring it.</p>' + rows
          : '<p>Earlier versions will appear here as you edit this document.</p>'
      }
      <p class="fine">The last 10 earlier saves stay in this browser. Backups include the current version only.</p></div>`,
    )
    const buttons = all('.version-row')
    buttons.forEach((button, index) => {
      button.onclick = () => view(versions[index])
      if (versions[index].revision === focus) button.focus()
    })
  }
  function view(snapshot: Draft) {
    modal(
      'Version preview',
      `<div class="version-panel">
      <b translate="no">${escape(snapshot.data.name)}</b>${versionDetails(snapshot)}
      ${preview(snapshot.data)}
      <p>${doc.kind ? 'Restoring replaces the letter and its design. Your current work stays in Version history.' : 'Restoring replaces the resume, design and cover letter. Your current work stays in Version history.'}</p>
      <div class="version-actions">
        <button class="btn" type="button" data-back-versions>Back</button>
        <button class="btn primary" data-action="restore-version" data-revision="${snapshot.revision}">${icon('reset')}Restore this version</button>
      </div></div>`,
    )
    $('[data-back-versions]').onclick = () => list(snapshot.revision)
    $('.version-page').focus({ preventScroll: true })
  }
  list()
}

function fieldValue(field: HTMLElement) {
  return field instanceof HTMLTextAreaElement || field instanceof HTMLInputElement
    ? field.value
    : (field.textContent ?? '')
}

const categories: Record<ContentCategory, string> = {
  summary: kinds.summary,
  work: kinds.work,
  project: kinds.project,
  skills: kinds.skills,
  education: kinds.school,
  achievement: 'Achievements',
  letter: 'Cover letter',
}
const options = Object.entries(categories)
  .map(([key, label]) => `<option value="${key}">${label}</option>`)
  .join('')

function categoryOf(item: Achievement) {
  return item.category && Object.hasOwn(categories, item.category) ? item.category : 'achievement'
}

export async function showSavedContent(modal: Modal) {
  return contentLibrary(modal)
}

export async function showAchievements(target: Target | undefined, { modal, insert }: Hooks) {
  return contentLibrary(modal, { target, insert })
}

async function contentLibrary(modal: Modal, editor?: { target?: Target; insert: Hooks['insert'] }) {
  modal('Saved content', '<div class="version-panel saved-content"><p role="status">Opening…</p></div>')
  const loading = $('.saved-content')
  const dialog = loading.closest('dialog')!
  // Leave no library text in the dashboard DOM after closing. An earlier
  // dialog can dispatch a queued close after this one has already opened.
  function closed() {
    if (dialog.open) return
    dialog.removeEventListener('close', closed)
    if ($('.saved-content', dialog)) dialog.replaceChildren()
  }
  dialog.addEventListener('close', closed)
  let items: Achievement[]
  try {
    items = await listAchievements()
  } catch {
    loading.innerHTML =
      '<p role="alert">Unable to open saved content. Check browser storage and try again.</p>'
    return
  }
  if (!loading.isConnected || !dialog.open) return

  const target = editor?.target
  const text = target ? fieldValue(target.field) : ''
  const caret = target?.caret
  const selection =
    caret && text.slice(Math.min(caret.anchor, caret.focus), Math.max(caret.anchor, caret.focus))
  const source = selection || text
  const hint =
    target?.field.dataset.hint ||
    target?.field.getAttribute('aria-label') ||
    target?.field.getAttribute('placeholder')
  const destination = target
    ? `<p class="achievement-target"><span>${selection ? 'Replace selected text' : 'Insert at the cursor'}</span>${hint ? ' · <b translate="no">' + escape(hint) + '</b>' : ''}</p>`
    : '<p>Select a field in the editor to insert saved text.</p>'
  let query = ''
  let filter = ''

  function list(message = '', focus?: string) {
    const canSave = !!source.trim()
    modal(
      'Saved content',
      `<div class="version-panel saved-content">
      ${
        items.length
          ? destination
          : `<div class="content-empty">${icon('library')}
        <b>Keep your best wording handy</b>
        <p>Save a summary, a skill or a paragraph from a cover letter to use in another application.</p></div>`
      }
      <div class="version-actions">
        ${canSave ? '<button type="button" class="btn primary" data-save-selection>' + icon('copy') + (selection ? 'Save selected text' : 'Save field text') + '</button>' : ''}
        <button type="button" class="btn ${canSave ? '' : 'primary'}" data-new-achievement>${icon('plus')}Add text</button>
      </div>
      <p role="status" class="achievement-status">${message}</p>
      ${
        items.length
          ? `<div class="content-filters">
        <input type="search" aria-label="Search saved content" placeholder="Search by name or text" autocomplete="off" spellcheck="false">
        <select aria-label="Filter by category"><option value="">All categories</option>${options}</select>
      </div>
      <div class="content-count" role="status"></div>
      <div class="content-results"></div>`
          : ''
      }
      <p class="fine">${icon('lock')}<span>Saved content stays in this browser and is separate from document backups.</span></p>
      </div>`,
    )
    $('[data-new-achievement]').onclick = () => form('')
    if (canSave) $('[data-save-selection]').onclick = () => form(source)
    if (items.length) {
      const search = $<HTMLInputElement>('.content-filters input')
      const category = $<HTMLSelectElement>('.content-filters select')
      search.value = query
      category.value = filter
      function update() {
        query = search.value
        filter = category.value
        const term = query.trim().toLowerCase()
        const results = items.filter(
          (item) =>
            (!filter || filter === categoryOf(item)) &&
            (!term || [item.name, item.text].some((s) => s.toLowerCase().includes(term))),
        )
        $('.content-count').innerHTML = `<span>Results</span> <b>${results.length}</b>`
        rows(results)
      }
      search.oninput = category.onchange = () => {
        $('.achievement-status').textContent = ''
        update()
      }
      update()
    }
    if (focus) $(focus, dialog)?.focus()
  }

  function rows(results: Achievement[]) {
    const container = $('.content-results')
    if (!results.length) {
      container.innerHTML = `<p>No matching text</p><button class="btn" type="button">Clear filters</button>`
      $('button', container).onclick = () => {
        query = filter = ''
        list('', '.content-filters input')
      }
      return
    }
    container.innerHTML = results
      .map(
        (item, index) => `<article class="achievement-row" aria-labelledby="achievement-${index}">
        <div class="content-heading"><b translate="no" id="achievement-${index}">${escape(item.name)}</b>
          <span>${categories[categoryOf(item)]}</span></div>
        <div class="achievement-text" translate="no">${escape(item.text)}</div>
        <div class="version-actions">
          <button type="button" class="btn text-btn" data-delete-achievement aria-label="Delete" title="Delete" aria-describedby="achievement-${index}">${icon('delete')}</button>
          <button type="button" class="btn" data-copy-content aria-describedby="achievement-${index}">${icon('copy')}Copy text</button>
          ${target ? `<button type="button" class="btn primary" data-insert-achievement aria-describedby="achievement-${index}">${icon('plus')}Insert</button>` : ''}
        </div>
        <p role="status" class="copy-feedback"></p>
      </article>`,
      )
      .join('')
    all('.achievement-row', container).forEach((row, i) => {
      const item = results[i]
      $('[data-delete-achievement]', row).onclick = () => remove(item, i)
      $('[data-copy-content]', row).onclick = async () => {
        const status = $('.copy-feedback', row)
        try {
          await navigator.clipboard.writeText(item.text)
          status.textContent = 'Text copied.'
        } catch {
          if (!row.isConnected || !dialog.open) return
          // Select in a native control so touch users can use the platform's Copy command.
          const area = document.createElement('textarea')
          area.readOnly = true
          area.value = item.text
          area.setAttribute('aria-labelledby', 'achievement-' + i)
          $('.achievement-text', row).replaceChildren(area)
          status.textContent = 'Copying is blocked. Use your device’s Copy command.'
          area.focus()
          area.select()
        }
      }
      if (target && editor) {
        $('[data-insert-achievement]', row).onclick = () => {
          if (!target.field.isConnected || fieldValue(target.field) !== text) {
            $('.copy-feedback', row).textContent = 'The field changed. Select it again before inserting.'
            return
          }
          dialog.close()
          editor.insert(target.field, target.caret, item.text)
        }
      }
    })
  }

  function form(value: string) {
    modal(
      'Add text',
      `<form class="version-panel saved-content" id="achievement-form">
      <label>Category<select name="category">${options}</select></label>
      <label><span data-name-label></span><input required maxlength="80" name="name" autocomplete="off" spellcheck="false" translate="no"></label>
      <label><span data-text-label></span><textarea required name="text" rows="5" spellcheck="false" translate="no"></textarea></label>
      <p role="alert" class="achievement-status"></p>
      <div class="version-actions">
        <button type="button" class="btn" data-cancel-achievement>Cancel</button>
        <button type="submit" class="btn primary"></button>
      </div></form>`,
    )
    const form = $<HTMLFormElement>('#achievement-form')
    const category = $<HTMLSelectElement>('select', form)
    const name = $<HTMLInputElement>('input', form)
    const content = $<HTMLTextAreaElement>('textarea', form)
    const submit = $<HTMLButtonElement>('[type=submit]', form)
    const error = $('.achievement-status', form)
    const field = target?.field.closest<HTMLElement>('[data-field]')?.dataset.field
    category.value = filter || (field?.startsWith('letter.') ? 'letter' : editor ? 'achievement' : 'summary')
    function labels() {
      const achievement = category.value === 'achievement'
      $('[data-name-label]', form).textContent = achievement ? 'Achievement name' : 'Name'
      $('[data-text-label]', form).textContent = achievement ? 'Achievement text' : 'Text'
      submit.textContent = achievement ? 'Save achievement' : 'Save text'
    }
    category.onchange = labels
    labels()
    content.value = value
    name.focus()
    $('[data-cancel-achievement]').onclick = () =>
      list('', value ? '[data-save-selection]' : '[data-new-achievement]')
    form.onsubmit = async (event) => {
      event.preventDefault()
      event.stopPropagation()
      if (submit.disabled) return
      if (!name.value.trim() || !content.value.trim() || content.value.length > LIMITS.line) {
        error.textContent =
          content.value.length > LIMITS.line ? 'Choose a shorter passage.' : 'Enter a name and text.'
        return
      }
      submit.disabled = true
      try {
        const saved = await saveAchievement(name.value, content.value, category.value as ContentCategory)
        if (!form.isConnected || !dialog.open) return
        items.unshift(saved)
        query = ''
        if (filter) filter = categoryOf(saved)
        list(saved.category === 'achievement' ? 'Achievement saved.' : 'Text saved.')
      } catch {
        error.textContent = 'Unable to save. Keep a copy of your text and try again.'
        submit.disabled = false
      }
    }
  }

  function remove(item: Achievement, index: number) {
    const achievement = categoryOf(item) === 'achievement'
    modal(
      achievement ? 'Delete achievement?' : 'Delete saved text?',
      `<div class="version-panel saved-content">
      <b translate="no">${escape(item.name)}</b>
      <div class="achievement-text" translate="no">${escape(item.text)}</div>
      <p>Text already inserted in resumes and cover letters stays there.</p>
      <p role="alert" class="achievement-status"></p>
      <div class="version-actions">
        <button type="button" class="btn" data-cancel-achievement>Cancel</button>
        <button type="button" class="btn ui-button ui-danger" data-confirm-delete>${icon('delete')}${achievement ? 'Delete achievement' : 'Delete text'}</button>
      </div></div>`,
    )
    $('[data-cancel-achievement]').onclick = () =>
      list('', `[data-delete-achievement][aria-describedby="achievement-${index}"]`)
    const confirm = $<HTMLButtonElement>('[data-confirm-delete]')
    confirm.onclick = async () => {
      confirm.disabled = true
      try {
        await deleteAchievement(item)
        if (!confirm.isConnected || !dialog.open) return
        items = items.filter((saved) => saved.id !== item.id)
        if (!items.length) query = filter = ''
        list(achievement ? 'Achievement deleted.' : 'Text deleted.')
      } catch (error) {
        if (!confirm.isConnected || !dialog.open) return
        $('.achievement-status').textContent =
          error instanceof ConflictError
            ? 'Saved content changed in another tab. Close and reopen to refresh.'
            : 'Unable to delete. Try again.'
        confirm.disabled = error instanceof ConflictError
      }
    }
  }
  list()
}
