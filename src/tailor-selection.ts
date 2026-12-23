import { $ } from './ui'
import { example, rank } from './job-ranking'
import './tailor-selection.css'

const encoder = new TextEncoder()
const maxBytes = 3600
const link =
  /@|:\/\/|www\.|\b[a-z0-9-]+\.(?:com|org|net|id|io|co|dev|edu|gov|app|me|jobs|ly|ai|biz|info|uk)\b/iu
const phone = /\+?\(?\d(?:[ ()+.-]*\d){7,}/g
const unsafe =
  /[<>{}|\x60\p{Cc}\p{Cf}\p{Zl}\p{Zp}\ud800-\udfff]|\S{241}|\*\*|__|\]\s*\(|&(?:lt|gt|#\d+);|\b(?:mailto|tel|javascript|data):/iu
const compact = (text: string) => text.normalize('NFKC').trim().replace(/\s+/gu, ' ')

// Mask the writer's profile values and common contact formats in an isolated
// preview. Other identifying details still need the writer's review.
function redactor(personal: string[], marker: string) {
  const literals = personal
    .map(compact)
    .filter((text) => text && text.length <= 300)
    .sort((a, b) => b.length - a.length)
    .map((text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  const known = literals.length
    ? new RegExp('(?<![\\p{L}\\p{N}])(?:' + literals.join('|') + ')(?![\\p{L}\\p{N}])', 'giu')
    : null
  return (text: string) => {
    const cleaned = compact(text)
      .replace(/\S+/gu, (word) => (link.test(word) ? marker : word))
      .replace(phone, marker)
    return known ? cleaned.replace(known, marker) : cleaned
  }
}

export type SelectionDraft = Record<'requirements' | 'examples', { text: string; checked: boolean }[]>
type Payload = { requirements: string[]; examples: string[] }
const size = (data: Payload) => encoder.encode(JSON.stringify(data)).length

export function prepareSelection(
  host: HTMLElement,
  requirements: string[],
  examples: { text: string; section: string }[],
  personal: string[],
  changed: () => void,
  update: () => void,
  id: boolean,
  saved?: SelectionDraft,
) {
  const t = (en: string, indo: string) => (id ? indo : en)
  const marker = t('[redacted]', '[disamarkan]')
  const redact = redactor(personal, marker)
  host.classList.add('tailor-selection')
  host.innerHTML = `
    <p>${t('Remove private details. Edits here won’t change your resume.', 'Hapus data pribadi. Perubahan di sini tidak mengubah CV Anda.')}</p>
    <button type="button" data-find-consent class="ui-button ui-quiet">${t('Review permission to share', 'Periksa izin pengiriman')} ↓</button>
    <fieldset><legend>${t('Job requirements', 'Persyaratan kerja')} <span></span></legend></fieldset>
    <fieldset><legend>${t('Resume examples', 'Contoh dari CV')} <span></span></legend></fieldset>
    <div role="alert"></div>
    <label class="selection-consent">
      <input type="checkbox" data-context-consent autocomplete="off">
      <span>${t('I agree to send the checked job and resume lines and my language (English) to Cloudflare Workers AI for this comparison only.', 'Saya setuju mengirim baris lowongan dan CV yang dicentang beserta pilihan bahasa (Bahasa Indonesia) ke Cloudflare Workers AI hanya untuk perbandingan ini.')}</span>
    </label>`
  const consent = $<HTMLInputElement>('[data-context-consent]', host)
  const warning = $('[role=alert]', host)
  warning.tabIndex = -1
  $('[data-find-consent]', host).onclick = () => {
    const target = consent.disabled ? warning : consent
    target.focus({ preventScroll: true })
    target.scrollIntoView({ block: 'center' })
  }

  const [job, resume] = host.querySelectorAll('fieldset')
  let approved = ''

  function row(group: HTMLFieldSetElement, index: number, text: string, section?: string) {
    const name = group === job ? t('Requirement', 'Persyaratan') : t('Example', 'Contoh')
    const title = [name + ' ' + (index + 1), section].filter(Boolean).join(' · ')
    const wrap = document.createElement('div')
    wrap.innerHTML = `<label><input type="checkbox" autocomplete="off"><span aria-hidden="true">${index + 1}</span></label>
      <textarea class="ui-input" rows="1" spellcheck="false" autocomplete="off" autocapitalize="off"></textarea>
      <small aria-hidden="true"></small>`
    const check = $<HTMLInputElement>('input', wrap)
    const field = $<HTMLTextAreaElement>('textarea', wrap)
    const count = $('small', wrap)
    check.setAttribute('aria-label', title)
    field.id = (group === job ? 'job-line-' : 'resume-line-') + index
    check.setAttribute('aria-describedby', field.id)
    field.setAttribute(group === job ? 'data-context-requirement' : 'data-context-example', String(index))
    field.setAttribute('aria-label', title)
    field.value = redact(text)
    check.onchange = field.oninput = () => {
      uncheck()
      changed()
    }
    group.append(wrap)
    return { index, field, check, count, wrap }
  }
  const groups = [
    { key: 'requirements', max: 5, host: job, rows: requirements.map((text, i) => row(job, i, text)) },
    {
      key: 'examples',
      max: 12,
      host: resume,
      rows: examples.map((line, i) => row(resume, i, line.text, line.section)),
    },
  ] as const

  function problem(text: string, selected: string[]) {
    if (text === marker)
      return t(
        'Replace the hidden detail with an example or uncheck it.',
        'Ganti detail yang disamarkan dengan contoh atau hapus centangnya.',
      )
    if (!text || text.length > 300)
      return t('Enter 1–300 characters per line.', 'Isi 1–300 karakter per baris.')
    if (unsafe.test(text.normalize('NFKC')) || redact(text) !== compact(text))
      return t(
        'Remove contact details, links, markup or line breaks.',
        'Hapus kontak, tautan, markah, atau baris baru.',
      )
    if (selected.some((s) => compact(s).toLowerCase() === compact(text).toLowerCase()))
      return t('Remove duplicate lines.', 'Hapus baris yang sama.')
    return ''
  }

  // Leave room for at least one example even for long, multilingual postings.
  // Selection defaults run once. Editing never rechecks an excluded line.
  const initial: Payload = { requirements: [], examples: [] }
  for (const group of groups) {
    const selected = initial[group.key]
    // For a long resume, offer one strong candidate per requirement before
    // filling the shortlist. Preserve document order and stable references.
    const limit = group.key === 'examples' ? Math.max(4, initial.requirements.length) : group.max
    let candidates = group.rows
    if (!saved && group.key === 'examples' && candidates.length > limit) {
      const profiles = candidates.map(({ field }) => example(field.value))
      const ranked = initial.requirements.map((quote) => rank({ quote, level: 'required' }, profiles))
      const suggested = ranked.flatMap((list) => list.slice(0, 1).filter((item) => item.score > 0))
      const order = new Set([...suggested.map(({ i }) => i), ...candidates.map(({ index }) => index)])
      candidates = Array.from(order, (i) => group.rows[i])
    }
    for (const { field, check, index } of candidates) {
      if (saved) {
        field.value = saved[group.key][index].text
        check.checked = saved[group.key][index].checked
        continue
      }
      if (selected.length === limit || problem(field.value, selected)) continue
      selected.push(field.value)
      const reserve = group.key === 'requirements' ? 1000 : 0
      if (size(initial) + reserve > maxBytes) selected.pop()
      else check.checked = true
    }
    if (group.rows.length > limit && group.rows.some(({ check }) => !check.checked)) {
      const toggle = document.createElement('button')
      toggle.type = 'button'
      toggle.className = 'ui-button ui-quiet'
      toggle.dataset.moreLines = group.key
      const display = (all: boolean) => {
        // Never collapse a selected field. Only reflow on explicit toggle,
        // so unchecking a line won't pull focus away from its checkbox.
        for (const { wrap, check } of group.rows) wrap.hidden = !all && !check.checked
        toggle.setAttribute('aria-expanded', String(all))
        toggle.textContent = all
          ? t('Show selected only', 'Hanya tampilkan pilihan')
          : t(`Show all ${group.rows.length}`, `Tampilkan semua (${group.rows.length})`)
      }
      $('legend', group.host).after(toggle)
      toggle.onclick = () => display(toggle.getAttribute('aria-expanded') !== 'true')
      display(!group.rows.some(({ check }) => check.checked))
    }
  }

  function validate() {
    const data: Payload = { requirements: [], examples: [] }
    let error = ''
    for (const group of groups) {
      const selected = data[group.key]
      for (const { field, check, count } of group.rows) {
        const text = field.value.trim()
        field.disabled = !check.checked
        count.textContent = check.checked && text.length > 270 ? text.length + ' / 300' : ''
        const issue = check.checked && problem(text, selected)
        field.setAttribute('aria-invalid', String(!!issue))
        if (issue) error ||= issue
        if (check.checked) selected.push(text)
      }
      $('legend span', group.host).textContent = selected.length + ' / ' + group.max
      if (!selected.length || selected.length > group.max)
        error ||= t('Select 1–5 requirements and 1–12 examples.', 'Pilih 1–5 persyaratan dan 1–12 contoh.')
    }
    const bytes = size(data)
    if (bytes > maxBytes || encoder.encode(JSON.stringify(JSON.stringify(data))).length > 4400)
      error ||= t(
        'Shorten the text or uncheck a line to fit.',
        'Persingkat teks atau hapus centang pada beberapa baris.',
      )
    warning.textContent = error
    consent.disabled = !!error
    return error ? null : data
  }
  function uncheck() {
    approved = ''
    consent.checked = false
    validate()
  }
  consent.onchange = () => {
    approved = consent.checked ? JSON.stringify(validate()) : ''
    update()
  }
  uncheck()
  return {
    read() {
      const data = validate()
      if (!data || !consent.checked || JSON.stringify(data) !== approved) return null
      return { ...data, consent: true as const }
    },
    uncheck,
    snapshot: (): SelectionDraft => {
      const remember = ({ field, check }: ReturnType<typeof row>) => ({
        text: field.value,
        checked: check.checked,
      })
      return { requirements: groups[0].rows.map(remember), examples: groups[1].rows.map(remember) }
    },
    selection: () => ({
      requirements: groups[0].rows.filter((r) => r.check.checked).map((r) => r.index),
      examples: groups[1].rows.filter((r) => r.check.checked).map((r) => r.index),
    }),
  }
}
