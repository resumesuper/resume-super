import type { AIField } from './ai-catalog'
import {
  aiAvailable,
  APIError,
  signedIn,
  signOut,
  quota,
  generate,
  onStatus,
  type Balance,
} from './ai-session'
import { creditNotice, mountSignIn, resetTime } from './ai-account'
import { $, escape, icon } from './ui'
import './ai-panel.css'

type Results = {
  tailor: { matches: number[] }
  rewrite: { rewrite: string }
  coach: { questions: string[] }
  letter: { questions: string[] }
  professions: { suggestions: { id: string; reason: string }[] }
  analyze: {
    requirements: {
      quote: string
      level: 'required' | 'preferred' | 'unclear' | 'instruction'
      phrase: string
      translation?: string
    }[]
  }
}
type Options<K extends keyof Results> = {
  kind: K
  id: boolean
  label: string
  fields: AIField[]
  excerpt?: () => string
  shorten?: (text: string) => { context: string; quote: string }[]
  hasContent?: (text: string) => boolean
  // These two requests share reviewed excerpts. Each submission
  // needs a fresh decision about the exact text to send.
  context?: {
    explain: string
    prepare: (
      host: HTMLElement,
      changed: () => void,
      update: () => void,
    ) => {
      read: () => { requirements: string[]; examples: string[]; consent: true } | null
      uncheck: () => void
    }
    expanded: (open: boolean, blocked?: boolean) => void
  }
  rewrite?: {
    explain: string
    prepare: (
      host: HTMLElement,
      changed: () => void,
      update: () => void,
    ) => {
      read: () => { bullet: string; requirement: string; consent: true; retry: true } | null
      uncheck: () => void
    }
    edit: () => void
    close: () => void
  }
  isCurrent?: () => boolean
  onResult: (data: Results[K], slot: HTMLElement, sentExcerpt?: string) => void
}

