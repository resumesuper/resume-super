// A separate, write-only Worker. Neither the AI Worker nor its bindings are used.
const origin = 'https://resumesuper.github.io'
const events = ['/new', '/daily', '/visit', '/editor', '/export'] as const

export default {
  async fetch(request, env) {
    const { pathname, search } = new URL(request.url)
    if (
      request.method !== 'POST' ||
      request.headers.get('Origin') !== origin ||
      request.headers.has('Cookie') ||
      request.headers.has('Authorization') ||
      request.headers.has('Referer') ||
      request.headers.get('Sec-GPC') === '1' ||
      request.headers.get('DNT') === '1' ||
      (request.body !== null && request.headers.get('Content-Length') !== '0') ||
      search ||
      !events.some((path) => path === pathname)
    )
      return new Response(null, { status: 403 })

    const reply = (status: number) =>
      new Response(null, {
        status,
        headers: { 'Access-Control-Allow-Origin': origin, 'Cache-Control': 'no-store' },
      })
    try {
      // One shared burst limit per Cloudflare location. No IP or client key.
      if (!(await env.BURST.limit({ key: 'site' })).success) return reply(429)
      const first = pathname === '/new'
      const daily = first || pathname === '/daily'
      const visit = daily || pathname === '/visit'
      await env.DB.prepare(
        `INSERT INTO daily (day, visits, browsers, new_browsers, editor_opens, exports)
         VALUES (date('now'), ?, ?, ?, ?, ?)
         ON CONFLICT(day) DO UPDATE SET
           visits = visits + excluded.visits,
           browsers = browsers + excluded.browsers,
           new_browsers = new_browsers + excluded.new_browsers,
           editor_opens = editor_opens + excluded.editor_opens,
           exports = exports + excluded.exports`,
      )
        .bind(+visit, +daily, +first, +(pathname === '/editor'), +(pathname === '/export'))
        .run()
      return reply(204)
    } catch {
      return reply(503)
    }
  },
} satisfies ExportedHandler<{ DB: D1Database; BURST: RateLimit }>
