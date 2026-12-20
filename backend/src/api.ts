import { readLimited } from './body.ts'
import { prepareAction, type Action } from './actions.ts'
import { accountKey, verifyGoogle } from './identity.ts'
import { budgetDay, isRequestId } from './usage.ts'

const model = '@cf/ibm-granite/granite-4.0-h-micro'
const routes = new Map([
  ['/v1/quota', 'GET'],
  ['/v1/coach', 'POST'],
  ['/v1/letter', 'POST'],
  ['/v1/professions', 'POST'],
  ['/v1/analyze', 'POST'],
  ['/v1/rewrite', 'POST'],
])
const allowedHeaders = ['authorization', 'content-type', 'idempotency-key']

// No cookies, ambient identity or OAuth redirects. The client explicitly
// attaches the Google ID token from memory on every protected request.
export async function handleRequest(request: Request, env: Env): Promise<Response> {
  const headers = new Headers({
    'Cache-Control': 'no-store',
    'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    Vary: 'Origin',
  })
  const reply = (status: number, data: object) => Response.json(data, { status, headers })
  const error = (status: number, code: string) => reply(status, { error: code })

  try {
    const url = new URL(request.url)
    const method = routes.get(url.pathname)
    if (!method || url.search) return error(404, 'not_found')
    const origin = request.headers.get('Origin')
    // Browsers may omit Origin for a same-origin GET. Authentication is
    // still mandatory. Cross-origin reads always need the configured origin.
    const localRead =
      !request.headers.has('Origin') && request.method === 'GET' && url.origin === env.APP_ORIGIN
    if (!env.APP_ORIGIN || (!localRead && origin !== env.APP_ORIGIN)) return error(403, 'origin')
    headers.set('Access-Control-Allow-Origin', env.APP_ORIGIN)
    if (request.method === 'OPTIONS') {
      const requested = request.headers.get('Access-Control-Request-Headers')?.split(',') ?? []
      if (
        request.headers.get('Access-Control-Request-Method') !== method ||
        requested.some((h) => !allowedHeaders.includes(h.trim().toLowerCase()))
      )
        return error(403, 'preflight')
      headers.set('Access-Control-Allow-Methods', method)
      headers.set('Access-Control-Allow-Headers', allowedHeaders.join(', '))
      headers.set('Access-Control-Max-Age', '600')
      return new Response(null, { status: 204, headers })
    }
    if (request.method !== method) {
      headers.set('Allow', method + ', OPTIONS')
      return error(405, 'method')
    }
    if (
      env.ENABLE_COACHING !== 'true' ||
      !env.BUDGET ||
      !env.AI ||
      !env.BURST ||
      !env.QUOTA_SECRET ||
      env.QUOTA_SECRET.length < 32 ||
      !/^[0-9]+-[a-z0-9-]+\.apps\.googleusercontent\.com$/.test(env.GOOGLE_CLIENT_ID)
    ) {
      return error(503, 'disabled')
    }
    const token = /^Bearer ([\w.-]{1,4096})$/i.exec(request.headers.get('Authorization') ?? '')?.[1]
    if (!token) return error(401, 'sign_in_required')

    // This approximate edge limiter protects the public key fetch. Only the
    // SQLite reservation below can authorize spending a daily allocation.
    const day = budgetDay()
    const address = request.headers.get('CF-Connecting-IP') ?? 'unknown'
    const key = await accountKey('edge:' + address, day, env.QUOTA_SECRET)
    if (!(await env.BURST.limit({ key })).success) {
      headers.set('Retry-After', '60')
      return error(429, 'slow_down')
    }
    let attempt: { action: Action; id: string } | undefined
    if (method === 'POST') {
      const id = request.headers.get('Idempotency-Key')
      if (!isRequestId(id)) return error(400, 'request_id')
      if (
        !/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(request.headers.get('Content-Type') ?? '') ||
        request.headers.has('Content-Encoding')
      )
        return error(415, 'json_required')
      try {
        const limit = url.pathname === '/v1/analyze' ? 8192 : url.pathname === '/v1/rewrite' ? 4096 : 256
        const body = await readLimited(request, limit, AbortSignal.timeout(5000))
        const action = prepareAction(url.pathname, JSON.parse(body))
        if (!action) return error(400, 'invalid_input')
        attempt = { id, action }
      } catch {
        return error(400, 'invalid_input')
      }
    }
    // Validate after reading the body so a slow sender can't hold a verified token open.
    const subject = await verifyGoogle(token, env.GOOGLE_CLIENT_ID)
    if (!subject) return error(401, 'sign_in_required')
    const account = await accountKey(subject, day, env.QUOTA_SECRET)
    const budget = env.BUDGET.getByName(day)
    if (!attempt) return reply(200, await budget.status(account))
    const reservation = await budget.reserve(account, attempt.id)
    const { remaining, resetAt } = reservation
    if (!reservation.ok) {
      const { reason } = reservation
      return reply(reason === 'duplicate' ? 409 : 429, { error: reason, remaining, resetAt })
    }

    // A timeout may still consume provider quota. Never replay automatically.
    try {
      const { read, ...input } = attempt.action
      const result = await env.AI.run(model, input, { signal: AbortSignal.timeout(10_000) })
      const output = read(result)
      if (output) return reply(200, { ...output, remaining, resetAt })
    } catch {
      // Provider errors can contain request details. Do not forward or log them.
    }
    return reply(503, {
      error: url.pathname === '/v1/coach' ? 'coaching_unavailable' : 'ai_unavailable',
      remaining,
      resetAt,
    })
  } catch {
    return error(503, 'unavailable')
  }
}
