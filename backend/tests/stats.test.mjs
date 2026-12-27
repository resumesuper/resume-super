import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { build } from 'esbuild'
import { Miniflare } from 'miniflare'

const config = JSON.parse(readFileSync('wrangler.stats.json', 'utf8'))
const origin = 'https://resumesuper.github.io'
const schema = readFileSync('stats.sql', 'utf8')

test('only fixed empty events change daily counts, with no public report', async (t) => {
  const bundle = await build({
    entryPoints: [config.main],
    bundle: true,
    format: 'esm',
    write: false,
  })
  const [rate] = config.ratelimits
  const mf = new Miniflare({
    host: '127.0.0.1',
    port: 0,
    cf: false,
    logRequests: false,
    enableDevRegistry: false,
    telemetry: { enabled: false },
    workers: [
      {
        config: {
          name: config.name,
          compatibilityDate: config.compatibility_date,
          manifest: {
            mainModule: 'worker.mjs',
            modulesRoot: process.cwd(),
            modules: { 'worker.mjs': { type: 'esm', contents: bundle.outputFiles[0].text } },
          },
          env: {
            DB: { type: 'd1', id: 'stats' },
            [rate.name]: {
              type: 'rate-limit',
              namespace: rate.namespace_id,
              simple: { limit: 6, period: 60 },
            },
          },
        },
      },
    ],
  })
  t.after(() => mf.dispose())
  const db = await mf.getD1Database('DB')
  const send = (path, headers = {}, method = 'POST', body) =>
    mf.dispatchFetch('https://stats.invalid' + path, {
      method,
      body,
      headers: { Origin: origin, ...headers },
    })
  assert.equal((await send('/visit')).status, 503)
  for (const statement of schema.split(';').filter((s) => s.trim())) await db.prepare(statement).run()
  for (const response of [
    await send('/visit', { Origin: origin + '.example.org' }),
    await send('/export', {}, 'POST', 'fictional'),
    await send('/daily?name=fictional'),
    await send('/editor', { Cookie: 'x=y' }),
    await send('/new', { DNT: '1' }),
    await send('/new', { 'Sec-GPC': '1' }),
    await send('/new', { Authorization: 'Bearer test' }),
    await send('/new', { Referer: origin }),
    await send('/overview', {}, 'GET'),
    await send('/export', {}, 'GET'),
    await send('/other'),
  ])
    assert.equal(response.status, 403)
  for (const path of ['/new', '/daily', '/visit', '/editor', '/export']) {
    const response = await send(path)
    assert.equal(response.status, 204)
    assert.equal(response.headers.get('Access-Control-Allow-Origin'), origin)
    assert.equal(await response.text(), '')
  }
  assert.equal((await send('/new')).status, 429)
  const { results } = await db.prepare('SELECT * FROM daily').all()
  assert.deepEqual(results, [
    {
      day: new Date().toISOString().slice(0, 10),
      visits: 3,
      browsers: 2,
      new_browsers: 1,
      editor_opens: 1,
      exports: 1,
    },
  ])
  await db.prepare("INSERT INTO daily VALUES ('2020-01-01',5,3,2,3,1)").run()
  const total = await db.prepare("SELECT * FROM overview WHERE period='All time'").first()
  assert.deepEqual(total, {
    period: 'All time',
    visits: 8,
    daily_browsers: null,
    new_browsers: 3,
    editor_opens: 4,
    exports: 2,
  })
})