function validExcerpt(text: string) {
  return (
    !!text &&
    text.length <= 2200 &&
    new TextEncoder().encode(text).length <= 4096 &&
    !/@|:\/\/|www\.|[<>\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ud800-\udfff\ufeff]|\b[a-z0-9-]+\.(?:com|org|net|id|io|co|dev|edu|gov|app|me|jobs|ly)\b|(?:\d[ ()+.-]*){8}|\S{241}/iu.test(
      text,
    )
  )
}
export function mountAI<K extends keyof Results>(host: HTMLElement, options: Options<K>): () => void {
  if (!aiAvailable) return () => {}
  const { id, kind } = options
  const t = (en: string, indo: string) => (id ? indo : en)
  const root = document.createElement('div')
  root.className = 'ai-tool'
  root.translate = false
  root.innerHTML = `<button type="button" class="ai-start ui-button ui-quiet" aria-expanded="false">${icon('spark')}${escape(options.label)}</button><div class="ai-box" hidden></div>`
  host.append(root)
  const trigger = $<HTMLButtonElement>('.ai-start', root)
  const box = $('.ai-box', root)
  let release = () => {}
  let disposed = false
  // Keep manual redactions for this posting through an interrupted sign-in.
  // Changing the posting, scope or selection disposes this entire control.
  let pendingExcerpt: string | undefined
  const choices = new Map<string, string>()

  function collapse(restore = false) {
    if (kind === 'analyze' && !disposed)
      pendingExcerpt = box.querySelector('textarea')?.value ?? pendingExcerpt
    release()
    release = () => {}
    trigger.setAttribute('aria-expanded', 'false')
    if (options.context) trigger.innerHTML = icon('spark') + escape(options.label)
    box.hidden = true
    options.context?.expanded(false)
    box.replaceChildren()
    if (restore) {
      trigger.focus({ preventScroll: true })
      if (options.context) {
        const dialog = root.closest('dialog')
        if (dialog) dialog.scrollTop = 0
      } else trigger.scrollIntoView({ block: 'nearest' })
    }
  }
  function dispose() {
    disposed = true
    collapse()
    root.remove()
  }

  function open() {
    if (disposed) return
    trigger.setAttribute('aria-expanded', 'true')
    if (options.context) trigger.textContent = t('Compare on this device', 'Bandingkan di perangkat ini')
    box.hidden = false
    box.classList.remove('ai-blocked')
    options.context?.expanded(true)
    const dialog = root.closest('dialog')
    const lifecycle = new AbortController()
    const signal = lifecycle.signal
    let operation: AbortController | undefined
    let generatingRequest = false
    let balance: Balance | undefined
    let login: AbortController | undefined
    const live = () =>
      !signal.aborted && root.isConnected && (!dialog || dialog.open) && (options.isCurrent?.() ?? true)
    const observer = new MutationObserver(() => {
      if (!root.isConnected) dispose()
    })
    observer.observe(document.body, { subtree: true, childList: true })
    dialog?.addEventListener(
      'close',
      () => {
        if (!dialog.open) collapse()
      },
      { signal },
    )
    release = () => {
      lifecycle.abort()
      login?.abort()
      operation?.abort()
      observer.disconnect()
    }
    const fields = options.context
      ? []
      : ([
          ...options.fields,
          {
            key: 'language',
            label: t('Output language', 'Bahasa hasil'),
            options: [
              ['en', 'English'],
              ['id', 'Bahasa Indonesia'],
            ],
            initial: id ? 'id' : 'en',
          },
        ] as AIField[])
    const analyze = kind === 'analyze'
    const action =
      {
        coach: t('Get questions', 'Buat pertanyaan'),
        letter: t('Plan my letter', 'Rancang surat'),
        professions: t('Suggest section order', 'Sarankan urutan bagian'),
        analyze: t('Analyze excerpt', 'Analisis kutipan'),
        rewrite: t('Rewrite', 'Tulis ulang'),
        tailor: t('Match lines', 'Cocokkan'),
      }[kind] + t(' · 1 credit', ' · 1 kredit')
    box.innerHTML = `
      <div class="ai-auth"></div>
      <div class="ai-info">
        <p class="ai-status" role="status" aria-live="polite"></p>
        <button class="ui-button ui-quiet" type="button" data-logout hidden>${t('Sign out', 'Keluar')}</button>
      </div>
      <button type="button" class="ui-button ui-quiet" data-settings hidden aria-expanded="false">${analyze ? t('Review excerpt', 'Tinjau kutipan') : t('Review choices', 'Tinjau pilihan')}</button>
      <div class="ai-inputs">
      ${kind === 'professions' ? `<p class="ai-purpose">${t('See section orders for related roles. Your job title and design stay the same.', 'Lihat urutan bagian untuk profesi terkait. Posisi dan desain CV Anda tetap sama.')}</p>` : ''}
      <p class="ai-explain">${options.context ? escape(options.context.explain) : options.rewrite ? escape(options.rewrite.explain) : analyze ? t('Only the excerpt below and your language go to Cloudflare Workers AI. Remove personal details first.', 'Hanya kutipan di bawah dan bahasa yang dikirim ke Cloudflare Workers AI. Hapus data pribadi dahulu.') : t('Only these choices go to Cloudflare Workers AI. Your writing stays on this device.', 'Hanya pilihan ini yang dikirim ke Cloudflare Workers AI. Tulisan Anda tetap di perangkat ini.')}</p>
      ${options.rewrite ? '<div data-rewrite-request></div>' : options.context ? '<div data-context-request></div>' : ''}
      ${analyze ? `<label>${t('Job excerpt to send', 'Kutipan lowongan yang dikirim')}<textarea class="ui-input" rows="6" autocomplete="off" spellcheck="false"></textarea><small data-length></small></label>` : ''}
      <div class="ai-fields" ${fields.length ? '' : 'hidden'}>${fields.map((field) => `<label>${escape(field.label)}<select class="ui-input" aria-label="${escape(field.label)}" data-choice="${field.key}">${field.options.map(([key, label]) => `<option value="${escape(key)}"${field.initial === key ? ' selected' : ''}>${escape(label)}</option>`).join('')}</select></label>`).join('')}</div>
      </div>
      <div class="ai-out"></div>
      <div class="ai-actions">
        <button class="ui-button ui-primary" type="button" data-generate hidden>${action}</button>
        <button class="ui-button" type="button" data-balance hidden>${t('Check allowance', 'Periksa kuota')}</button>
        <button class="ui-button ui-quiet" type="button" data-cancel>${t('Continue without AI', 'Lanjut tanpa AI')}</button>
      </div>`
    const status = $('.ai-status', box)
    const result = $('.ai-out', box)
    const auth = $('.ai-auth', box)
    if (options.context || options.rewrite) box.classList.add('ai-review')
    const inputs = $('.ai-inputs', box)
    inputs.addEventListener('focusin', () => inputs.classList.add('ai-reviewed'), { once: true })
    const settings = $('[data-settings]', box)
    settings.onclick = () => {
      settings.setAttribute('aria-expanded', String(inputs.hidden))
      inputs.hidden = !inputs.hidden
    }
    const run = $<HTMLButtonElement>('[data-generate]', box)
    const cancel = $<HTMLButtonElement>('[data-cancel]', box)
    const check = $<HTMLButtonElement>('[data-balance]', box)
    const logout = $<HTMLButtonElement>('[data-logout]', box)
    const excerpt = analyze ? box.querySelector('textarea') : null
    if (excerpt) excerpt.value = pendingExcerpt ?? options.excerpt?.() ?? ''
    pendingExcerpt = undefined
    const shorten = document.createElement('button')
    let priorText = ''
    if (excerpt && options.shorten) {
      shorten.className = 'ui-button'
      shorten.type = 'button'
      excerpt.parentElement!.after(shorten)
      shorten.onclick = () => {
        // Work only from the edited text. Never restore a pre-redaction
        // value from the original posting or submit the result on click.
        const current = excerpt.value
        if (priorText) {
          excerpt.value = priorText
          priorText = ''
        } else {
          let next = ''
          let lastHeading = ''
          for (const { context, quote } of options.shorten!(current)) {
            const candidate = [next, context !== lastHeading ? context : '', quote].filter(Boolean).join('\n')
            if (validExcerpt(candidate)) {
              next = candidate
              lastHeading = context
            }
          }
          if (!next || next === current) {
            status.textContent = t(
              'Select a shorter passage from the posting.',
              'Pilih kutipan yang lebih singkat dari lowongan.',
            )
            excerpt.focus()
            return
          }
          priorText = current
          excerpt.value = next
        }
        changed()
        excerpt.focus()
        excerpt.setSelectionRange(0, 0)
        excerpt.scrollTop = 0
      }
    }
    const selects = Array.from(box.querySelectorAll('select'))
    for (const select of selects) {
      const choice = choices.get(select.dataset.choice!)
      if (choice) select.value = choice
    }
    const review =
      options.rewrite?.prepare($('[data-rewrite-request]', box), changed, update) ??
      options.context?.prepare($('[data-context-request]', box), changed, update)
    const consent = box.querySelector<HTMLInputElement>('[data-context-consent], [data-consent]')
    // Browsers without field-sizing still need to show every checked line,
    // including a previously hidden example or a newly wrapped translation.
    if (review && !CSS.supports('field-sizing', 'content')) {
      const widths = new WeakMap<HTMLTextAreaElement, number>()
      const fit = (field: HTMLTextAreaElement) => {
        field.style.height = 'auto'
        field.style.height = field.scrollHeight + 2 + 'px'
      }
      const observer = new ResizeObserver((entries) => {
        for (const { target, contentRect } of entries) {
          const field = target as HTMLTextAreaElement
          if (!contentRect.width || widths.get(field) === contentRect.width) continue
          widths.set(field, contentRect.width)
          fit(field)
        }
      })
      for (const field of box.querySelectorAll('textarea')) {
        observer.observe(field)
        field.addEventListener('input', () => fit(field), { signal })
      }
      signal.addEventListener('abort', () => observer.disconnect(), { once: true })
    }
    function focusStatus() {
      status.tabIndex = -1
      status.focus({ preventScroll: true })
      if (review && dialog) dialog.scrollTop = 0
      else box.scrollIntoView({ block: 'start' })
    }
    function update() {
      if (!live()) {
        if (options.rewrite && !signal.aborted && dialog?.open) {
          run.disabled = true
          status.textContent = t(
            'This bullet changed. Reopen the rewrite tool.',
            'Poin ini berubah. Buka kembali alat penulisan ulang.',
          )
        }
        return
      }
      const text = excerpt?.value.trim() ?? ''
      const empty = !!excerpt && !!text && text.length <= 2200 && options.hasContent?.(text) === false
      const invalid = !!excerpt && (!validExcerpt(text) || empty)
      const blocked = !!balance && (!!balance.blocked || balance.remaining === 0)
      const paused = blocked && !result.firstChild
      shorten.hidden = paused || (!priorText && (!invalid || !text || empty))
      shorten.textContent = priorText
        ? t('Undo shortening', 'Batalkan peringkasan')
        : t('Pick key lines on this device', 'Pilih baris penting di perangkat ini')
      shorten.disabled = !!operation && generatingRequest
      if (excerpt)
        $('[data-length]', box).textContent =
          `${text.length} / 2200` +
          (empty
            ? t(' · Include a responsibility or requirement.', ' · Tambahkan tugas atau persyaratan.')
            : invalid
              ? t(
                  ' · Shorten the excerpt or remove contact details, links and markup.',
                  ' · Persingkat kutipan atau hapus kontak, tautan, dan markup.',
                )
              : '')
      // Keep the reviewed fields mounted through temporary holds and retries.
      // Permission is meaningful only when the account can make this request.
      if (box.classList.contains('ai-blocked') !== paused) {
        box.classList.toggle('ai-blocked', paused)
        options.context?.expanded(true, paused)
      }
      const sending = !!operation && generatingRequest && !result.firstChild
      run.hidden = !sending && (!balance || !signedIn() || blocked || !!result.firstChild)
      run.disabled = invalid || !!operation || (!!review && !review.read())
      run.textContent = sending ? t('Working…', 'Memproses…') : action
      // On success, lead with the result. Inspecting the submitted
      // choices again is free. Only an actual change clears the result.
      settings.hidden = !!review || !result.firstChild
      if (settings.hidden) settings.setAttribute('aria-expanded', 'false')
      inputs.hidden = paused || (!!result.firstChild && settings.getAttribute('aria-expanded') !== 'true')
      if (consent && (run.hidden || operation)) {
        if (run.hidden && consent.checked) review?.uncheck()
        consent.disabled = true
      }
      check.hidden =
        !signedIn() ||
        !!operation ||
        !!(balance?.remaining && !balance.pending && !balance.blocked) ||
        !!(options.rewrite && result.firstChild)
      logout.hidden = !signedIn()
      // These reviews already have a private action and a close button.
      // Keep Cancel for an in-flight request only.
      cancel.hidden = !!review && !sending
      cancel.textContent = operation
        ? t('Cancel', 'Batal')
        : signedIn()
          ? t('Close AI', 'Tutup AI')
          : t('Continue without AI', 'Lanjut tanpa AI')
    }
    function count(explain = true) {
      if (!balance) return ''
      const next = resetTime(balance.resetAt, id)
      const available = t(
        `${balance.remaining} of 3 credits left.`,
        `Tersisa ${balance.remaining} dari 3 kredit.`,
      )
      const notice = creditNotice(balance, id)
      const reset = t('Resets at ', 'Diperbarui pada ') + next
      if (balance.blocked) return [available, notice, reset].join(' ')
      if (!balance.remaining && !balance.pending)
        return t('Daily limit reached. ', 'Batas harian tercapai. ') + reset
      const rule = t(
        'Valid results cost 1 credit each, even if unused.',
        'Hasil yang lolos pemeriksaan memakai 1 kredit meski tidak dipakai.',
      )
      return [available, notice, explain && balance.remaining && rule].filter(Boolean).join(' ')
    }
    function failure(e: unknown) {
      const code = e instanceof APIError ? e.message : 'unavailable'
      if (options.context && code === 'invalid_input')
        return t(
          'Remove private details, links or instructions from your selection.',
          'Hapus data pribadi, tautan, atau perintah dari pilihan Anda.',
        )
      if (options.rewrite && code === 'invalid_input')
        return t(
          'Check both lines for private details, links or instructions.',
          'Periksa data pribadi, tautan, atau perintah pada kedua baris.',
        )
      if (options.rewrite && code === 'ai_unavailable')
        return t(
          'No usable rewrite came back. No credit was used. Your original is unchanged.',
          'Tidak ada saran yang dapat digunakan. Kredit Anda tidak berkurang. Teks asli tetap sama.',
        )
      if (code === 'ai_unavailable' || code === 'coaching_unavailable')
        return t('AI is unavailable. No credit was used.', 'AI tidak tersedia. Kredit Anda tidak berkurang.')
      if (code === 'invalid_input')
        return t(
          'Check the choices or shorten the job excerpt.',
          'Periksa pilihan atau persingkat kutipan lowongan.',
        )
      if (code === 'pending' || code === 'check')
        return t(
          'Check your allowance again before generating.',
          'Periksa lagi kuota sebelum mengirim permintaan.',
        )
      if (code === 'slow_down')
        return t(
          'Too many requests. Try again in a minute.',
          'Terlalu banyak permintaan. Coba lagi dalam satu menit.',
        )
      if (code === 'budget_low')
        return t(
          'There isn’t enough shared AI budget for this request. No credit was used. Try again later or continue without AI.',
          'Sisa kuota AI bersama belum cukup untuk permintaan ini. Kredit Anda tidak berkurang. Coba lagi nanti atau lanjutkan tanpa AI.',
        )
      if (code === 'expired' || code === 'sign_in_required')
        return t('Sign in again to continue.', 'Masuk kembali untuk melanjutkan.')
      if (code === 'account_limit' || code === 'global_limit' || code === 'safety_limit') {
        if (balance) return ''
        return t(
          'AI is paused. Check your allowance to see when it resets.',
          'AI dijeda. Periksa kuota untuk melihat waktu pembaruan.',
        )
      }
      return t(
        'AI is unavailable. You can keep working locally.',
        'AI tidak tersedia. Anda tetap bisa menulis di perangkat ini.',
      )
    }
    async function perform(kindOfRequest: 'quota' | 'generate') {
      if (operation || !live()) return
      const generating = kindOfRequest === 'generate'
      if (generating && (run.disabled || run.hidden)) return
      const controller = new AbortController()
      generatingRequest = generating
      operation = controller
      // One rewrite may include a second model call inside the same
      // approved Worker request. The browser never replays the submission.
      const timeout = window.setTimeout(() => controller.abort(), generating && review ? 26000 : 18000)
      update()
      status.classList.remove('ai-failed')
      status.textContent = generating
        ? t('Generating…', 'Sedang membuat…')
        : t('Checking your allowance…', 'Memeriksa kuota Anda…')
      try {
        if (generating) {
          const input: Record<string, string> = Object.fromEntries(
            selects.map((s) => [s.dataset.choice!, s.value]),
          )
          if (excerpt) input.excerpt = excerpt.value.trim()
          if (options.context) input.language = id ? 'id' : 'en'
          const submission = review?.read()
          if ((kind === 'rewrite' || kind === 'tailor') && !submission) throw new APIError('invalid_input')
          review?.uncheck()
          if (consent) consent.disabled = true
          const data = await generate(kind, { ...input, ...submission }, controller.signal)
          if (!live() || operation !== controller) return
          options.onResult(data, result, input.excerpt)
          if (signal.aborted) return
          status.textContent = options.rewrite
            ? t('Rewrite ready. 1 credit used. ', 'Hasil siap ditinjau. 1 kredit terpakai. ') + count(false)
            : t('1 credit used. ', '1 kredit terpakai. ') + count(false)
          update()
          if (result.closest('[hidden]')) return
          result.tabIndex = -1
          result.focus({ preventScroll: true })
          if (options.rewrite && dialog) dialog.scrollTop = 0
          else result.scrollIntoView({ block: 'start' })
        } else {
          await quota(controller.signal)
          if (!live() || operation !== controller) return
          status.textContent = count()
        }
      } catch (e) {
        if (!live() || operation !== controller) return
        if (generating) {
          review?.uncheck()
          result.replaceChildren()
        }
        const message = failure(e)
        status.classList.toggle('ai-failed', !!message)
        status.textContent = [message, count(false)].filter(Boolean).join(' ')
        const active = document.activeElement
        if (generating && (active === document.body || active === dialog || active === run)) focusStatus()
      } finally {
        clearTimeout(timeout)
        if (operation === controller) {
          operation = undefined
          update()
        }
      }
    }
    function changed() {
      review?.uncheck()
      status.classList.remove('ai-failed')
      const interrupted = !!operation && generatingRequest
      if (interrupted) stopWaiting()
      result.replaceChildren()
      if (!interrupted && !operation && signedIn())
        status.textContent =
          count() ||
          t('Check your allowance before generating.', 'Periksa kuota sebelum mengirim permintaan.')
      update()
    }
    for (const select of selects)
      select.onchange = () => {
        choices.set(select.dataset.choice!, select.value)
        changed()
      }
    if (excerpt)
      excerpt.oninput = () => {
        priorText = ''
        changed()
      }
    check.onclick = () => void perform('quota')
    run.onclick = () => void perform('generate')
    function stopWaiting() {
      operation?.abort()
      operation = undefined
      balance = undefined
      review?.uncheck()
      status.textContent = t(
        'Stopped waiting. Check your allowance before trying again. A completed result may still use a credit.',
        'Berhenti menunggu. Periksa kuota sebelum mencoba lagi. Hasil yang sudah selesai mungkin tetap memakai kredit.',
      )
    }
    cancel.onclick = () => {
      if (!operation || !generatingRequest) return collapse(true)
      stopWaiting()
      update()
      focusStatus()
    }
    logout.onclick = signOut
    function prompt(defer = false) {
      auth.innerHTML = `<p><strong>${t('3 free credits daily · 1 per result', '3 kredit gratis per hari · 1 per hasil')}</strong>${t('Sign in to check your balance. Nothing is sent to AI yet.', 'Masuk untuk melihat sisa kredit. Belum ada yang dikirim ke AI.')}</p>`
      // Comparison already has a private route. For a rewrite opened directly,
      // closing could discard the request, so return to the private draft.
      let local = options.context ? trigger : cancel
      if (options.rewrite) {
        local = document.createElement('button')
        local.type = 'button'
        local.className = 'ui-button'
        local.textContent = t('Keep editing on this device', 'Lanjutkan mengedit di perangkat ini')
        local.onclick = options.rewrite.edit
        auth.append(local)
      }
      const host = document.createElement('div')
      auth.append(host)
      login = new AbortController()
      mountSignIn(host, status, id, login.signal, live, defer, local)
    }
    onStatus((value, reason) => {
      if (signal.aborted) return
      status.classList.remove('ai-failed')
      balance = value
      const fromLogin = auth.contains(document.activeElement)
      login?.abort()
      auth.replaceChildren()
      if (reason) {
        const restore = root.contains(document.activeElement) || fromLogin
        const message = t(
          'Signed out. Drafts remain in this browser. Sign in again to use AI.',
          'Sudah keluar. Draf tetap di peramban ini. Masuk lagi untuk memakai AI.',
        )
        if (reason === 'expired' && review && live()) {
          // Keep the writer's redacted inputs, never an unaccepted suggestion
          // or permission to resend a bullet.
          operation?.abort()
          operation = undefined
          review.uncheck()
          result.replaceChildren()
          prompt(true)
          status.textContent = message
          update()
          if (restore) $('[data-login]', auth).focus()
          return
        }
        collapse(restore && !options.rewrite)
        if (options.rewrite) return options.rewrite.close()
        if (!root.isConnected) return
        const notice = document.createElement('span')
        notice.className = 'ai-signed-out'
        notice.setAttribute('role', 'status')
        notice.textContent = message
        root.append(notice)
        return
      }
      // Keep the outer comparison and any nested rewrite in sync. Do not
      // rebuild form fields, discard results, or submit a request on login.
      if (operation || !live()) return
      status.textContent = value
        ? count()
        : t('Check your allowance before generating.', 'Periksa kuota sebelum mengirim permintaan.')
      update()
      if (fromLogin) focusStatus()
    }, signal)
    root.querySelector('.ai-signed-out')?.remove()
    update()
    if (signedIn()) void perform('quota')
    else prompt()
    if ((options.context || options.rewrite) && dialog) dialog.scrollTop = 0
    else box.scrollIntoView({ block: 'start' })
  }
  trigger.onclick = () => (box.hidden ? open() : collapse(true))
  if (options.rewrite) {
    trigger.hidden = true
    open()
  }
  return dispose
}
