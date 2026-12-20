// Never take an API origin from a URL, a draft or a message.
export const api = 'http://127.0.0.1:18787'
export const aiAvailable =
  typeof location !== 'undefined' &&
  ['http://127.0.0.1:5173', 'http://127.0.0.1:4180'].includes(location.origin)
export type Balance = { remaining: number; resetAt: string }
type Session = { token: string }
let session: Session | undefined
let timeout = 0
let generation = 0
let channel: BroadcastChannel | undefined
const resets = new Set<() => void>()

export function onReset(listener: () => void) {
  resets.add(listener)
  return () => resets.delete(listener)
}

function reset(broadcast: boolean) {
  generation++
  clearTimeout(timeout)
  session = undefined
  if (broadcast) channel?.postMessage('clear')
  for (const listener of [...resets]) listener()
}
export function signOut() {
  reset(true)
}

try {
  if (aiAvailable) channel = new BroadcastChannel('resumesuper:ai-session')
  if (channel)
    channel.onmessage = (e) => {
      if (e.data === 'clear') reset(false)
    }
} catch {
  /* Private contexts may disable the channel. Credentials stay in this tab. */
}
if (aiAvailable) window.addEventListener('pagehide', () => reset(false))

export function signedIn() {
  return !!session
}
export class APIError extends Error {}
function parseBalance(data: Balance): Balance {
  if (
    !Number.isInteger(data?.remaining) ||
    data.remaining < 0 ||
    data.remaining > 3 ||
    !Number.isFinite(Date.parse(data.resetAt))
  )
    throw new APIError('unavailable')
  return { remaining: data.remaining, resetAt: data.resetAt }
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
  const data = await response.json()
  if (signal.aborted) throw new APIError('cancel')
  if (response.status === 401 && session?.token === token) signOut()
  if (!response.ok) throw new APIError(data.error)
  return data
}
// Only the Worker verifies Google credentials. The browser uses the expiry
// claim to discard a verified session early, never to authorize a call.
export async function signIn(token: string, signal: AbortSignal) {
  const start = generation
  const balance = parseBalance(await request('quota', token, signal))
  if (start !== generation || signal.aborted) throw new APIError('cancel')
  const payload = JSON.parse(atob(token.split('.')[1].replaceAll('-', '+').replaceAll('_', '/')))
  const remaining = Math.min(Number(payload.exp), Number(payload.iat) + 3600) * 1000 - Date.now()
  if (!Number.isFinite(remaining) || remaining <= 0) throw new APIError('expired')
  generation++
  channel?.postMessage('clear')
  session = { token }
  timeout = window.setTimeout(signOut, Math.min(remaining, 3600000))
  return balance
}
export async function quota(signal: AbortSignal): Promise<Balance> {
  const current = session
  if (!current) throw new APIError('expired')
  const response = await request('quota', current.token, signal)
  if (current !== session) throw new APIError('cancel')
  return parseBalance(response)
}
export async function generate(path: string, input: object, signal: AbortSignal) {
  const current = session
  if (!current) throw new APIError('expired')
  const data = await request(path, current.token, signal, input)
  if (session !== current) throw new APIError('cancel')
  parseBalance(data)
  return data
}
