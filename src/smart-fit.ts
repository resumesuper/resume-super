import type { Entry, Mark, Resume } from './model'
import { isText } from './model'
import { LIMITS } from './backup'
import { spliceLines } from './marks'
import { $, icon } from './ui'
import './smart-fit.css'

type Example = { entry: string; text: string; index: number; runs: Mark[] }
type Update = (edit: () => void) => void
type Watch = { quote: string; examples: Example[]; present: boolean }
const watches: Watch[] = []
const t = (en: string, id: string) => (document.documentElement.lang === 'id' ? id : en)
let bar: HTMLButtonElement | undefined
let detail: HTMLDialogElement | undefined
let active: Resume | undefined

// Only explicitly chosen quotes and lines survive the comparison. Never place
// the job post, watch list or prompts in history, storage, or a document.
function clear() {
  watches.length = 0
  active = undefined
  detail?.close()
  detail?.remove()
  detail = undefined
  bar?.remove()
  bar = undefined
  window.removeEventListener('pagehide', clear)
}

function visible(data: Resume) {
  return data.sections
    .filter((s) => !s.hidden && !isText(s.kind))
    .flatMap((s) => s.entries.filter((e) => !e.hidden))
}
export function checkEvidence(data?: Resume) {
  if (!data) return clear()
  if (!bar) return
  active = data
  const entries = visible(data)
  for (const watch of watches) {
    watch.present = watch.examples.some((ex) =>
      entries.some((e) => e.id === ex.entry && e.lines.includes(ex.text)),
    )
  }
  const missing = watches.filter((w) => !w.present).length
  const count = missing || watches.length
  const message = missing
    ? t('Review changed evidence', 'Periksa bukti yang berubah')
    : t('Watching evidence', 'Memantau bukti')
  const text = 'Smart Fit · ' + message + ' (' + count + ')'
  if (bar.textContent !== text) {
    bar.textContent = text
    bar.classList.toggle('fit-alert', !!missing)
  }
}

export function watchEvidence(data: Resume, update: Update, quote: string, entry: Entry, index: number) {
  const text = entry.lines[index]
  if (!text?.trim() || !visible(data).includes(entry)) return
  let item = watches.find((w) => w.quote === quote)
  if (!item) {
    item = { quote, examples: [], present: true }
    watches.push(item)
  }
  if (!item.examples.some((ex) => ex.text === text && ex.entry === entry.id)) {
    item.examples.push({ text, entry: entry.id, index, runs: structuredClone(entry.format?.[index] ?? []) })
  }
  if (!bar) {
    bar = document.createElement('button')
    bar.type = 'button'
    bar.id = 'fit-status'
    bar.translate = false
    bar.setAttribute('aria-live', 'polite')
    bar.setAttribute('aria-haspopup', 'dialog')
    bar.onclick = () => show(update)
    $('main').before(bar)
    window.addEventListener('pagehide', clear)
  }
  checkEvidence(data)
}

function show(update: Update) {
  if (!active || detail?.open) return
  const dialog = document.createElement('dialog')
  detail = dialog
  dialog.id = 'fit-evidence'
  dialog.setAttribute('aria-labelledby', 'fit-title')
  dialog.translate = false
  const close = () => {
    dialog.close()
    dialog.remove()
    detail = undefined
  }
  dialog.oncancel = (e) => {
    e.preventDefault()
    close()
  }
  dialog.innerHTML = `<header><h2 id="fit-title" tabindex="-1" autofocus>Smart Fit</h2><button type="button" class="icon-btn" aria-label="${t('Close', 'Tutup')}">${icon('x')}</button></header>
    <p>${t('Checks for the exact bullets you chose. If you changed the wording, decide whether the new version still supports the requirement.', 'Memeriksa teks persis dari poin yang Anda pilih. Jika teks berubah, pastikan versi baru masih mendukung persyaratan.')}</p>
    <div data-watches></div>
    <button type="button" class="ui-button" data-stop>${t('Clear all checks', 'Hapus semua pemeriksaan')}</button>`
  $('header button', dialog).onclick = close
  $('[data-stop]', dialog).onclick = clear
  const list = $('[data-watches]', dialog)
  for (const watch of [...watches].sort((a, b) => Number(a.present) - Number(b.present))) {
    const row = document.createElement('section')
    row.innerHTML = `<small>${watch.present ? t('Evidence still visible', 'Bukti masih terlihat') : t('Last chosen example changed or hidden', 'Contoh terakhir berubah atau tersembunyi')}</small>
      <strong></strong><div></div><button type="button" class="ui-button ui-quiet" data-forget>${watch.present ? t('Stop watching', 'Berhenti memantau') : t('Keep edit', 'Pertahankan perubahan')}</button>`
    $('strong', row).textContent = watch.quote
    $('[data-forget]', row).onclick = () => {
      watches.splice(watches.indexOf(watch), 1)
      close()
      if (!watches.length) clear()
      else checkEvidence(active)
    }
    for (const example of watch.examples) {
      const line = document.createElement('blockquote')
      line.textContent = example.text
      const examples = $('div', row)
      examples.append(line)
      if (watch.present) continue
      const entry = visible(active).find((e) => e.id === example.entry)
      if (!entry || entry.lines.length >= LIMITS.lines) {
        const hint = document.createElement('p')
        hint.textContent = t(
          'Show the original entry, use Undo or copy this line manually.',
          'Tampilkan entri asli, gunakan Urungkan atau salin poin ini secara manual.',
        )
        examples.append(hint)
        continue
      }
      const add = document.createElement('button')
      add.type = 'button'
      add.className = 'ui-button ui-primary'
      add.textContent = t('Restore as separate bullet', 'Pulihkan sebagai poin terpisah')
      add.onclick = () => {
        if (
          !active ||
          !visible(active).includes(entry) ||
          entry.lines.length >= LIMITS.lines ||
          entry.lines.includes(example.text)
        )
          return
        close()
        // Preserve newer work. Never overwrite a different line after a move.
        update(() => {
          const at = Math.min(example.index, entry.lines.length)
          spliceLines(entry, at, 0, example.text)
          if (example.runs.length) (entry.format ??= {})[at] = structuredClone(example.runs)
        })
        bar?.focus()
      }
      examples.append(add)
    }
    list.append(row)
  }
  document.body.append(dialog)
  dialog.showModal()
}
