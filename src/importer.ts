import type { Resume } from './model'
import { t } from './locale'
import { $, icon } from './ui'
import { ImportError, readFile, maxCharacters } from './read-file'
import { mapResume } from './map-resume'
import './importer.css'

type Save = (data: Resume) => Promise<boolean>

export function startImport(save: Save) {
  if (document.getElementById('import-dialog')) return
  const dialog = document.createElement('dialog')
  dialog.id = 'import-dialog'
  dialog.setAttribute('aria-labelledby', 'import-title')
  dialog.innerHTML = `<header>
    <h2 id="import-title" tabindex="-1">${t('Import PDF or Word')}</h2>
    <button type="button" class="icon-btn" aria-label="${t('Close')}">${icon('x')}</button>
  </header>
  <div id="import-select">
    <p>${t('The file stays on this device. Review the text before creating a separate resume.')}</p>
    <p class="fine">${t('Choose a text PDF or DOCX up to 8 MB. No scans or passwords. Import reads up to 30 PDF pages or the Word document body, with a limit of 80,000 characters.')}</p>
    <input type="file" id="import-file" accept=".docx,.pdf,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" hidden>
    <button class="btn primary wide" type="button" id="import-choose">${icon('upload')}${t('Choose a file')}</button>
    <p id="import-status" role="status"></p>
  </div>
  <p id="import-error" role="alert"></p>`
  const input = $<HTMLInputElement>('#import-file', dialog)
  const choose = $<HTMLButtonElement>('#import-choose', dialog)
  const status = $('#import-status', dialog)
  const error = $('#import-error', dialog)
  const close = () => dialog.close()
  choose.onclick = () => input.click()
  $('header button', dialog).onclick = close
  dialog.onclose = () => dialog.remove()
  input.onchange = async () => {
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    choose.disabled = true
    error.textContent = ''
    status.textContent = t('Reading text…')
    const controller = new AbortController()
    const cancel = () => controller.abort()
    dialog.addEventListener('close', cancel)
    const timeout = setTimeout(cancel, 25_000)
    try {
      const text = await readFile(file, controller.signal)
      controller.signal.throwIfAborted()
      if (dialog.open) showReview(dialog, text, file.name, save)
    } catch (reason) {
      error.textContent = t(
        reason instanceof ImportError
          ? reason.message
          : 'We could not read this file. Try saving a fresh PDF or DOCX and choose it again.',
      )
      choose.disabled = false
      choose.focus()
    } finally {
      clearTimeout(timeout)
      dialog.removeEventListener('close', cancel)
      status.textContent = ''
    }
  }
  document.body.append(dialog)
  dialog.showModal()
  choose.focus()
}

function showReview(dialog: HTMLDialogElement, text: string, filename: string, save: Save) {
  const title = $('#import-title', dialog)
  title.textContent = t('Review imported text')
  $('#import-select', dialog).remove()
  dialog.insertAdjacentHTML(
    'beforeend',
    `
    <p>${t('Check the order and correct any missing text. Columns can mix together. Photos, images and styling stay in the original file.')}</p>
    <label for="import-name">${t('Resume name')}</label>
    <input id="import-name" maxlength="80" autocomplete="off" spellcheck="false" translate="no">
    <label for="import-review">${t('Extracted text')}</label>
    <textarea id="import-review" rows="9" aria-describedby="import-hint" spellcheck="false" translate="no"></textarea>
    <p class="fine" id="import-hint">${t('Put your name first and each heading on its own line. Leave a blank line between jobs.')}</p>
    <label class="import-structure"><input type="checkbox" checked id="import-map"> ${t('Organize into editable fields')}</label>
    <details>
      <summary>${t('Preview detected fields')}</summary>
      <div id="import-fields" translate="no"></div>
    </details>
    <footer>
      <button type="button" class="btn" id="import-cancel">${t('Cancel')}</button>
      <button type="button" class="btn primary" id="import-confirm">${t('Create new resume')}</button>
    </footer>`,
  )
  const name = $<HTMLInputElement>('#import-name', dialog)
  name.value = filename.replace(/\.(pdf|docx)$/i, '').slice(0, 80)
  const review = $<HTMLTextAreaElement>('#import-review', dialog)
  review.value = text
  const map = $<HTMLInputElement>('#import-map', dialog)
  const fields = $('#import-fields', dialog)
  const error = $('#import-error', dialog)
  $('footer', dialog).before(error)
  const confirm = $<HTMLButtonElement>('#import-confirm', dialog)
  $('#import-cancel', dialog).onclick = () => dialog.close()
  function update() {
    const content = review.value.trim()
    try {
      if (!content) throw new ImportError('Add some text before creating a resume.')
      if (content.length > maxCharacters)
        throw new ImportError(
          'Choose a shorter resume. Import supports up to 30 PDF pages and 80,000 characters.',
        )
      const data = mapResume(content, map.checked)
      data.name = name.value.trim() || t('My Resume')
      fields.textContent = preview(data)
      error.textContent = ''
      confirm.disabled = false
      return data
    } catch (reason) {
      error.textContent = t(reason instanceof ImportError ? reason.message : 'Check the text and try again.')
      fields.textContent = ''
      confirm.disabled = true
    }
  }
  let timer = 0
  review.oninput = () => {
    clearTimeout(timer)
    timer = window.setTimeout(update, 150)
  }
  dialog.addEventListener('close', () => clearTimeout(timer))
  map.onchange = update
  confirm.onclick = async () => {
    const data = update()
    if (!data) return
    dialog.close()
    await save(data)
  }
  update()
  title.focus()
}

function preview(data: Resume) {
  const keys = {
    fullName: 'Your name',
    role: 'Job title',
    email: 'Email',
    phone: 'Phone',
    address: 'City, State',
    website: 'Website',
  }
  const profile = (Object.keys(keys) as (keyof typeof keys)[])
    .filter((key) => data.profile[key])
    .map((key) => t(keys[key]) + ' · ' + data.profile[key])
  const sections = data.sections.map((s) => {
    const details = s.entries
      .map((e) =>
        [[e.title, e.dates, e.subtitle, e.location].filter(Boolean).join(' · '), ...e.lines]
          .filter(Boolean)
          .join('\n'),
      )
      .filter(Boolean)
      .join('\n\n')
    return details ? [s.label || t('Other text'), details].join('\n') : ''
  })
  return [profile.join('\n'), ...sections].filter(Boolean).join('\n\n')
}
