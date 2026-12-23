import { mountAI } from './ai-panel'
import { aiAvailable } from './ai-available'
import { phoneMarks } from './format-input'
import { justify, marks, toggle } from './marks'
import { guidance } from './field-guidance'
import { writingHint } from './writing'
import { t } from './locale'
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
    <label>${say('Bullet to share', 'Poin yang akan dikirim')}<textarea rows="2" class="ui-input" data-bullet spellcheck="false" autocomplete="off"></textarea><small></small></label>
    <button type="button" class="ui-button ui-quiet" data-add-job>${icon('plus')}${say('Add job requirement', 'Tambah persyaratan')}</button>
    <label data-job-field>${say('Job requirement (optional)', 'Persyaratan kerja (opsional)')}<textarea rows="1" class="ui-input" data-requirement spellcheck="false" autocomplete="off"></textarea><small></small></label>
    <p role="alert" hidden></p>
    <label class="rewrite-consent"><input type="checkbox" autocomplete="off" data-consent>
      <span>${say('Send these lines and my language to Cloudflare Workers AI. If checks fail, it may retry once automatically with the same text at no extra credit.', 'Kirim teks dan bahasa ini ke Cloudflare Workers AI. Jika hasil ditolak, layanan dapat mencoba lagi secara otomatis satu kali dengan teks yang sama tanpa kredit tambahan.')}</span></label>`
  const bullet = $<HTMLTextAreaElement>('[data-bullet]', host)
  const focus = $<HTMLTextAreaElement>('[data-requirement]', host)
  const consent = $<HTMLInputElement>('[data-consent]', host)
  // Choose the language before confirming so a keyboard user never has
  // to go back to consent after changing the final request field.
  $('[role=alert]', host).before($('.ai-fields', host.parentElement!))
  const add = $('[data-add-job]', host)
  const jobField = $('[data-job-field]', host)
  add.hidden = !!requirement
  jobField.hidden = !requirement
  add.onclick = () => {
    add.hidden = true
    jobField.hidden = false
    focus.focus()
  }
  const warning = $('[role=alert]', host)
  bullet.value = original.trim()
  focus.value = requirement.trim()
  consent.checked = false
  const valid = () => {
    const text = bullet.value.trim(),
      job = focus.value.trim()
    bullet.nextElementSibling!.textContent = text.length > 540 ? text.length + ' / 600' : ''
    focus.nextElementSibling!.textContent = job.length > 450 ? job.length + ' / 500' : ''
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
export function showRewrite(
  field: HTMLElement,
  requirement = '',
  input?: PhoneInput,
  accepted?: () => void,
  contextual = false,
) {
  if (
    (!aiAvailable && !contextual) ||
    !field?.closest('#resume .bullet') ||
    document.getElementById('ai-rewrite')
  )
    return
  const key = field.dataset.field!
  const binding = fields.get(key)
  if (!binding) return
  const before = input?.value ?? binding.value
  if (!before.trim() && !contextual) return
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
    input ? 'phone' : 'resume',
    { manual: contextual, anchor: contextual ? field : undefined },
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
  destination: 'resume' | 'phone' | 'copy' | 'practice',
  options: { manual: boolean; reviewedExcerpt?: string; anchor?: HTMLElement; list?: 'skills' | 'language' },
) {
  const { manual, reviewedExcerpt, anchor, list } = options
  if (!current() || document.getElementById('ai-rewrite')) return
  if (!manual && (!aiAvailable || list || destination === 'practice')) return
  // Alignment follows the paragraph. Only lost inline styles or links need review.
  const aligned = runs[0]?.justify
  const inline = aligned ? toggle(runs, 0, before.length, 'justify') : runs
  const dialog = document.createElement('dialog')
  dialog.id = 'ai-rewrite'
  dialog.translate = false
  dialog.setAttribute('aria-labelledby', 'rewrite-heading')
  const [target, applyLabel] = {
    resume: [say('This resume', 'CV ini'), say('Update this resume', 'Perbarui CV ini')],
    copy: [say('New copy only', 'Hanya salinan baru'), say('Use in copy', 'Pakai di salinan')],
    practice: [say('Practice only', 'Hanya latihan'), say('Use in practice', 'Pakai untuk latihan')],
    phone: [say('Phone editor', 'Editor ponsel'), say('Use in editor', 'Pakai di editor')],
  }[destination]
  dialog.setAttribute('aria-describedby', 'rewrite-target')
  dialog.innerHTML = `<header><div><small id="rewrite-target">${target}</small><h2 id="rewrite-heading" tabindex="-1" autofocus></h2></div>
    <button type="button" class="icon-btn" aria-label="${say('Close rewrite', 'Tutup penulisan ulang')}">${icon('x')}</button></header>
    <div class="rewrite-modes" role="group" aria-label="${say('Editing mode', 'Mode pengeditan')}" hidden>
      <button type="button" data-manual>${icon('pencil')}${say('Edit myself', 'Edit sendiri')}</button>
      <button type="button" data-ask-rewrite>${icon('spark')}${say('Rewrite with AI', 'Tulis ulang dengan AI')}</button>
    </div>
    <div data-rewrite-host></div>`
  document.body.append(dialog)
  dialog.showModal()
  const host = $('[data-rewrite-host]', dialog)
  let privateDraft = before
  const modes = $('.rewrite-modes', dialog)
  const edit = $<HTMLButtonElement>('[data-manual]', modes)
  const ask = $<HTMLButtonElement>('[data-ask-rewrite]', modes)
  const heading = $('#rewrite-heading', dialog)
  const scope = $('#rewrite-target', dialog)
  // A private copy edit or practice exercise must never introduce an AI route.
  const canSwitch = aiAvailable && (!!anchor || !manual) && destination !== 'practice'
  let privateFirst = manual
  let requestDraft: { source: string; bullet: string; requirement: string; language: string } | undefined
  const initialShare = (draft: string) => (draft === before ? (reviewedExcerpt ?? draft) : draft).trim()
  function mode(local: boolean) {
    scope.textContent = local ? target + say(' · On this device', ' · Di perangkat ini') : target
    heading.textContent = !before.trim()
      ? anchor
        ? say('Write a bullet', 'Tulis satu poin')
        : say('Write an example', 'Tulis contoh')
      : say('Improve this bullet', 'Perbaiki poin ini')
    if (list) heading.textContent = list === 'skills' ? say('Skills', 'Keahlian') : say('Languages', 'Bahasa')
    modes.hidden = !canSwitch
    ask.setAttribute('aria-pressed', String(!local))
    edit.setAttribute('aria-pressed', String(local))
    dialog.scrollTop = 0
  }
  // Keep desktop help close to the line being edited. The phone sheet and
  // short viewports use native dialog centering and scrolling.
  function position() {
    if (!anchor || destination === 'phone' || innerWidth < 900 || innerHeight < 540) {
      dialog.removeAttribute('style')
      return
    }
    const rect = anchor.getBoundingClientRect()
    const width = dialog.offsetWidth
    // Leave space to switch modes without jumping to the other side of the line.
    const height = Math.max(dialog.offsetHeight, Math.min(520, innerHeight * 0.88))
    const below = rect.bottom + 10
    const above = rect.top - height - 10
    const top = below + height < innerHeight - 12 ? below : above >= 12 ? above : (innerHeight - height) / 2
    const left = Math.max(12, Math.min(rect.left, innerWidth - width - 12))
    dialog.style.inset = `${Math.max(12, top)}px auto auto ${left}px`
    dialog.style.margin = '0'
  }
  const observer = anchor && destination !== 'phone' ? new ResizeObserver(position) : undefined
  if (observer) {
    observer.observe(dialog)
    window.addEventListener('resize', position)
  }
  // Only guard what the applicant wrote. An untouched suggestion can be
  // dismissed immediately and a session ending must still clear AI output.
  const guard = reviewExit(
    dialog,
    host,
    () => {
      const after = host.querySelector<HTMLTextAreaElement>('[data-after]')
      const changedRequest =
        requestDraft &&
        (requestDraft.bullet !== initialShare(requestDraft.source) ||
          requestDraft.requirement !== requirement.trim())
      return !!changedRequest || privateDraft !== before || (!!after && after.value !== after.defaultValue)
    },
    {
      question: list
        ? say('Discard your changes?', 'Buang perubahan Anda?')
        : say('Discard your edits to this bullet?', 'Buang perubahan pada poin ini?'),
      keep: say('Keep editing', 'Lanjutkan mengedit'),
      discard: say('Discard edits', 'Buang perubahan'),
    },
  )
  let dispose = () => {}
  const close = () => {
    observer?.disconnect()
    window.removeEventListener('resize', position)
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
  edit.onclick = () => {
    if (edit.getAttribute('aria-pressed') !== 'true') showManual()
  }
  ask.onclick = () => {
    if (canSwitch && ask.getAttribute('aria-pressed') !== 'true') showAI()
  }
  if (manual) return showManual()
  showAI()
  function showManual() {
    dispose()
    privateFirst = true
    mode(true)
    host.innerHTML =
      '<div class="ai-tool"><div class="ai-box"><p class="rewrite-guide"></p><div class="ai-out"></div></div></div>'
    const hint = writingHint(privateDraft) ?? (anchor && guidance(anchor))
    $('p', host).textContent = list
      ? list === 'skills'
        ? t('List skills, tools or languages you use. Separate them with commas.')
        : t('Add a language and your level, such as “French (conversational)”.')
      : hint
        ? t(hint)
        : say('What did you do, and what changed?', 'Apa yang Anda lakukan dan apa hasilnya?')
    showPair(privateDraft, $('.ai-out', host), true)
    position()
    $('[data-after]', host).focus({ preventScroll: destination !== 'phone' })
  }
  function showAI() {
    mode(false)
    host.replaceChildren()
    dispose = mountAI(host, {
      kind: 'rewrite',
      label: say('Rewrite with AI', 'Tulis ulang dengan AI'),
      id: document.documentElement.lang === 'id',
      fields: [],
      isCurrent: current,
      rewrite: {
        explain: say(
          'Remove private details. The model sees your bullet or one sentence, plus up to six words shared with the requirement.',
          'Hapus data pribadi. Model menerima poin atau satu kalimat, serta hingga enam kata yang juga ada dalam persyaratan.',
        ),
        prepare: (root, changed, update) => {
          // A private edit may add identifying details. Never repopulate a
          // previously redacted request with those details on a mode switch.
          const language = $<HTMLSelectElement>('select', root.parentElement!)
          if (requestDraft) language.value = requestDraft.language
          const previous = requestDraft?.bullet ?? reviewedExcerpt
          const separate = previous !== undefined && previous !== (requestDraft?.source ?? before).trim()
          const shared = separate ? previous : privateDraft.trim()
          const fields = requestFields(
            root,
            shared,
            requestDraft?.requirement ?? requirement,
            changed,
            update,
          )
          if (separate && (requestDraft?.source ?? before) !== privateDraft) {
            const note = document.createElement('small')
            note.textContent = say(
              'Your private edit changed. Check this separate version before sharing.',
              'Edit pribadi Anda berubah. Tinjau versi terpisah ini sebelum mengirim.',
            )
            root.prepend(note)
          }
          root.oninput = () => {
            requestDraft = {
              source: privateDraft,
              bullet: $<HTMLTextAreaElement>('[data-bullet]', root).value,
              requirement: $<HTMLTextAreaElement>('[data-requirement]', root).value,
              language: language.value,
            }
          }
          return fields
        },
        edit: showManual,
        close: () => (privateFirst ? showManual() : close()),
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
    position()
    if (canSwitch) ask.focus({ preventScroll: true })
  }
  function showPair(rewrite: string, slot: HTMLElement, local: boolean) {
    slot.innerHTML = `
        <div class="${local ? 'rewrite-draft' : 'rewrite-pair'}">
          ${local ? '' : `<section><strong>${say('Before', 'Sebelum')}</strong><div data-before></div></section>`}
          <label>${local ? (list ? say('Your list', 'Daftar Anda') : say('Your bullet', 'Poin Anda')) : say('Suggestion · editable', 'Saran · dapat diedit')}<textarea class="ui-input" data-after rows="3" spellcheck="false" autocomplete="off" maxlength="1200"></textarea></label>
        </div>
        ${local && before.trim() ? `<details hidden><summary>${say('View original', 'Lihat teks asli')}</summary><div data-before></div></details>` : ''}
        <p>${say('Check facts and numbers. Restore any removed details here. Unsaved edits clear when your session ends.', 'Periksa fakta dan angka. Tambahkan kembali detail yang dihapus di sini. Perubahan yang belum dipakai hilang saat sesi berakhir.')}</p>
        ${destination === 'phone' ? `<strong class="rewrite-pending">${say('Choose “Use in editor”, then “Save &amp; close” to save this change.', 'Pilih “Pakai di editor”, lalu “Simpan &amp; tutup” untuk menyimpan perubahan.')}</strong>` : ''}
        <label class="rewrite-consent" hidden><input type="checkbox" data-formatting><span>${say('I accept losing links or formatting on phrases that changed.', 'Saya setuju tautan atau format pada frasa yang berubah akan dihapus.')}</span></label>
        <p role="alert" hidden></p>
        <div class="ai-actions">
          <button type="button" class="ui-button ui-quiet" data-keep>${local ? say('Cancel', 'Batal') : say('Keep original', 'Pertahankan teks asli')}</button>
          <button type="button" class="ui-button ui-primary" data-apply>${applyLabel}</button>
        </div>`
    const original = slot.querySelector<HTMLElement>('[data-before]')
    if (original) original.textContent = local ? before : privateDraft
    const after = $<HTMLTextAreaElement>('[data-after]', slot)
    const apply = $<HTMLButtonElement>('[data-apply]', slot)
    if (local && !before.trim() && destination === 'copy')
      apply.textContent = say('Add to copy', 'Tambahkan ke salinan')
    const loss = $<HTMLInputElement>('[data-formatting]', slot)
    const alert = $('[role=alert]', slot)
    after.defaultValue = rewrite
    // Explicitly rejecting an untouched suggestion ends a direct rewrite.
    // Escape and the close button still guard any edits to the request.
    $('[data-keep]', slot).onclick = () =>
      !local && after.value === after.defaultValue ? close() : dismiss()
    if (local) {
      const note = $('p', slot)
      if (anchor && !before.trim()) {
        note.textContent = anchor.closest('[data-kind=school], [data-kind=project]')
          ? say(
              'Example • Organized a class exhibition and guided visitors through the displays.',
              'Contoh • Menyiapkan pameran kelas dan memandu pengunjung melihat karya.',
            )
          : say(
              'Example • Checked stock at closing so the morning team knew what to reorder.',
              'Contoh • Memeriksa stok saat tutup agar tim pagi tahu barang yang perlu dipesan.',
            )
      } else note.remove()
    }
    if (privateFirst && !local) {
      const back = $('[data-keep]', slot)
      back.textContent = say('Back to my edit', 'Kembali ke edit saya')
      back.onclick = () => {
        if (after.value === after.defaultValue) return showManual()
        guard.confirm(showManual, {
          question: say('Discard your edits to this suggestion?', 'Buang perubahan pada saran ini?'),
          keep: say('Keep editing', 'Lanjutkan mengedit'),
          discard: say('Back to my edit', 'Kembali ke edit saya'),
        })
      }
    }
    const compare = () => {
      const next = after.value.trim()
      if (local) {
        privateDraft = after.value
        ask.disabled = !next || /[\r\n]/.test(next)
        if (original) original.parentElement!.hidden = next === before
      }
      const kept = relocate(before, next, inline)
      loss.parentElement!.hidden = kept.length === inline.length
      apply.disabled =
        !next ||
        next === before ||
        next.length > 1200 ||
        /[\r\n]/.test(next) ||
        (!loss.parentElement!.hidden && !loss.checked)
      alert.hidden = !/[\r\n]/.test(next)
      alert.textContent = list
        ? say('Keep this list on one line.', 'Tulis daftar ini pada satu baris.')
        : say('Keep the new bullet on one line.', 'Gunakan satu baris untuk poin baru.')
      return { next, kept: aligned ? justify(kept, next.length) : kept }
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
