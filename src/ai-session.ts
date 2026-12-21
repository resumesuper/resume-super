import { aiAvailable } from './ai-available'
export { aiAvailable }
// Never take an API origin from a URL, a draft or a message.
export const api = 'http://127.0.0.1:18787'
export type Balance = {
  remaining: number
  resetAt: string
  pending?: number
  blocked?: 'safety_limit' | 'global_limit'
}
type Session = { token: string; expires: number; balance?: Balance; pending?: boolean }
type Reason = 'expired' | 'clear' | 'pagehide'
let session: Session | undefined
let timeout = 0
let rollover = 0
let generation = 0
let revision = 0
let channel: BroadcastChannel | undefined
const listeners = new Set<(value?: Balance, reset?: Reason) => void>()

// The event is display-only. Tools accept updates from this module, never
// from DOM events, storage, or a balance claimed by another tab.
export function onStatus(listener: (value?: Balance, reset?: Reason) => void, signal: AbortSignal) {
  if (!listening && aiAvailable) listen()
  listeners.add(listener)
  signal.addEventListener('abort', () => listeners.delete(listener), { once: true })
}

function notify(value?: Balance, reset?: Reason) {
  revision++
  clearTimeout(rollover)
  if (session) session.balance = value
  if (value && session && Date.parse(value.resetAt) < session.expires) {
    rollover = window.setTimeout(() => notify(), Math.max(0, Date.parse(value.resetAt) - Date.now()))
  }
  const detail = session ? (value ? { ...value } : { remaining: null }) : null
  window.dispatchEvent(new CustomEvent('ai-status', { detail }))
  for (const listener of [...listeners]) listener(value, reset)
}

function reset(reason: Reason) {
  generation++
  clearTimeout(timeout)
  session = undefined
  notify(undefined, reason)
}
export function signOut() {
  channel?.postMessage('clear')
  reset('clear')
}

let listening = false
function listen() {
  listening = true
  try {
    channel = new BroadcastChannel('resumesuper:ai-session')
    channel.onmessage = (e) => {
      if (e.data === 'clear') {
        if (session) reset('clear')
        else generation++
      } else if (session && e.data === 'check') notify()
    }
  } catch {
    /* Private contexts may disable the channel. Credentials stay in this tab. */
  }
  window.addEventListener('pagehide', () => reset('pagehide'))
  // Timers can be suspended while the tab is hidden.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || !session) return
    if (session.expires <= Date.now()) reset('expired')
    else if (session.balance && Date.parse(session.balance.resetAt) <= Date.now()) notify()
  })
}

export function signedIn() {
  return !!session
}
export class APIError extends Error {}
function parseBalance(data: Balance & { error?: string }): Balance {
  // An account can have credits left after the separate request limits are
  // reached. A 429 may name the limit in the error code alone.
  const blocked =
    data?.blocked ??
    (data?.error === 'safety_limit' || data?.error === 'global_limit' ? data.error : undefined)
  if (
    !Number.isInteger(data?.remaining) ||
    data.remaining < 0 ||
    data.remaining > 3 ||
    (data.pending !== undefined &&
      (!Number.isInteger(data.pending) || data.pending < 0 || data.pending + data.remaining > 3)) ||
    (blocked !== undefined && blocked !== 'safety_limit' && blocked !== 'global_limit') ||
    typeof data.resetAt !== 'string' ||
    !(Date.parse(data.resetAt) > Date.now())
  )
    throw new APIError('unavailable')
  return { remaining: data.remaining, resetAt: data.resetAt, pending: data.pending, blocked }
}
async function request(path: string, token: string, signal: AbortSignal, body?: object) {
  const headers = new Headers({ Authorization: 'Bearer ' + token })
  if (body) {
    headers.set('Content-Type', 'application/json')
    headers.set('Idempotency-Key', crypto.randomUUID())
  }
  const response = await fetch(api + '/v1/' + path, {
    method: body ? 'POST' : 'GET',
    headers,
    body: body ? JSON.stringify(body) : undefined,
    signal,
    cache: 'no-store',
    credentials: 'omit',
    redirect: 'error',
    referrerPolicy: 'no-referrer',
  })
  if (response.status === 401 && session?.token === token && !signal.aborted) reset('expired')
  const data = await response.json()
  if (signal.aborted) throw new APIError('cancel')
  if (!response.ok) {
    // Display the settled balance after a rejected result. Never deduct or
    // restore a credit in the browser based on an HTTP status.
    if (body && session?.token === token && data?.remaining !== undefined) notify(parseBalance(data))
    throw new APIError(data?.error)
  }
  return data
}
// Only the Worker verifies Google credentials. The browser uses the expiry
// claim to discard a verified session early, never to authorize a call.
export async function signIn(token: string, signal: AbortSignal) {
  const start = generation
  const balance = parseBalance(await request('quota', token, signal))
  if (start !== generation || signal.aborted) throw new APIError('cancel')
  const payload = JSON.parse(atob(token.split('.')[1].replaceAll('-', '+').replaceAll('_', '/')))
  const expires = Math.min(
    Number(payload.exp) * 1000,
    Number(payload.iat) * 1000 + 3600000,
    Date.now() + 3600000,
  )
  if (!Number.isFinite(expires) || expires <= Date.now()) throw new APIError('expired')
  generation++
  channel?.postMessage('clear')
  session = { token, expires }
  clearTimeout(timeout)
  timeout = window.setTimeout(() => reset('expired'), expires - Date.now())
  notify(balance)
}

function currentSession() {
  if (session && session.expires <= Date.now()) reset('expired')
  if (!session) throw new APIError('expired')
  return session
}

export async function quota(signal: AbortSignal) {
  const current = currentSession()
  const start = revision
  if (current.pending) throw new APIError('pending')
  try {
    const response = await request('quota', current.token, signal)
    if (current !== session || signal.aborted) throw new APIError('cancel')
    // A slow read must never replace a newer generation balance.
    if (start === revision) notify(parseBalance(response))
  } catch (error) {
    if (current === session && start === revision && !signal.aborted) notify()
    throw error
  }
}
export async function generate(path: string, input: object, signal: AbortSignal) {
  const current = currentSession()
  if (current.balance?.blocked) throw new APIError(current.balance.blocked)
  if (!current.balance?.remaining || Date.parse(current.balance.resetAt) <= Date.now()) {
    notify()
    throw new APIError('check')
  }
  current.pending = true
  // Closing a panel can race with the Worker returning a valid result.
  // Keep the count unknown until the Worker supplies a fresh one.
  notify()
  channel?.postMessage('check')
  try {
    const data = await request(path, current.token, signal, input)
    if (session !== current || signal.aborted) throw new APIError('cancel')
    notify(parseBalance(data))
    return data
  } finally {
    current.pending = false
    if (current === session) channel?.postMessage('check')
  }
}
