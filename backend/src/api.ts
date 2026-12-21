import { readLimited } from './body.ts'
import { prepareAction, type Action } from './actions.ts'
import { accountKey, verifyGoogle } from './identity.ts'
import { budgetDay, isRequestId } from './usage.ts'
import { rewriteModel, retryInput, retryModel } from './rewrite.ts'
import { defaultModel, estimate, measured, type Model } from './neurons.ts'

const routes = new Map([
  ['/v1/quota', 'GET'],
  ['/v1/coach', 'POST'],
  ['/v1/letter', 'POST'],
  ['/v1/professions', 'POST'],
  ['/v1/analyze', 'POST'],
  ['/v1/tailor', 'POST'],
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
    let attempt: { action: Action; id: string; retryLanguage?: 'en' | 'id' } | undefined
    if (method === 'POST') {
      const id = request.headers.get('Idempotency-Key')
      if (!isRequestId(id)) return error(400, 'request_id')
      if (
        !/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(request.headers.get('Content-Type') ?? '') ||
        request.headers.has('Content-Encoding')
      )
        return error(415, 'json_required')
      try {
        const limit =
          url.pathname === '/v1/analyze' || url.pathname === '/v1/tailor'
            ? 8192
            : url.pathname === '/v1/rewrite'
              ? 4096
              : 256
        const body = await readLimited(request, limit, AbortSignal.timeout(5000))
        const fields = JSON.parse(body)
        const action = prepareAction(url.pathname, fields)
        if (!action) return error(400, 'invalid_input')
        // Older clients consented to a single inference only.
        const retryLanguage =
          url.pathname === '/v1/rewrite' && fields.retry === true ? fields.language : undefined
        attempt = { id, action, retryLanguage }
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
    if (request.signal.aborted) return error(503, 'unavailable')
    const selected =
      url.pathname === '/v1/rewrite' || url.pathname === '/v1/tailor' ? rewriteModel : defaultModel
    const { read, ...input } = attempt.action
    const reservation = await budget.reserve(account, attempt.id, estimate(selected, input))
    if (!reservation.ok) {
      const { reason, ok: _, ...balance } = reservation
      return reply(reason === 'duplicate' ? 409 : 429, { error: reason, ...balance })
    }

    // All starts are pre-authorized in SQLite. Read usage before validation
    // so that an invalid result is still accounted for. Do not retry a
    // transport error, disclose provider errors or send a rejected edit.
    const run = async (model: Model, infer: (options: { signal: AbortSignal }) => Promise<unknown>) => {
      // Cancellation can arrive during either reservation RPC. This is the
      // only point where we know the provider has not received this call.
      if (request.signal.aborted) return { output: null, cost: 'not_started' as const, completed: false }
      let cost: number | null = null
      try {
        const result = await infer({ signal: AbortSignal.timeout(10_000) })
        cost = measured(model, result)
        return { output: request.signal.aborted ? null : read(result), cost, completed: true }
      } catch {
        return { output: null, cost, completed: false }
      }
    }
    const first = await run(selected, (options) => env.AI.run(selected, input, options))
    let output = first.output
    const second =
      !output && first.completed && !request.signal.aborted && attempt.retryLanguage
        ? retryInput(input, attempt.retryLanguage)
        : undefined
    let balance = await budget.settle(account, attempt.id, {
      retry: false,
      success: !!output,
      measured: first.cost,
      nextHold: second && estimate(retryModel, second),
    })
    if (balance.retry && second) {
      const result = await run(retryModel, (options) => env.AI.run(retryModel, second, options))
      output = result.output
      balance = await budget.settle(account, attempt.id, {
        retry: true,
        success: !!output,
        measured: result.cost,
      })
    }
    if (output) return reply(200, { ...output, ...balance })
    return reply(503, {
      error: url.pathname === '/v1/coach' ? 'coaching_unavailable' : 'ai_unavailable',
      ...balance,
    })
  } catch {
    return error(503, 'unavailable')
  }
}
