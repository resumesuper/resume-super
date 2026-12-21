import type { Resume } from './model'
import { t } from './locale'
import { $ } from './ui'
import { ImportError, readFile, maxCharacters } from './read-file'
import { mapResume } from './map-resume'
import { reviewExit } from './review-exit'

export type Save = (data: Resume) => Promise<boolean>

export async function reviewFile(dialog: HTMLDialogElement, file: File, save: Save, signal: AbortSignal) {
  try {
    const text = await readFile(file, signal)
    signal.throwIfAborted()
    if (dialog.open) showReview(dialog, text, file.name, save)
  } catch (reason) {
    // Parser failures may include file content. Expose only our own messages.
    return reason instanceof ImportError
      ? reason.message
      : 'We could not read this file. Try saving a fresh PDF or DOCX and choose it again.'
  }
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
    <p class="fine" id="import-guidance" role="status"></p>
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
  const guidance = $('#import-guidance', dialog)
  const error = $('#import-error', dialog)
  $('footer', dialog).before(error)
  const confirm = $<HTMLButtonElement>('#import-confirm', dialog)
  const originalName = name.value
  const originalText = review.value
  const guard = reviewExit(
    dialog,
    dialog,
    () => name.value !== originalName || review.value !== originalText || !map.checked,
    {
      question: t('Discard your import edits? Your original file will stay unchanged.'),
      keep: t('Keep editing'),
      discard: t('Discard edits'),
    },
  )
  $('#import-cancel', dialog).onclick = $('header button', dialog).onclick = () => guard.exit()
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
      const message = !map.checked
        ? t(
            'Your text will stay in one block. Turn on field detection to match individual examples to a job.',
          )
        : hasExamples(data)
          ? ''
          : t(
              'No examples found for job matching. Put “Work Experience” or “Projects” on its own line and start each task with a dash. You can also edit later.',
            )
      if (guidance.textContent !== message) guidance.textContent = message
      error.textContent = ''
      confirm.disabled = false
      return data
    } catch (reason) {
      error.textContent = t(reason instanceof ImportError ? reason.message : 'Check the text and try again.')
      fields.textContent = ''
      guidance.textContent = ''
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
    guard.dispose()
    dialog.close()
    await save(data)
  }
  update()
  title.focus()
}

// Unstructured sections are preserved, but Tailor only offers lines from
// recognized sections and named qualifications as evidence.
function hasExamples(data: Resume) {
  return data.sections.some(
    ({ kind, entries }) =>
      kind !== 'custom' &&
      kind !== 'summary' &&
      entries.some(
        (item) =>
          ((kind === 'school' || kind === 'certificate') && item.title.trim()) ||
          item.lines.some((line) => line.trim()),
      ),
  )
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
