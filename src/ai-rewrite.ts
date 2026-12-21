import { mountAI } from './ai-panel'
import { aiAvailable } from './ai-available'
import { phoneMarks } from './format'
import { marks } from './marks'
import type { Mark } from './model'
import { restoreCaret } from './selection'
import { reviewExit } from './review-exit'
import { $, fields, icon } from './ui'
import './ai-rewrite.css'

const say = (en: string, id: string) => (document.documentElement.lang === 'id' ? id : en)
type PhoneInput = HTMLInputElement | HTMLTextAreaElement

// Move formatting only when the marked phrase has a unique destination.
// Never send link targets to the model or attach them to unrelated wording.
function relocate(before: string, after: string, runs: Mark[]) {
  const result: Mark[] = []
  for (let index = 0; index < runs.length;) {
    const first = index
    const run = runs[index++]
    // A single link can span separate bold and italic runs.
    while (run.href && runs[index]?.href === run.href && runs[index - 1].end === runs[index].start) index++
    if (!run.href && run.start === 0 && run.end === before.length) {
      result.push({ ...run, end: after.length })
      continue
    }
    const phrase = before.slice(run.start, runs[index - 1].end)
    const start = after.indexOf(phrase)
    const end = start + phrase.length
    if (
      !phrase ||
      start < 0 ||
      before.indexOf(phrase) !== before.lastIndexOf(phrase) ||
      after.lastIndexOf(phrase) !== start ||
      /[\p{L}\p{M}\p{N}_]$/u.test(after.slice(0, start)) ||
      /^[\p{L}\p{M}\p{N}_]/u.test(after.slice(end)) ||
      result.some((r) => start < r.end && end > r.start)
    )
      continue
    const shift = start - run.start
    for (const part of runs.slice(first, index)) {
      result.push({ ...part, start: part.start + shift, end: part.end + shift })
    }
  }
  return result.sort((a, b) => a.start - b.start)
}

function requestFields(
  host: HTMLElement,
  original: string,
  requirement: string,
  changed: () => void,
  update: () => void,
) {
  host.innerHTML = `
    <label>${say('Bullet to share', 'Poin yang akan dikirim')}<textarea rows="3" class="ui-input" data-bullet spellcheck="false" autocomplete="off"></textarea><small></small></label>
    <label>${say('Job requirement (optional)', 'Persyaratan kerja (opsional)')}<textarea rows="2" class="ui-input" data-requirement spellcheck="false" autocomplete="off"></textarea><small></small></label>
    <p role="alert" hidden></p>
    <label class="rewrite-consent"><input type="checkbox" autocomplete="off" data-consent>
      <span>${say('I agree to send these lines and my language to Cloudflare Workers AI for this rewrite. If checks fail, it may retry once automatically with the same text without using another credit.', 'Saya setuju mengirim teks dan pilihan bahasa ini ke Cloudflare Workers AI untuk menulis ulang poin ini. Jika hasilnya tidak lolos pemeriksaan, layanan dapat mencoba lagi secara otomatis satu kali dengan teks yang sama tanpa kredit tambahan.')}</span></label>`
  const bullet = $<HTMLTextAreaElement>('[data-bullet]', host)
  const focus = $<HTMLTextAreaElement>('[data-requirement]', host)
  const consent = $<HTMLInputElement>('[data-consent]', host)
  // Choose the language before confirming so a keyboard user never has
  // to go back to consent after changing the final request field.
  host.append($('.ai-fields', host.parentElement!), consent.parentElement!)
  const warning = $('[role=alert]', host)
  bullet.value = original.trim()
  focus.value = requirement.trim()
  consent.checked = false
  const valid = () => {
    const text = bullet.value.trim(),
      job = focus.value.trim()
    bullet.nextElementSibling!.textContent = text.length + ' / 600'
    focus.nextElementSibling!.textContent = job.length + ' / 500'
    const privateData =
      /[@<>{}|\p{Cc}\p{Cf}\p{Zl}\p{Zp}]|:\/\/|www\.|\b[a-z0-9-]+\.(?:com|org|net|id|io|co|dev|edu|gov|app|me|jobs|ly)\b|(?:\d[ ()+.-]*){8}|\S{241}/iu
    const error =
      !text || text.length > 600 || job.length > 500
        ? say(
            'Enter one bullet and keep both lines within the limits.',
            'Isi satu poin dan sesuaikan panjang kedua teks dengan batasnya.',
          )
        : [text, job].some((s) => privateData.test(s.normalize('NFKC')))
          ? say(
              'Use one line per field. Remove contact details, links and markup.',
              'Gunakan satu baris per kolom. Hapus kontak, tautan, dan markah.',
            )
          : ''
    warning.hidden = !error
    warning.textContent = error
    consent.disabled = !!error
    return !error
  }
  bullet.oninput = focus.oninput = changed
  consent.onchange = update
  valid()
  return {
    read: () =>
      valid() && consent.checked
        ? {
            bullet: bullet.value.trim(),
            requirement: focus.value.trim(),
            consent: true as const,
            retry: true as const,
          }
        : null,
    uncheck: () => {
      consent.checked = false
      valid()
    },
  }
}

