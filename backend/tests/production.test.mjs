import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import ts from 'typescript'
import { sandbox } from './worker-fixture.mjs'

function config(file) {
  const parsed = ts.parseConfigFileTextToJson(
    file,
    readFileSync(new URL('../' + file, import.meta.url), 'utf8'),
  )
  assert.equal(parsed.error, undefined)
  return parsed.config
}
const appOrigin = 'https://resumesuper.github.io'
const api = 'https://resumesuper-api.resumesuper.workers.dev'
test('production has only the public Pages origin, with isolated routing and the tested bindings', () => {
  const local = config('wrangler.jsonc')
  const prod = config('wrangler.production.jsonc')
  assert.deepEqual(prod, {
    ...local,
    name: 'resumesuper-api',
    workers_dev: true,
    vars: { APP_ORIGIN: appOrigin },
  })
  assert.equal(local.workers_dev, false)
  assert.notEqual(prod.name, local.name)
  assert.equal(prod.preview_urls, false)
  assert.equal(prod.observability.enabled, false)
  assert.deepEqual(prod.secrets.required, ['GOOGLE_CLIENT_ID', 'QUOTA_SECRET', 'ENABLE_COACHING'])
  assert.equal(prod.account_id, undefined)
})
test('Pages preflight, login framing and emergency switch use the same production origin', async (t) => {
  const { mf, calls } = await sandbox(t, { appOrigin, enabled: 'false' })
  for (const origin of [
    appOrigin,
    appOrigin + '.example.org',
    'https://resumesuper.github.io:444',
    'http://127.0.0.1:5173',
    'null',
  ]) {
    const preflight = await mf.dispatchFetch(api + '/v1/rewrite', {
      method: 'OPTIONS',
      headers: {
        Origin: origin,
        'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'authorization, content-type, idempotency-key',
      },
    })
    assert.equal(preflight.status, origin === appOrigin ? 204 : 403)
    assert.equal(
      preflight.headers.get('Access-Control-Allow-Origin'),
      origin === appOrigin ? appOrigin : null,
    )
  }
  const login = await mf.dispatchFetch(api + '/v1/sign-in', { headers: { 'Sec-Fetch-Dest': 'iframe' } })
  assert.equal(login.status, 404)
  const quota = await mf.dispatchFetch(api + '/v1/quota', { headers: { Origin: appOrigin } })
  assert.equal(quota.status, 503)
  assert.equal(calls.length, 0)
})
