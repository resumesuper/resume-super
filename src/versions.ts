import { LIMITS, type Draft } from './backup'
import { designOptions, kinds, type Resume } from './model'
import { t } from './locale'
import type { Caret } from './selection'
import {
  deleteAchievement,
  listAchievements,
  previousVersions,
  saveAchievement,
  type Achievement,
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
    design.portrait && t(design.portrait === 'square' ? 'Square photo' : 'Rounded photo'),
  ]
    .filter(Boolean)
    .join(' · ')
  return `<span class="version-style" translate="no">${escape(style)}</span>`
}
function versionDetails(doc: Draft) {
  return `<span class="version-meta"><span>Version</span> ${doc.revision} · <span translate="no">${timestamp(doc)}</span></span>${styleDetails(doc.data.design)}`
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
  const photo = data.photo
    ? `<img alt="Profile photo" width="48" height="48" style="border-radius:${radius}" src="${escape(data.photo)}">`
    : ''
  return `<div class="version-page" role="region" aria-label="${escape(label)}" tabindex="0" style="border-top-color:${data.design.color}">
    ${photo}<strong translate="no">${escape(fullName)}</strong><div translate="no">${escape(role)}</div>
    <div translate="no">${details}</div>${sections}
    ${photo || fullName || role || details || sections ? '' : '<span>Empty resume</span>'}${letter}</div>`
}

export function conflictPreview(saved: Draft, local: Draft) {
  return `<div class="version-panel conflict-review">
    <strong>Saved in this browser</strong>
    <div translate="no">${escape(saved.data.name)}</div>${versionDetails(saved)}${preview(saved.data, 'Saved in this browser')}
    <details><summary>Unsaved edits in this tab</summary>
      <div translate="no">${escape(local.data.name)}</div>${styleDetails(local.data.design)}${preview(local.data, 'Unsaved edits in this tab')}
    </details>
    <p>Opening the saved resume will discard this tab’s edits. Save a copy to keep both versions.</p>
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
      <div class="version-current"><span>Current resume</span><b translate="no">${escape(doc.data.name)}</b></div>
      ${
        rows
          ? '<p>Preview a previous save before restoring it.</p>' + rows
          : '<p>Earlier versions will appear here as you edit this resume.</p>'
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
      <p>Restoring replaces the resume, design and cover letter. Your current work stays in Version history.</p>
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

export async function showAchievements(target: Target | undefined, { modal, insert }: Hooks) {
  let items = await listAchievements()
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
    : '<p>Select a field on your resume first to insert saved text.</p>'

  function list(message = '') {
    const rows = items
      .map(
        (item, index) => `<article class="achievement-row" aria-labelledby="achievement-${index}">
      <b translate="no" id="achievement-${index}">${escape(item.name)}</b><div class="achievement-text" translate="no">${escape(item.text)}</div>
      <div class="version-actions">
        <button type="button" class="btn text-btn" data-delete-achievement aria-describedby="achievement-${index}">${icon('delete')}Delete</button>
        ${target ? `<button type="button" class="btn" data-insert-achievement aria-describedby="achievement-${index}">${icon('plus')}Insert</button>` : ''}
      </div></article>`,
      )
      .join('')
    modal(
      'Saved achievements',
      `<div class="version-panel">
      <div class="version-actions">
        ${source.trim() ? '<button type="button" class="btn primary" data-save-selection>' + icon('copy') + (selection ? 'Save selected text' : 'Save field text') + '</button>' : ''}
        <button type="button" class="btn ${source.trim() ? '' : 'primary'}" data-new-achievement>${icon('plus')}New achievement</button>
      </div>
      <p role="status" class="achievement-status">${message}</p>
      ${rows ? destination + rows : '<p>Save a result or accomplishment here to reuse it across resumes.</p>'}
      <p class="fine">Saved achievements stay in this browser and are separate from your resume backups.</p></div>`,
    )
    $('[data-new-achievement]').onclick = () => form('')
    const save = $('[data-save-selection]')
    if (save) save.onclick = () => form(source)
    all('[data-delete-achievement]').forEach((button, i) => {
      button.onclick = () => remove(items[i])
    })
    all('[data-insert-achievement]').forEach((button, i) => {
      button.onclick = () => {
        if (!target || !target.field.isConnected || fieldValue(target.field) !== text) {
          $('.achievement-status').textContent = 'The field changed. Select it again before inserting.'
          return
        }
        const { field, caret } = target
        const value = items[i].text
        button.closest('dialog')!.close()
        insert(field, caret, value)
      }
    })
  }

  function form(value: string) {
    modal(
      'New achievement',
      `<form class="version-panel" id="achievement-form">
      <label>Achievement name<input required maxlength="80" name="name" autocomplete="off" spellcheck="false" translate="no"></label>
      <label>Achievement text<textarea required name="text" rows="5" spellcheck="false" translate="no"></textarea></label>
      <p role="alert" class="achievement-status"></p>
      <div class="version-actions">
        <button type="button" class="btn" data-cancel-achievement>Cancel</button>
        <button type="submit" class="btn primary">Save achievement</button>
      </div></form>`,
    )
    const form = $<HTMLFormElement>('#achievement-form')
    const name = $<HTMLInputElement>('input', form)
    const content = $<HTMLTextAreaElement>('textarea', form)
    const error = $('.achievement-status', form)
    content.value = value
    name.focus()
    $('[data-cancel-achievement]').onclick = () => list()
    form.onsubmit = async (event) => {
      event.preventDefault()
      event.stopPropagation()
      if (!name.value.trim() || !content.value.trim() || content.value.length > LIMITS.line) {
        error.textContent =
          content.value.length > LIMITS.line
            ? 'Choose a shorter passage.'
            : 'Enter a name and achievement text.'
        return
      }
      const submit = $<HTMLButtonElement>('[type=submit]', form)
      submit.disabled = true
      try {
        const saved = await saveAchievement(name.value, content.value)
        if (!form.closest('dialog')?.open) return
        items.unshift(saved)
        list('Achievement saved.')
      } catch {
        error.textContent = 'Unable to save. Keep a copy of your text and try again.'
        submit.disabled = false
      }
    }
  }

  function remove(item: Achievement) {
    modal(
      'Delete achievement?',
      `<div class="version-panel">
      <b translate="no">${escape(item.name)}</b><p>Text already inserted in resumes stays there.</p>
      <p role="alert" class="achievement-status"></p>
      <div class="version-actions">
        <button type="button" class="btn" data-cancel-achievement>Cancel</button>
        <button type="button" class="btn" data-confirm-delete>${icon('delete')}Delete achievement</button>
      </div></div>`,
    )
    $('[data-cancel-achievement]').onclick = () => list()
    const confirm = $<HTMLButtonElement>('[data-confirm-delete]')
    confirm.onclick = async () => {
      confirm.disabled = true
      try {
        await deleteAchievement(item.id)
        if (!confirm.closest('dialog')?.open) return
        items = items.filter((saved) => saved.id !== item.id)
        list('Achievement deleted.')
      } catch {
        $('.achievement-status').textContent = 'Unable to delete. Try again.'
        confirm.disabled = false
      }
    }
  }
  list()
}
