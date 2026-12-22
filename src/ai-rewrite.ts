import { mountAI } from './ai-panel'
import { aiAvailable } from './ai-available'
import { phoneMarks } from './format-input'
import { justify, marks, toggle } from './marks'
import { guidance } from './field-guidance'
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
    <label>${say('Job requirement (optional)', 'Persyaratan kerja (opsional)')}<textarea rows="1" class="ui-input" data-requirement spellcheck="false" autocomplete="off"></textarea><small></small></label>
    <p role="alert" hidden></p>
    <label class="rewrite-consent"><input type="checkbox" autocomplete="off" data-consent>
      <span>${say('I agree to send these lines and my language to Cloudflare Workers AI for this rewrite. If checks fail, it may retry once automatically with the same text at no extra credit.', 'Saya setuju mengirim teks dan bahasa ini ke Cloudflare Workers AI untuk penulisan ulang ini. Jika hasilnya ditolak, layanan dapat mencoba lagi secara otomatis satu kali dengan teks yang sama tanpa kredit tambahan.')}</span></label>`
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
    contextual,
    undefined,
    contextual ? field : undefined,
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
  manual = false,
  reviewedExcerpt?: string,
  anchor?: HTMLElement,
) {
  if (!current() || document.getElementById('ai-rewrite')) return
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
  dialog.innerHTML = `<header><div><small id="rewrite-target">${target}</small><h2 id="rewrite-heading" tabindex="-1" autofocus>${say('Rewrite one bullet', 'Tulis ulang satu poin')}</h2></div>
    <button type="button" class="icon-btn" aria-label="${say('Close rewrite', 'Tutup penulisan ulang')}">${icon('x')}</button></header>
    <div data-rewrite-host></div>`
  document.body.append(dialog)
  dialog.showModal()
  const host = $('[data-rewrite-host]', dialog)
  let privateDraft = before
  let requestDraft: { source: string; bullet: string; requirement: string } | undefined
  // Keep desktop help close to the line being edited. The phone sheet and
  // short viewports use native dialog centering and scrolling.
  function position() {
    if (!anchor || destination === 'phone' || innerWidth < 900 || innerHeight < 540) {
      dialog.removeAttribute('style')
      return
    }
    const rect = anchor.getBoundingClientRect()
    const width = dialog.offsetWidth
    const height = dialog.offsetHeight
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
        (requestDraft.bullet !== requestDraft.source.trim() ||
          requestDraft.requirement !== requirement.trim())
      return !!changedRequest || privateDraft !== before || (!!after && after.value !== after.defaultValue)
    },
    {
      question: say('Discard your edits to this bullet?', 'Buang perubahan pada poin ini?'),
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
  const edit = document.createElement('button')
  edit.className = 'ui-button ui-quiet'
  edit.type = 'button'
  edit.dataset.manual = ''
  edit.textContent = anchor
    ? say('Back to my edit', 'Kembali ke edit saya')
    : say('Edit myself on this device', 'Edit sendiri di perangkat ini')
  const showManual = () => {
    dispose()
    $('#rewrite-heading', dialog).textContent = anchor
      ? before.trim()
        ? say('Improve this bullet', 'Perbaiki poin ini')
        : say('Write a bullet', 'Tulis satu poin')
      : say('Edit one bullet', 'Edit satu poin')
    host.innerHTML = '<div class="ai-tool"><div class="ai-box"><p></p><div class="ai-out"></div></div></div>'
    if (anchor)
      $('#rewrite-target', dialog).textContent = target + say(' · On this device', ' · Di perangkat ini')
    $('p', host).textContent = anchor
      ? t(guidance(anchor))
      : say('Manual edit · Only on this device', 'Edit manual · Hanya di perangkat ini')
    showPair(privateDraft, $('.ai-out', host), true)
    dialog.scrollTop = 0
    position()
    $('[data-after]', host).focus({ preventScroll: destination !== 'phone' })
  }
  edit.onclick = showManual
  if (manual) return showManual()
  showAI()
  function showAI() {
    $('#rewrite-target', dialog).textContent = target
    host.replaceChildren()
    $('#rewrite-heading', dialog).textContent = say('Rewrite one bullet', 'Tulis ulang satu poin')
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
          // Keep redactions separate from private writing when switching back
          // and forth. A different draft always gets a new review.
          const saved = requestDraft?.source === privateDraft ? requestDraft : undefined
          const fields = requestFields(
            root,
            saved?.bullet ?? reviewedExcerpt ?? privateDraft,
            saved?.requirement ?? requirement,
            changed,
            update,
          )
          if (anchor)
            root.oninput = () => {
              requestDraft = {
                source: privateDraft,
                bullet: $<HTMLTextAreaElement>('[data-bullet]', root).value,
                requirement: $<HTMLTextAreaElement>('[data-requirement]', root).value,
              }
            }
          return fields
        },
        close: anchor ? showManual : close,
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
    if (anchor) edit.focus({ preventScroll: true })
  }
  function showPair(rewrite: string, slot: HTMLElement, local: boolean) {
    slot.innerHTML = `
        <div class="rewrite-pair">
          <section><strong>${say('Before', 'Sebelum')}</strong><div data-before></div></section>
          <label>${say('After · editable', 'Sesudah · dapat diedit')}<textarea class="ui-input" data-after rows="5" spellcheck="false" autocomplete="off" maxlength="1200"></textarea></label>
        </div>
        <p>${say('Check facts and numbers. Restore any removed details here. Unsaved edits clear when your session ends.', 'Periksa fakta dan angka. Tambahkan kembali detail yang dihapus di sini. Perubahan yang belum dipakai hilang saat sesi berakhir.')}</p>
        ${destination === 'phone' ? `<strong class="rewrite-pending">${say('Tap Done in the editor to save this change.', 'Ketuk Selesai di editor untuk menyimpan perubahan ini.')}</strong>` : ''}
        <label class="rewrite-consent" hidden><input type="checkbox" data-formatting><span>${say('I accept losing links or formatting on phrases that changed.', 'Saya setuju tautan atau format pada frasa yang berubah akan dihapus.')}</span></label>
        <p role="alert" hidden></p>
        <div class="ai-actions">
          <button type="button" class="ui-button ui-primary" data-apply>${applyLabel}</button>
          <button type="button" class="ui-button" data-keep>${say('Keep original', 'Pertahankan teks asli')}</button>
        </div>`
    $('[data-before]', slot).textContent = anchor && !local ? privateDraft : before
    const after = $<HTMLTextAreaElement>('[data-after]', slot)
    if (local)
      $('p', slot).textContent = say(
        'Review the wording and keep only the details you can explain.',
        'Periksa kalimat dan gunakan hanya rincian yang bisa Anda jelaskan.',
      )
    const apply = $<HTMLButtonElement>('[data-apply]', slot)
    if (local && !before.trim()) {
      if (!anchor) $('#rewrite-heading', dialog).textContent = say('Write an example', 'Tulis contoh')
      $('.rewrite-pair section', slot).remove()
      after.parentElement!.firstChild!.textContent = say(
        'What did you do, and what changed?',
        'Apa yang Anda lakukan dan apa hasilnya?',
      )
      if (destination === 'copy') apply.textContent = say('Add to copy', 'Tambahkan ke salinan')
      $('[data-keep]', slot).textContent = say('Cancel', 'Batal')
    }
    const loss = $<HTMLInputElement>('[data-formatting]', slot)
    const alert = $('[role=alert]', slot)
    after.defaultValue = rewrite
    $('[data-keep]', slot).onclick = dismiss
    let ask: HTMLButtonElement | undefined
    if (anchor && local) {
      const note = $('p', slot)
      if (!before.trim()) {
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
      if (aiAvailable) {
        ask = document.createElement('button')
        ask.type = 'button'
        ask.dataset.askRewrite = ''
        ask.className = 'ui-button ui-quiet'
        ask.innerHTML = icon('spark') + say('Rewrite with AI · 1 credit', 'Tulis ulang dengan AI · 1 kredit')
        ask.onclick = showAI
        $('.ai-actions', slot).append(ask)
      }
    }
    if (anchor && !local) {
      const back = $('[data-keep]', slot)
      back.textContent = edit.textContent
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
      if (anchor && local) privateDraft = after.value
      if (ask) {
        ask.hidden = !next
        ask.disabled = /[\r\n]/.test(next)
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
      alert.textContent = say('Keep the new bullet on one line.', 'Gunakan satu baris untuk poin baru.')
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
