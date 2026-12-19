import { paginate, resume, visiblePageText, workspace } from './layout'
import { $, all, choice, escape } from './ui'
import { buildPdf } from './pdf'
import { ImportError, readFile } from './read-file'
import { t } from './locale'

// PDF readers infer whitespace between runs. Compare the sequence of characters
// independently of spacing and capitalization, and also expose the actual readback.
const normalize = (text: string) => text.normalize('NFKC').replace(/\s/g, '').toUpperCase()

export async function checkPdf(signal: AbortSignal) {
  const { scrollTop, scrollLeft } = workspace
  const preview = resume.classList.contains('preview')
  const restore = () => {
    signal.removeEventListener('abort', restore)
    resume.classList.toggle('preview', preview)
    paginate()
    workspace.scrollTo(scrollLeft, scrollTop)
  }
  signal.throwIfAborted()
  signal.addEventListener('abort', restore, { once: true })
  resume.classList.add('preview')
  let expected: string
  let bytes: Uint8Array
  try {
    await Promise.all([
      document.fonts.ready,
      $<HTMLImageElement>('.portrait img')
        ?.decode()
        .catch(() => {
          throw new Error('Photo unavailable')
        }),
    ])
    signal.throwIfAborted()
    const content = visiblePageText()
    if (!content.some((text) => text.trim())) return '<p>Add your details before testing the PDF.</p>'
    const numbers = all('.page-number', resume)
    expected = content.map((text, i) => text + (numbers[i]?.textContent ?? '')).join('\n')
    bytes = await buildPdf('Resume')
  } finally {
    if (!signal.aborted) restore()
  }
  signal.throwIfAborted()
  let actual: string
  try {
    actual = await readFile(new File([new Uint8Array(bytes)], 'resume.pdf'), signal)
  } catch (error) {
    if (error instanceof ImportError)
      return (
        '<p>We could not compare this PDF. You can still review the text order and download your file.</p>' +
        choice('plain-text', 'content', 'Check text order')
      )
    throw error
  }
  const same = normalize(actual) === normalize(expected)
  const verdict = same ? 'The text came through in order' : 'Check for missing or reordered text'
  return `<div class="pdf-verdict"><strong>${t(verdict)}</strong>
    <p>${same ? 'The PDF reader found the expected characters in order, ignoring case and spacing. Other readers may differ.' : 'This reader found a difference. Check the text below against your page. A simpler layout may help.'}</p>
    <h3>Text read from the PDF</h3>
    <pre class="reading" translate="no" tabindex="0">${escape(actual)}</pre></div>`
}
