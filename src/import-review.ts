import { isText, type Resume } from './model'
import { t } from './locale'
import { $, escape } from './ui'
import { ImportError, readFile, maxCharacters, type PdfWraps } from './read-file'
import { mapResume } from './map-resume'
import { reviewExit } from './review-exit'

export type Save = (data: Resume) => Promise<boolean>
type LineCheck = { key: string; kind: string; title: string; line: string; previous?: string }

export async function reviewFile(dialog: HTMLDialogElement, file: File, save: Save, signal: AbortSignal) {
  try {
    const wraps: PdfWraps = new Map()
    const text = await readFile(file, signal, wraps)
    signal.throwIfAborted()
    if (dialog.open) showReview(dialog, text, file.name, save, wraps)
  } catch (reason) {
    // Parser failures may include file content. Expose only our own messages.
    return reason instanceof ImportError
      ? reason.message
      : 'We could not read this file. Try saving a fresh PDF or DOCX and choose it again.'
  }
}

function showReview(dialog: HTMLDialogElement, text: string, filename: string, save: Save, wraps: PdfWraps) {
  const title = $('#import-title', dialog)
  const jobSelector = '#return-job [data-action=ai-tailor]'
  const job = document.querySelector<HTMLButtonElement>(jobSelector)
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
    <section id="import-checks" aria-labelledby="import-check-title" hidden>
      <h3 id="import-check-title">${t('Check for missing bullets')}</h3>
      <div></div>
    </section>
    <p class="fine" id="import-guidance" role="status"></p>
    <details>
      <summary>${t('Preview detected fields')}</summary>
      <div id="import-fields" translate="no"></div>
    </details>
    <footer>
      <button type="button" class="btn" id="import-cancel">${t('Cancel')}</button>
      <button type="button" class="btn${job ? '' : ' primary'}" id="import-confirm">${t(job ? 'Create and edit' : 'Create new resume')}</button>
      ${job ? `<button type="button" class="btn primary" id="import-return">${t('Create resume and return to job')}</button>` : ''}
    </footer>`,
  )
  const name = $<HTMLInputElement>('#import-name', dialog)
  name.value = filename.replace(/\.(pdf|docx)$/i, '').slice(0, 80)
  const review = $<HTMLTextAreaElement>('#import-review', dialog)
  review.value = text
  const map = $<HTMLInputElement>('#import-map', dialog)
  const checks = $('#import-checks', dialog)
  const choices = $('div', checks)
  const more = document.createElement('details')
  const summary = document.createElement('summary')
  more.append(summary)
  const overrides = new Set<string>()
  const fields = $('#import-fields', dialog)
  const guidance = $('#import-guidance', dialog)
  const error = $('#import-error', dialog)
  $('footer', dialog).before(error)
  const confirm = $<HTMLButtonElement>('#import-confirm', dialog)
  const resumeJob = dialog.querySelector<HTMLButtonElement>('#import-return')
  const originalName = name.value
  const originalText = review.value
  const guard = reviewExit(
    dialog,
    dialog,
    () => name.value !== originalName || review.value !== originalText || !map.checked || !!overrides.size,
    {
      question: t('Discard your import edits? Your original file will stay unchanged.'),
      keep: t('Keep editing'),
      discard: t('Discard edits'),
    },
  )
  $('#import-cancel', dialog).onclick = $('header button', dialog).onclick = () => guard.exit()
  let displayed: LineCheck[] = []
  function showChecks(rows: LineCheck[]) {
    checks.hidden = !rows.length
    // Leave an active radio and the user's keyboard focus in place when only
    // its value or unrelated text has changed.
    if (displayed.length === rows.length && rows.every((row, i) => row.key === displayed[i].key)) return
    const focused = document.activeElement?.closest('fieldset')
    const active = focused && displayed[Array.from(choices.children).indexOf(focused)]?.key
    displayed = rows
    $('#import-check-title', checks).textContent = t(
      rows.some((row) => row.previous) ? 'Check bullet points' : 'Check for missing bullets',
    )
    if (rows.length > 3) {
      summary.textContent = t('Review suggested choices') + ' (' + rows.length + ')'
      if (!more.isConnected) {
        choices.before(more)
        more.append(choices)
      }
      if (active) more.open = true
    } else if (more.isConnected) more.replaceWith(choices)
    const groups = rows.map(({ key, kind, title, line, previous }, index) => {
      const group = document.createElement('fieldset')
      const groupName = 'import-line-' + index
      const suggested = !overrides.has(key)
      const fragment = previous ? escape(previous) + ' <mark>' + escape(line) + '</mark>' : escape(line)
      const accept = previous ? 'Join with previous bullet' : 'Use as bullet'
      const change = previous ? 'Keep separate' : kind === 'work' ? 'Use as company' : 'Use as organization'
      group.innerHTML = `
        <legend translate="no"><strong>${escape(title)}</strong> ${fragment}</legend>
        <label><input type="radio" name="${groupName}" value="${previous ? 'join' : 'bullet'}" ${suggested ? 'checked' : ''}>${t(accept)}</label>
        <label><input type="radio" name="${groupName}" value="${previous ? 'separate' : 'organization'}" ${suggested ? '' : 'checked'}>${t(change)}</label>`
      group.onchange = () => {
        if ($<HTMLInputElement>('input', group).checked) overrides.delete(key)
        else overrides.add(key)
        update()
      }
      return group
    })
    choices.replaceChildren(...groups)
    if (active)
      groups[rows.findIndex((row) => row.key === active)]
        ?.querySelector<HTMLInputElement>('input:checked')
        ?.focus()
  }
  function update() {
    const content = review.value.trim()
    try {
      if (!content) throw new ImportError('Add some text before creating a resume.')
      if (content.length > maxCharacters)
        throw new ImportError(
          'Choose a shorter resume. Import supports up to 30 PDF pages and 80,000 characters.',
        )
      const seen = new Map<string, number>()
      const rows: LineCheck[] = []
      const data = mapResume(
        content,
        map.checked,
        (kind, title, line, previous) => {
          // Keep decisions on unrelated text edits. Identical tasks in separate
          // entries can be classified independently.
          const signature = JSON.stringify([kind, title, line, previous])
          const occurrence = seen.get(signature) ?? 0
          seen.set(signature, occurrence + 1)
          const key = occurrence + signature
          rows.push({ key, kind, title, line, previous })
          return !overrides.has(key)
        },
        wraps,
      )
      showChecks(rows)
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
      if (resumeJob) resumeJob.disabled = false
      return data
    } catch (reason) {
      error.textContent = t(reason instanceof ImportError ? reason.message : 'Check the text and try again.')
      fields.textContent = ''
      guidance.textContent = ''
      checks.hidden = true
      confirm.disabled = true
      if (resumeJob) resumeJob.disabled = true
    }
  }
  let timer = 0
  review.oninput = () => {
    clearTimeout(timer)
    timer = window.setTimeout(update, 150)
  }
  dialog.addEventListener('close', () => clearTimeout(timer))
  map.onchange = update
  async function create(returnToJob: boolean) {
    const data = update()
    if (!data) return
    guard.dispose()
    dialog.close()
    const saved = await save(data)
    // A failed save or a cleared posting must never open a different job.
    if (saved && returnToJob && job && job === document.querySelector(jobSelector)) job.click()
  }
  confirm.onclick = () => create(false)
  if (resumeJob && job) {
    resumeJob.onclick = () => create(true)
    // A sign-out in another tab can clear the posting during review.
    const watch = new MutationObserver(() => {
      if (job.isConnected) return
      watch.disconnect()
      if (document.activeElement === resumeJob) confirm.focus()
      resumeJob.remove()
      confirm.classList.add('primary')
      confirm.textContent = t('Create new resume')
    })
    watch.observe(document.body, { childList: true })
    dialog.addEventListener('close', () => watch.disconnect(), { once: true })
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
        [
          [e.title, e.dates, e.subtitle, e.location].filter(Boolean).join(' · '),
          ...e.lines.map((line) => (isText(s.kind) || !line ? line : '• ' + line)),
        ]
          .filter(Boolean)
          .join('\n'),
      )
      .filter(Boolean)
      .join('\n\n')
    return details ? [s.label || t('Other text'), details].join('\n') : ''
  })
  return [profile.join('\n'), ...sections].filter(Boolean).join('\n\n')
}
