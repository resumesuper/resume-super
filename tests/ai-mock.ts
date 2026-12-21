import { expect, type Page } from '@playwright/test'

// Browser-only fixtures. No test identity or response is bundled into the app.
export async function mockAI(
  page: Page,
  options: {
    remaining?: number
    delay?: number
    status?: number
    expires?: number
    rewrite?: string
    matches?: number[]
    wording?: [string, string]
    firstError?: 'ai_unavailable' | 'safety_limit' | 'global_limit' | 'budget_low'
    blocked?: 'safety_limit' | 'global_limit'
    releaseSharedHold?: boolean
    initialHold?: boolean
  } = {},
) {
  const calls: Record<string, string | boolean | string[]>[] = []
  let remaining = options.remaining ?? 3
  let blocked = options.blocked
  let held = options.initialHold
  await page.route('http://127.0.0.1:18787/v1/**', async (route) => {
    const req = route.request()
    const url = new URL(req.url())
    const headers = {
      'Access-Control-Allow-Origin': 'http://127.0.0.1:4180',
      'Access-Control-Allow-Headers': 'Authorization, Idempotency-Key, Content-Type',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    }
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers })
    if (url.pathname === '/v1/sign-in') {
      const iat = Math.floor(Date.now() / 1000)
      const payload = Buffer.from(JSON.stringify({ iat, exp: iat + (options.expires ?? 3600) })).toString(
        'base64url',
      )
      const body = `<button onclick="parent.postMessage({type:'google-id',credential:'fixture.${payload}.fake'},'http://127.0.0.1:4180')">Test Google sign-in</button><script>parent.postMessage({type:'google-ready'},'http://127.0.0.1:4180')</script>`
      return route.fulfill({ contentType: 'text/html', body })
    }
    expect(req.headers().authorization).toMatch(/^Bearer fixture\./)
    const resetAt = new Date(Date.now() + 86400000).toISOString()
    if (req.method() === 'GET') {
      const pending = held ? 1 : 0
      held = false
      const balance = { remaining: remaining - pending, resetAt, blocked, pending: pending || undefined }
      if (options.releaseSharedHold && blocked === 'global_limit') blocked = undefined
      return route.fulfill({
        headers,
        json: balance,
      })
    }
    expect(req.headers()['idempotency-key']).toMatch(/^[0-9a-f-]{36}$/)
    const body = req.postDataJSON()
    calls.push(body)
    const failure = calls.length === 1 && options.firstError
    if (failure) {
      if (failure === 'safety_limit' || failure === 'global_limit') blocked = failure
      return route.fulfill({
        headers,
        status: failure === 'ai_unavailable' ? 503 : 429,
        json: { error: failure, remaining, resetAt },
      })
    }
    if (options.status && options.status !== 200)
      return route.fulfill({ headers, status: options.status, json: { error: 'unavailable' } })
    const results: Record<string, unknown> = {
      tailor: { matches: options.matches ?? [] },
      rewrite: {
        rewrite: options.rewrite ?? 'Checked orders each morning and recorded changes in a spreadsheet.',
      },
      coach: { questions: ['What did you do after receiving an order?', 'How did you check the order?'] },
      letter: {
        questions: [
          'Why are you interested in the role?',
          'How did you handle orders?',
          'What would you contribute?',
        ],
      },
      professions: {
        suggestions: [
          { id: 'barista', reason: 'Use this to highlight experience taking drink orders.' },
          { id: 'sales', reason: 'Use this to highlight experience explaining products.' },
        ],
      },
      analyze: {
        requirements: [
          {
            quote: body.excerpt?.split('\n').at(-1),
            level: 'required',
            phrase: options.wording?.[0] ?? 'order processing',
            translation: options.wording?.[1] ?? 'memproses pesanan',
          },
        ],
      },
    }
    const response = results[url.pathname.slice(4)]
    if (options.delay) await new Promise((resolve) => setTimeout(resolve, options.delay))
    await route.fulfill({
      headers,
      json: { ...(response as object), remaining: --remaining, resetAt },
    })
  })
  return calls
}
export async function signInAI(page: Page) {
  await page.frameLocator('.ai-auth iframe').getByRole('button', { name: 'Test Google sign-in' }).click()
  await expect(page.locator('.ai-auth iframe')).toHaveCount(0)
}
