import type { AIField } from './ai-catalog'
import {
  api,
  aiAvailable,
  APIError,
  signedIn,
  signIn,
  signOut,
  quota,
  generate,
  onReset,
  type Balance,
} from './ai-session'
import { $, escape, icon } from './ui'
import './ai-panel.css'

type Results = {
  rewrite: { rewrite: string }
  coach: { questions: string[] }
  letter: { questions: string[] }
  professions: { suggestions: { id: string; reason: string }[] }
  analyze: {
    requirements: {
      quote: string
      level: 'required' | 'preferred' | 'unclear' | 'instruction'
      phrase: string
    }[]
  }
}
type Options<K extends keyof Results> = {
  kind: K
  id: boolean
  label: string
  fields: AIField[]
  excerpt?: () => string
  // Rewriting opens its own dialog. The only request built from a resume
  // needs an editable preview and fresh consent for this exact submission.
  rewrite?: {
    explain: string
    prepare: (
      host: HTMLElement,
      changed: () => void,
      update: () => void,
    ) => {
      read: () => { bullet: string; requirement: string; consent: true } | null
      uncheck: () => void
    }
    close: () => void
  }
  isCurrent?: () => boolean
  onResult: (data: Results[K], slot: HTMLElement) => void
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

  function collapse(restore = false) {
    release()
    release = () => {}
    trigger.setAttribute('aria-expanded', 'false')
    box.hidden = true
    box.replaceChildren()
    if (restore) trigger.focus({ preventScroll: true })
  }
  function dispose() {
    disposed = true
    collapse()
    root.remove()
  }

  function open() {
    if (disposed) return
    trigger.setAttribute('aria-expanded', 'true')
    box.hidden = false
    const dialog = root.closest('dialog')
    const lifecycle = new AbortController()
    const signal = lifecycle.signal
    let operation: AbortController | undefined
    let generatingRequest = false
    let timer = 0
    let balance: Balance | undefined
    let frame: HTMLIFrameElement | undefined
    const live = () =>
      !signal.aborted && root.isConnected && (!dialog || dialog.open) && (options.isCurrent?.() ?? true)
    const removeReset = onReset(() => {
      if (!signal.aborted) {
        const restore = root.contains(document.activeElement)
        pendingExcerpt = excerpt?.value
        collapse(restore && !options.rewrite)
        if (options.rewrite) return options.rewrite.close()
        if (!root.isConnected) return
        const notice = document.createElement('span')
        notice.className = 'ai-signed-out'
        notice.setAttribute('role', 'status')
        notice.textContent = t(
          'Signed out. Drafts remain in this browser. Sign in again to use AI.',
          'Sudah keluar. Draf tetap di peramban ini. Masuk lagi untuk memakai AI.',
        )
        root.append(notice)
      }
    })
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
      clearTimeout(timer)
      operation?.abort()
      removeReset()
      observer.disconnect()
    }
    const fields = [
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
    ] as AIField[]
    const analyze = kind === 'analyze'
    box.innerHTML = `
      <p class="ai-explain">${options.rewrite ? escape(options.rewrite.explain) : analyze ? t('Only the excerpt below and your language go to Cloudflare Workers AI. Remove personal details first.', 'Hanya kutipan di bawah dan bahasa yang dikirim ke Cloudflare Workers AI. Hapus data pribadi dahulu.') : t('Only these choices go to Cloudflare Workers AI. Your writing stays on this device.', 'Hanya pilihan ini yang dikirim ke Cloudflare Workers AI. Tulisan Anda tetap di perangkat ini.')}</p>
      ${options.rewrite ? '<div data-rewrite-request></div>' : ''}
      ${analyze ? `<label>${t('Job excerpt to send', 'Kutipan lowongan yang dikirim')}<textarea class="ui-input" rows="6" autocomplete="off" spellcheck="false"></textarea><small data-length></small></label>` : ''}
      <div class="ai-fields">${fields.map((field) => `<label>${escape(field.label)}<select class="ui-input" aria-label="${escape(field.label)}" data-choice="${field.key}">${field.options.map(([key, label]) => `<option value="${escape(key)}"${field.initial === key ? ' selected' : ''}>${escape(label)}</option>`).join('')}</select></label>`).join('')}</div>
      <div class="ai-auth"></div>
      <p class="ai-status" role="status" aria-live="polite"></p>
      <div class="ai-out"></div>
      <div class="ai-actions">
        <button class="ui-button ui-primary" type="button" data-generate hidden>${t('Generate', 'Buat')}</button>
        <button class="ui-button" type="button" data-balance hidden>${t('Check allowance', 'Periksa kuota')}</button>
        <button class="ui-button ui-quiet" type="button" data-cancel>${t('Continue without AI', 'Lanjut tanpa AI')}</button>
        <button class="ui-button ui-quiet" type="button" data-logout hidden>${t('Sign out', 'Keluar')}</button>
      </div>`
    const status = $('.ai-status', box)
    const result = $('.ai-out', box)
    const auth = $('.ai-auth', box)
    const run = $<HTMLButtonElement>('[data-generate]', box)
    const cancel = $<HTMLButtonElement>('[data-cancel]', box)
    const check = $<HTMLButtonElement>('[data-balance]', box)
    const logout = $<HTMLButtonElement>('[data-logout]', box)
    const excerpt = analyze ? box.querySelector('textarea') : null
    if (excerpt) excerpt.value = pendingExcerpt ?? options.excerpt?.() ?? ''
    pendingExcerpt = undefined
    const selects = Array.from(box.querySelectorAll('select'))
    const review = options.rewrite?.prepare($('[data-rewrite-request]', box), changed, update)
    function update() {
      if (!live()) {
        if (review && !signal.aborted && dialog?.open) {
          run.disabled = true
          status.textContent = t(
            'This bullet changed. Reopen the rewrite tool.',
            'Poin ini berubah. Buka kembali alat penulisan ulang.',
          )
        }
        return
      }
      const text = excerpt?.value.trim() ?? ''
      const invalid =
        !!excerpt &&
        (!text ||
          text.length > 2200 ||
          new TextEncoder().encode(text).length > 4096 ||
          /@|:\/\/|www\.|[<>]|\b[a-z0-9-]+\.(?:com|org|net|id|io|co|dev|edu|gov|app|me|jobs|ly)\b|(?:\d[ ()+.-]*){8}|\S{241}/i.test(
            text,
          ))
      if (excerpt)
        $('[data-length]', box).textContent =
          `${text.length} / 2200` +
          (invalid
            ? t(
                ' · Shorten the excerpt or remove contact details, links and markup.',
                ' · Persingkat kutipan atau hapus kontak, tautan, dan markup.',
              )
            : '')
      run.hidden = !balance || !signedIn() || balance.remaining === 0 || !!result.firstChild
      run.disabled = invalid || !!operation || (!!review && !review.read())
      check.hidden = !signedIn() || !!operation || (balance?.remaining !== 0 && !!balance)
      logout.hidden = !signedIn()
      cancel.hidden = !!review && !!result.firstChild
      cancel.textContent = operation
        ? t('Cancel', 'Batal')
        : signedIn()
          ? t('Close AI', 'Tutup AI')
          : t('Continue without AI', 'Lanjut tanpa AI')
    }
    function count() {
      if (!balance) return ''
      const next = new Date(balance.resetAt).toLocaleString(id ? 'id-ID' : 'en', {
        hour: '2-digit',
        minute: '2-digit',
        timeZoneName: 'short',
      })
      return balance.remaining === 0
        ? t('Daily limit reached. Resets at ', 'Batas harian tercapai. Diperbarui pukul ') + next
        : t(
            `${balance.remaining} of 3 left today. Generating uses one attempt, even if it fails.`,
            `Tersisa ${balance.remaining} dari 3 hari ini. Setiap permintaan memakai satu kuota meski gagal.`,
          )
    }
    function failure(e: unknown) {
      const code = e instanceof APIError ? e.message : 'unavailable'
      if (review && code === 'invalid_input')
        return t(
          'Check both lines for private details, links or instructions.',
          'Periksa data pribadi, tautan, atau perintah pada kedua baris.',
        )
      if (review && code === 'ai_unavailable')
        return t(
          'No usable rewrite came back. Your original is unchanged. Check your allowance before retrying.',
          'Tidak ada saran yang dapat digunakan. Teks asli tetap sama. Periksa kuota sebelum mencoba lagi.',
        )
      if (code === 'invalid_input')
        return t(
          'Check the choices or shorten the job excerpt.',
          'Periksa pilihan atau persingkat kutipan lowongan.',
        )
      if (code === 'slow_down')
        return t(
          'Too many requests. Try again in a minute.',
          'Terlalu banyak permintaan. Coba lagi dalam satu menit.',
        )
      if (code === 'expired' || code === 'sign_in_required')
        return t('Sign in again to continue.', 'Masuk kembali untuk melanjutkan.')
      if (code === 'account_limit' || code === 'global_limit')
        return t(
          'No attempts left today. Check the allowance for the reset time.',
          'Kuota hari ini habis. Periksa kuota untuk melihat waktu pembaruan.',
        )
      return t(
        'AI is unavailable. You can keep working locally.',
        'AI tidak tersedia. Anda tetap bisa menulis di perangkat ini.',
      )
    }
    async function perform(kindOfRequest: 'login' | 'quota' | 'generate', token?: string) {
      if (operation || !live()) return
      const generating = kindOfRequest === 'generate'
      const authRequest = kindOfRequest === 'login'
      if (generating && (run.disabled || run.hidden)) return
      const controller = new AbortController()
      generatingRequest = generating
      operation = controller
      const timeout = window.setTimeout(() => controller.abort(), 18000)
      update()
      status.textContent = generating
        ? t('Generating…', 'Sedang membuat…')
        : t('Checking your allowance…', 'Memeriksa kuota Anda…')
      try {
        if (generating) {
          const input: Record<string, string> = Object.fromEntries(
            selects.map((s) => [s.dataset.choice!, s.value]),
          )
          if (excerpt) input.excerpt = excerpt.value.trim()
          const submission = review?.read()
          if (kind === 'rewrite' && !submission) throw new APIError('invalid_input')
          review?.uncheck()
          const data = await generate(kind, { ...input, ...submission }, controller.signal)
          if (!live() || operation !== controller) return
          balance = { remaining: data.remaining, resetAt: data.resetAt }
          options.onResult(data, result)
          status.textContent = count()
          result.tabIndex = -1
          result.focus({ preventScroll: true })
          result.scrollIntoView({ block: 'nearest' })
        } else {
          const next = authRequest ? await signIn(token!, controller.signal) : await quota(controller.signal)
          if (!live() || operation !== controller) return
          balance = next
          auth.replaceChildren()
          frame = undefined
          status.textContent = count()
        }
      } catch (e) {
        if (!live() || operation !== controller) return
        balance = undefined
        result.replaceChildren()
        status.textContent = failure(e)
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
      if (operation && generatingRequest) {
        operation.abort()
        operation = undefined
        balance = undefined
      }
      result.replaceChildren()
      if (!operation) status.textContent = count()
      update()
    }
    for (const select of selects) select.onchange = changed
    if (excerpt) excerpt.oninput = changed
    check.onclick = () => void perform('quota')
    run.onclick = () => void perform('generate')
    cancel.onclick = () => (options.rewrite ? options.rewrite.close() : collapse(true))
    logout.onclick = signOut
    root.querySelector('.ai-signed-out')?.remove()
    update()
    if (signedIn()) void perform('quota')
    else {
      auth.innerHTML = `<p>${t('Sign in with Google for 3 AI attempts per day. Signing in uses none.', 'Masuk dengan Google untuk 3 kesempatan AI per hari. Masuk tidak memakai kuota.')}</p>`
      frame = document.createElement('iframe')
      frame.title = t('Sign in with Google', 'Masuk dengan Google')
      frame.referrerPolicy = 'no-referrer'
      frame.allow = 'identity-credentials-get'
      frame.style.visibility = 'hidden'
      status.textContent = t('Loading sign-in…', 'Memuat tombol masuk…')
      frame.src = api + '/v1/sign-in'
      const notify = () => {
        if (live() && frame) status.textContent = failure(null)
      }
      timer = window.setTimeout(notify, 8000)
      window.addEventListener(
        'message',
        (event) => {
          if (!frame || event.source !== frame.contentWindow || event.origin !== api || !live()) return
          const msg = event.data
          if (msg?.type === 'google-ready') {
            clearTimeout(timer)
            frame.style.visibility = 'visible'
            status.textContent = ''
          }
          if (msg?.type === 'google-error') notify()
          if (
            msg?.type === 'google-id' &&
            typeof msg.credential === 'string' &&
            /^[\w.-]{1,4096}$/.test(msg.credential)
          ) {
            clearTimeout(timer)
            void perform('login', msg.credential)
          }
        },
        { signal },
      )
      auth.append(frame)
    }
    box.scrollIntoView({ block: 'nearest' })
  }
  trigger.onclick = () => (box.hidden ? open() : collapse(true))
  if (options.rewrite) {
    trigger.hidden = true
    open()
  }
  return dispose
}