// Every route, including job comparison and pending phone edits, targets
// a single live field. A redraw or a new binding invalidates the result.
export function showRewrite(field: HTMLElement, requirement = '', input?: PhoneInput, accepted?: () => void) {
  if (!aiAvailable || !field?.closest('#resume .bullet') || document.getElementById('ai-rewrite')) return
  const key = field.dataset.field!
  const binding = fields.get(key)
  if (!binding) return
  const before = input?.value ?? binding.value
  if (!before.trim()) return
  const runs = input ? (phoneMarks.get(input)?.() ?? []) : marks(binding)
  const source = binding.value
  const current = () =>
    field.isConnected &&
    field.closest('#resume .bullet') !== null &&
    field.getAttribute('contenteditable') === 'plaintext-only' &&
    !field.closest('[inert], #resume.preview') &&
    fields.get(key) === binding &&
    binding.value === source &&
    field.textContent === source &&
    (!input || (input.isConnected && input.value === before))
  reviewBullet(
    before,
    runs,
    requirement,
    current,
    (next, kept) => {
      accepted?.()
      const target = input ?? field
      if (input) input.value = next
      else {
        field.focus({ preventScroll: true })
        field.textContent = next
      }
      target.dispatchEvent(new CustomEvent('input', { bubbles: true, detail: kept }))
      if (input) {
        input.focus()
        input.setSelectionRange(next.length, next.length)
      } else {
        restoreCaret(field, { anchor: next.length, focus: next.length })
        field.scrollIntoView({ block: 'nearest' })
      }
    },
    !!input,
  )
}

