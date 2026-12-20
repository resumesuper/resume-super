import { mountAI } from './ai-panel'
import { aiAvailable } from './ai-available'
import { phoneMarks } from './format'
import { marks } from './marks'
import type { Mark } from './model'
import { restoreCaret } from './selection'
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
      <span>${say('I agree to send these lines and my language to Cloudflare Workers AI for this rewrite only.', 'Saya setuju mengirim teks di atas dan pilihan bahasa ke Cloudflare Workers AI hanya untuk penulisan ulang ini.')}</span></label>`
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
        ? { bullet: bullet.value.trim(), requirement: focus.value.trim(), consent: true as const }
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
  if (!current()) return
  const dialog = document.createElement('dialog')
  dialog.id = 'ai-rewrite'
  dialog.translate = false
  dialog.setAttribute('aria-labelledby', 'rewrite-heading')
  dialog.innerHTML = `<header><h2 id="rewrite-heading">${say('Rewrite one bullet', 'Tulis ulang satu poin')}</h2>
    <button type="button" class="icon-btn" aria-label="${say('Close rewrite', 'Tutup penulisan ulang')}">${icon('x')}</button></header>
    <div data-rewrite-host></div>`
  document.body.append(dialog)
  dialog.showModal()
  let dispose = () => {}
  const close = () => {
    window.removeEventListener('pagehide', close)
    dialog.onclose = null
    dispose()
    dialog.close()
    dialog.remove()
  }
  $('header button', dialog).onclick = close
  dialog.onclose = close
  dialog.oncancel = (e) => {
    e.preventDefault()
    close()
  }
  window.addEventListener('pagehide', close)
  dispose = mountAI($('[data-rewrite-host]', dialog), {
    kind: 'rewrite',
    label: say('Rewrite with AI', 'Tulis ulang dengan AI'),
    id: document.documentElement.lang === 'id',
    fields: [],
    isCurrent: current,
    rewrite: {
      explain: say(
        'Review exactly what will be shared. Remove names, contact details and confidential information. Use the same language as the bullet. Your original stays unchanged until you approve.',
        'Periksa teks yang akan dibagikan. Hapus nama, kontak, dan informasi rahasia. Pilih bahasa yang sama dengan teks. Teks asli tetap utuh sampai Anda menyetujui perubahan.',
      ),
      prepare: (host, changed, update) => requestFields(host, before, requirement, changed, update),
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
      slot.innerHTML = `
        <div class="rewrite-pair">
          <section><strong>${say('Before', 'Sebelum')}</strong><div data-before></div></section>
          <label>${say('After · editable', 'Sesudah · dapat diedit')}<textarea class="ui-input" data-after rows="5" spellcheck="false" autocomplete="off" maxlength="1200"></textarea></label>
        </div>
        <p>${say('Check the facts, numbers and your role. Restore any private details you want to keep here. Unsaved edits clear when your session ends.', 'Periksa fakta, angka, dan peran Anda. Tambahkan kembali detail pribadi yang ingin Anda simpan di sini. Perubahan yang belum digunakan terhapus saat sesi berakhir.')}</p>
        <label class="rewrite-consent" hidden><input type="checkbox" data-formatting><span>${say('I accept losing links or formatting on phrases that changed.', 'Saya setuju tautan atau format pada frasa yang berubah akan dihapus.')}</span></label>
        <p role="alert" hidden></p>
        <div class="ai-actions">
          <button type="button" class="ui-button ui-primary" data-apply>${input ? say('Use in phone editor', 'Gunakan di editor ponsel') : say('Use rewrite', 'Gunakan hasil')}</button>
          <button type="button" class="ui-button" data-keep>${say('Keep original', 'Pertahankan teks asli')}</button>
        </div>`
      $('[data-before]', slot).textContent = before
      const after = $<HTMLTextAreaElement>('[data-after]', slot)
      const apply = $<HTMLButtonElement>('[data-apply]', slot)
      const loss = $<HTMLInputElement>('[data-formatting]', slot)
      const alert = $('[role=alert]', slot)
      after.value = rewrite
      $('[data-keep]', slot).onclick = close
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
        accepted?.()
        if (input) {
          input.value = next
          input.dispatchEvent(new CustomEvent('input', { bubbles: true, detail: kept }))
          input.focus()
          input.setSelectionRange(next.length, next.length)
        } else {
          field.focus({ preventScroll: true })
          field.textContent = next
          field.dispatchEvent(new CustomEvent('input', { bubbles: true, detail: kept }))
          restoreCaret(field, { anchor: next.length, focus: next.length })
          field.scrollIntoView({ block: 'nearest' })
        }
      }
    },
  })
}
