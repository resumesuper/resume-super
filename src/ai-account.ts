import {
  aiAvailable,
  api,
  APIError,
  onStatus,
  quota,
  signedIn,
  signIn,
  signOut,
  type Balance,
} from './ai-session'
import { $, icon } from './ui'
import './ai-account.css'

export function resetTime(resetAt: string, id: boolean) {
  return new Date(resetAt).toLocaleString(id ? 'id-ID' : 'en', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZoneName: 'short',
  })
}

export function creditNotice({ blocked, pending }: Balance, id: boolean) {
  if (blocked === 'global_limit')
    return id
      ? 'Kuota AI harian bersama sedang terpakai seluruhnya. Periksa lagi nanti atau lanjutkan mengedit di perangkat ini.'
      : 'The shared daily AI budget is fully in use. Check again later or keep editing privately.'
  if (blocked === 'safety_limit')
    return id
      ? 'AI dijeda karena akun ini mencapai batas permintaan harian. Batas ini juga menghitung percobaan ulang.'
      : 'AI is paused because this account reached its daily request limit. Retries count toward this limit.'
  if (pending)
    return id
      ? `${pending} kredit ditahan sementara untuk permintaan yang masih diproses. Periksa lagi sebentar.`
      : `${pending} credit${pending === 1 ? ' is' : 's are'} on hold while AI is working. Check again shortly.`
  return ''
}

// A comparison can open a rewrite on top of an unsigned AI panel. Keep
// one provider frame active and let the previous panel resume on request.
let pauseLogin: (() => void) | undefined

// The same isolated frame serves both inline tools and the account dialog.
// Only a real action opens it. The dashboard URL alone never loads Google.
export function mountSignIn(
  host: HTMLElement,
  status: HTMLElement,
  id: boolean,
  signal: AbortSignal,
  live: () => boolean,
  defer: boolean,
  local: HTMLElement,
) {
  const t = (en: string, indo: string) => (id ? indo : en)
  const label = t('Sign in with Google', 'Masuk dengan Google')
  const slot = document.createElement('div')
  slot.className = 'ai-signin'
  const progress = document.createElement('span')
  progress.setAttribute('role', 'status')
  progress.tabIndex = -1
  slot.append(progress)
  let frame: HTMLIFrameElement | undefined
  let timer = 0
  let checking: AbortController | undefined
  function stop() {
    if (pauseLogin === prompt) pauseLogin = undefined
    local.classList.remove('ui-primary')
    clearTimeout(timer)
    checking?.abort()
    checking = undefined
    frame?.remove()
    frame = undefined
    slot.remove()
  }
  function prompt(error = '') {
    const retry = error && host.contains(document.activeElement)
    stop()
    if (!live() || signedIn()) return
    const button = document.createElement('button')
    button.type = 'button'
    button.className = error ? 'ui-button ui-quiet' : 'ui-button ui-primary'
    button.dataset.login = ''
    button.textContent = error ? t('Try sign-in again', 'Coba masuk lagi') : label
    button.onclick = load
    host.replaceChildren(button)
    status.textContent = error
    if (error) local.classList.add('ui-primary')
    // A timeout must never steal focus from someone redacting a field.
    if (retry) local.focus()
  }
  function failed() {
    prompt(
      t(
        'AI is unavailable. You can keep working locally.',
        'AI tidak tersedia. Anda tetap bisa menulis di perangkat ini.',
      ),
    )
  }
  function load() {
    if (signal.aborted || !live() || signedIn()) return
    pauseLogin?.()
    pauseLogin = prompt
    const focus = host.contains(document.activeElement)
    local.classList.remove('ui-primary')
    frame = document.createElement('iframe')
    frame.title = label
    frame.referrerPolicy = 'no-referrer'
    frame.allow = 'identity-credentials-get'
    frame.src = api + '/v1/sign-in'
    timer = window.setTimeout(failed, 8000)
    status.textContent = ''
    slot.append(frame)
    host.replaceChildren(slot)
    progress.textContent = t('Loading sign-in…', 'Memuat tombol masuk…')
    if (focus) progress.focus({ preventScroll: true })
  }
  async function verify(token: string) {
    clearTimeout(timer)
    const controller = new AbortController()
    checking = controller
    timer = window.setTimeout(() => controller.abort(), 18000)
    const focus = document.activeElement === frame
    progress.textContent = t('Checking your allowance…', 'Memeriksa kuota Anda…')
    if (focus) progress.focus({ preventScroll: true })
    try {
      await signIn(token, controller.signal)
    } catch (error) {
      if (checking !== controller || !live()) return
      if (error instanceof APIError && ['expired', 'sign_in_required'].includes(error.message))
        prompt(t('Sign in again to continue.', 'Masuk kembali untuk melanjutkan.'))
      else if (error instanceof APIError && error.message === 'slow_down')
        prompt(
          t(
            'Too many requests. Try again in a minute.',
            'Terlalu banyak permintaan. Coba lagi dalam satu menit.',
          ),
        )
      else failed()
    }
  }
  window.addEventListener(
    'message',
    (event) => {
      if (!frame || checking || event.source !== frame.contentWindow || event.origin !== api || !live())
        return
      const msg = event.data
      if (msg?.type === 'google-ready') {
        clearTimeout(timer)
        const focus = document.activeElement === progress
        progress.textContent = ''
        if (focus) frame.focus({ preventScroll: true })
      }
      if (msg?.type === 'google-error') failed()
      if (
        msg?.type === 'google-id' &&
        typeof msg.credential === 'string' &&
        /^[\w.-]{1,4096}$/.test(msg.credential)
      ) {
        void verify(msg.credential)
      }
    },
    { signal },
  )
  signal.addEventListener('abort', stop, { once: true })
  if (defer) prompt()
  else load()
}