// The copy workflow has its own in-memory text. It shares all approval and
// formatting rules without pointing at a field in the original document.
export function reviewBullet(
  before: string,
  runs: Mark[],
  requirement: string,
  current: () => boolean,
  accept: (text: string, formatting: Mark[]) => void,
  phone = false,
  manual = false,
  reviewedExcerpt?: string,
) {
  if (!current() || document.getElementById('ai-rewrite')) return
  const dialog = document.createElement('dialog')
  dialog.id = 'ai-rewrite'
  dialog.translate = false
  dialog.setAttribute('aria-labelledby', 'rewrite-heading')
  dialog.innerHTML = `<header><h2 id="rewrite-heading">${say('Rewrite one bullet', 'Tulis ulang satu poin')}</h2>
    <button type="button" class="icon-btn" aria-label="${say('Close rewrite', 'Tutup penulisan ulang')}">${icon('x')}</button></header>
    <div data-rewrite-host></div>`
  document.body.append(dialog)
  dialog.showModal()
  const host = $('[data-rewrite-host]', dialog)
  // Only guard what the applicant wrote. An untouched suggestion can be
  // dismissed immediately and a session ending must still clear AI output.
  const guard = reviewExit(
    dialog,
    host,
    () => {
      const after = host.querySelector<HTMLTextAreaElement>('[data-after]')
      return !!after && after.value !== after.defaultValue
    },
    {
      question: say('Discard your edits to this bullet?', 'Buang perubahan pada poin ini?'),
      keep: say('Keep editing', 'Lanjutkan mengedit'),
      discard: say('Discard edits', 'Buang perubahan'),
    },
  )
  let dispose = () => {}
  const close = () => {
    window.removeEventListener('pagehide', close)
    dialog.onclose = null
    guard.dispose()
    dispose()
    dialog.close()
    dialog.remove()
  }
  const dismiss = () => guard.exit(close)
  $('header button', dialog).onclick = dismiss
  dialog.onclose = close
  window.addEventListener('pagehide', close)
  const edit = document.createElement('button')
  edit.className = 'ui-button ui-quiet'
  edit.type = 'button'
  edit.dataset.manual = ''
  edit.textContent = say('Edit it myself on this device', 'Edit sendiri di perangkat ini')
  const showManual = () => {
    dispose()
    $('#rewrite-heading', dialog).textContent = say('Edit one bullet', 'Edit satu poin')
    host.innerHTML = '<div class="ai-tool"><div class="ai-box"><p></p><div class="ai-out"></div></div></div>'
    $('p', host).textContent = say(
      'Manual edit · Only on this device',
      'Edit manual · Hanya di perangkat ini',
    )
    showPair(before, $('.ai-out', host), true)
    $('[data-after]', host).focus()
  }
  if (manual) return showManual()
  edit.onclick = showManual
  dispose = mountAI(host, {
    kind: 'rewrite',
    label: say('Rewrite with AI', 'Tulis ulang dengan AI'),
    id: document.documentElement.lang === 'id',
    fields: [],
    isCurrent: current,
    rewrite: {
      explain: say(
        'Remove names and private details. The model sees your bullet or one sentence from it, plus up to six words shared with the job requirement.',
        'Hapus nama dan data pribadi. Model menerima poin Anda atau satu kalimatnya, serta hingga enam kata yang juga ada dalam persyaratan kerja.',
      ),
      prepare: (host, changed, update) =>
        requestFields(host, reviewedExcerpt ?? before, requirement, changed, update),
      close,
    },
    onResult: ({ rewrite }, slot) => {
      if (
        typeof rewrite !== 'string' ||
        !rewrite.trim() ||
        rewrite.length > 600 ||
        /[<>\p{Cc}\p{Cf}]/u.test(rewrite)
      )
        throw new Error('Invalid rewrite')
      showPair(rewrite, slot, false)
    },
  })
  $('[data-rewrite-request]', host).before(edit)
  function showPair(rewrite: string, slot: HTMLElement, local: boolean) {
    slot.innerHTML = `
        <div class="rewrite-pair">
          <section><strong>${say('Before', 'Sebelum')}</strong><div data-before></div></section>
          <label>${say('After · editable', 'Sesudah · dapat diedit')}<textarea class="ui-input" data-after rows="5" spellcheck="false" autocomplete="off" maxlength="1200"></textarea></label>
        </div>
        <p>${say('Check the facts, numbers and your role. Restore any private details you want to keep here. Unsaved edits clear when your session ends.', 'Periksa fakta, angka, dan peran Anda. Tambahkan kembali detail pribadi yang ingin Anda simpan di sini. Perubahan yang belum digunakan terhapus saat sesi berakhir.')}</p>
        <label class="rewrite-consent" hidden><input type="checkbox" data-formatting><span>${say('I accept losing links or formatting on phrases that changed.', 'Saya setuju tautan atau format pada frasa yang berubah akan dihapus.')}</span></label>
        <p role="alert" hidden></p>
        <div class="ai-actions">
          <button type="button" class="ui-button ui-primary" data-apply>${phone ? say('Use in phone editor', 'Gunakan di editor ponsel') : local ? say('Use edit', 'Gunakan perubahan') : say('Use rewrite', 'Gunakan hasil')}</button>
          <button type="button" class="ui-button" data-keep>${say('Keep original', 'Pertahankan teks asli')}</button>
        </div>`
    $('[data-before]', slot).textContent = before
    const after = $<HTMLTextAreaElement>('[data-after]', slot)
    if (local)
      $('p', slot).textContent = say(
        'Review the wording and keep only the details you can explain.',
        'Periksa kalimat dan gunakan hanya rincian yang bisa Anda jelaskan.',
      )
    const apply = $<HTMLButtonElement>('[data-apply]', slot)
    if (local && !before) {
      $('#rewrite-heading', dialog).textContent = say('Write an example', 'Tulis contoh')
      $('.rewrite-pair section', slot).remove()
      after.parentElement!.firstChild!.textContent = say(
        'What did you do, and what changed?',
        'Apa yang Anda lakukan dan apa hasilnya?',
      )
      apply.textContent = say('Add bullet', 'Tambahkan poin')
      $('[data-keep]', slot).textContent = say('Cancel', 'Batal')
    }
    const loss = $<HTMLInputElement>('[data-formatting]', slot)
    const alert = $('[role=alert]', slot)
    after.defaultValue = rewrite
    $('[data-keep]', slot).onclick = dismiss
    const compare = () => {
      const next = after.value.trim()
      const kept = relocate(before, next, runs)
      loss.parentElement!.hidden = kept.length === runs.length
      apply.disabled =
        !next ||
        next === before ||
        next.length > 1200 ||
        /[\r\n]/.test(next) ||
        (!loss.parentElement!.hidden && !loss.checked)
      alert.hidden = !/[\r\n]/.test(next)
      alert.textContent = say('Keep the new bullet on one line.', 'Gunakan satu baris untuk poin baru.')
      return { next, kept }
    }
    compare()
    after.oninput = () => {
      loss.checked = false
      compare()
    }
    loss.onchange = compare
    apply.onclick = () => {
      const { next, kept } = compare()
      if (apply.disabled) return
      if (!current()) {
        alert.textContent = say(
          'This bullet changed. Reopen the rewrite tool.',
          'Poin ini berubah. Buka kembali alat penulisan ulang.',
        )
        alert.hidden = false
        return
      }
      close()
      accept(next, kept)
    }
  }
}
