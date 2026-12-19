import type { Save } from './import-review'
import { t } from './locale'
import { $, icon } from './ui'
import './importer.css'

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
    if (!file || !dialog.open || choose.disabled) return
    choose.disabled = true
    error.textContent = ''
    status.textContent = t('Reading text…')
    const controller = new AbortController()
    function failed(message: string) {
      if (!dialog.open || controller.signal.aborted) return
      error.textContent = t(message)
      choose.disabled = false
      choose.focus()
    }
    const cancel = () => controller.abort()
    dialog.addEventListener('close', cancel)
    const timeout = setTimeout(() => {
      failed('We could not read this file. Try saving a fresh PDF or DOCX and choose it again.')
      status.textContent = ''
      cancel()
    }, 25_000)
    try {
      // A visit from the homepage can open this picker without selecting a file.
      const { reviewFile } = await import('./import-review')
      if (!dialog.open || controller.signal.aborted) return
      const issue = await reviewFile(dialog, file, save, controller.signal)
      if (issue) failed(issue)
    } catch {
      failed('Could not load this tool. Close and try again.')
    } finally {
      clearTimeout(timeout)
      dialog.removeEventListener('close', cancel)
      if (!controller.signal.aborted) status.textContent = ''
    }
  }
  document.body.append(dialog)
  dialog.showModal()
  choose.focus()
}