export function showAccount(opener?: HTMLElement) {
  if (!aiAvailable || document.getElementById('ai-account')) return
  const id = document.documentElement.lang === 'id'
  const t = (en: string, indo: string) => (id ? indo : en)
  const dialog = document.createElement('dialog')
  dialog.id = 'ai-account'
  dialog.translate = false
  dialog.setAttribute('aria-labelledby', 'ai-account-title')
  dialog.innerHTML = `<header>
    <h2 id="ai-account-title" tabindex="-1" autofocus>${icon('spark')}ResumeSuper AI</h2>
    <button type="button" class="ui-icon" aria-label="${t('Close', 'Tutup')}">${icon('x')}</button>
  </header>
  <section data-summary>
    <strong tabindex="-1" data-remaining></strong>
    <p data-description></p>
    <div data-credits hidden aria-hidden="true"><i></i><i></i><i></i></div>
    <p data-reset hidden>${t('Resets on ', 'Diperbarui pada ')}<time></time></p>
  </section>
  <p class="account-privacy">${icon('lock')}<span>${t('Drafts stay in this browser. Signing in won’t sync or back them up. You review what goes to AI before each request.', 'Draf tetap di peramban ini. Masuk tidak menyinkronkan atau mencadangkan draf. Tinjau isi setiap permintaan sebelum dikirim ke AI.')}</span></p>
  <div class="ai-auth"></div>
  <p role="status" class="ai-status"></p>
  <div class="account-actions">
    <button class="ui-button ui-primary" type="button" data-balance hidden>${t('Check allowance', 'Periksa kuota')}</button>
    <button class="ui-button ui-quiet" type="button" data-logout hidden>${t('Sign out', 'Keluar')}</button>
    <button class="ui-button" type="button" data-done></button>
  </div>`
  const heading = $('[data-remaining]', dialog)
  const description = $('[data-description]', dialog)
  const credits = $('[data-credits]', dialog)
  const reset = $('[data-reset]', dialog)
  const time = $<HTMLTimeElement>('time', dialog)
  const status = $('.ai-status', dialog)
  const auth = $('.ai-auth', dialog)
  const check = $<HTMLButtonElement>('[data-balance]', dialog)
  const logout = $('[data-logout]', dialog)
  const done = $('[data-done]', dialog)
  const lifecycle = new AbortController()
  const { signal } = lifecycle
  let login: AbortController | undefined
  let pending: AbortController | undefined
  const live = () => !signal.aborted && dialog.open && dialog.isConnected

  function close() {
    if (signal.aborted) return
    lifecycle.abort()
    login?.abort()
    pending?.abort()
    dialog.close()
    dialog.remove()
    const trigger = opener?.getClientRects().length
      ? opener
      : Array.from(document.querySelectorAll<HTMLElement>('[data-account]')).find(
          (el) => el.getClientRects().length,
        )
    trigger?.focus({ preventScroll: true })
  }
  function actions(active: boolean) {
    login?.abort()
    auth.replaceChildren()
    status.textContent = ''
    logout.hidden = !active
    check.hidden = true
    reset.hidden = credits.hidden = true
    for (const part of credits.children) part.removeAttribute('data-left')
    time.textContent = ''
    time.removeAttribute('datetime')
    done.classList.toggle('ui-primary', active)
    done.textContent = active ? t('Done', 'Selesai') : t('Continue without AI', 'Lanjut tanpa AI')
  }
  function guest(defer: boolean) {
    actions(false)
    heading.textContent = t('3 free AI credits a day', '3 kredit AI gratis per hari')
    description.textContent = t(
      'Sign in with Google to check your balance. Signing in uses no credits.',
      'Masuk dengan Google untuk memeriksa sisa kredit. Masuk tidak memakai kredit.',
    )
    login = new AbortController()
    mountSignIn(auth, status, id, login.signal, live, defer, done)
  }
  function active() {
    actions(true)
    heading.textContent = t('Signed in with Google', 'Sudah masuk dengan Google')
    description.textContent = t(
      'Sign-in lasts up to an hour in this tab and ends on reload.',
      'Sesi di tab ini berlaku hingga satu jam dan berakhir saat halaman dimuat ulang.',
    )
  }

  async function refresh() {
    if (pending || !live() || !signedIn()) return
    const controller = new AbortController()
    pending = controller
    const timer = window.setTimeout(() => controller.abort(), 18000)
    check.disabled = true
    status.textContent = t('Checking your allowance…', 'Memeriksa kuota Anda…')
    try {
      await quota(controller.signal)
    } catch {
      if (!live() || pending !== controller || !signedIn()) return
      status.textContent = t(
        'Couldn’t check your allowance. Try again later or continue without AI.',
        'Kuota belum dapat diperiksa. Coba lagi nanti atau lanjutkan tanpa AI.',
      )
      check.hidden = false
    } finally {
      clearTimeout(timer)
      if (pending === controller) {
        pending = undefined
        check.disabled = false
      }
    }
  }

  onStatus((value, reason) => {
    if (!live()) return
    if (reason) {
      pending?.abort()
      pending = undefined
      check.disabled = false
      if (reason === 'pagehide') return close()
      guest(true)
      status.textContent =
        reason === 'expired'
          ? t(
              'Your session expired. Sign in again to use AI.',
              'Sesi Anda berakhir. Masuk lagi untuk memakai AI.',
            )
          : t(
              'Signed out. Your drafts are still in this browser.',
              'Sudah keluar. Draf tetap di peramban ini.',
            )
      $('[data-login]', auth).focus()
      return
    }
    const focus = auth.contains(document.activeElement) || document.activeElement === check
    active()
    if (value) {
      heading.textContent = t(
        `${value.remaining} of 3 AI credits left`,
        `Tersisa ${value.remaining} dari 3 kredit AI`,
      )
      description.textContent =
        creditNotice(value, id) ||
        t(
          'All AI tools share these credits. A result that passes our checks uses one credit, even if you keep your original. Failed checks use none. Request limits and a shared daily AI budget also apply.',
          'Semua fitur AI berbagi kredit ini. Hasil yang lolos pemeriksaan memakai satu kredit meski Anda tetap memakai teks asli. Hasil yang ditolak tidak memakai kredit. Ada juga batas permintaan dan kuota AI harian bersama.',
        )
      check.hidden = !value.pending && value.blocked !== 'global_limit'
      credits.hidden = reset.hidden = false
      Array.from(credits.children).forEach((part, i) =>
        part.toggleAttribute('data-left', i < value.remaining),
      )
      time.dateTime = value.resetAt
      time.textContent = resetTime(value.resetAt, id)
      status.textContent = t(
        'Signed in with Google in this tab for up to one hour or until reload.',
        'Masuk dengan Google di tab ini hingga satu jam atau sampai halaman dimuat ulang.',
      )
    } else check.hidden = false
    if (focus) heading.focus()
  }, signal)
  $('header button', dialog).onclick = done.onclick = close
  logout.onclick = signOut
  check.onclick = refresh
  dialog.onclose = close
  dialog.oncancel = (e) => {
    e.preventDefault()
    close()
  }
  document.body.append(dialog)
  dialog.showModal()
  if (signedIn()) {
    active()
    void refresh()
  } else guest(!opener)
}
